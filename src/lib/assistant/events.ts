// Pure parsers and filters for Berlin career-event discovery (tested in events.test.ts).
export type EventSource = "Luma" | "Meetup";

export type CareerEvent = {
  id: string;
  title: string;
  url: string;
  start: string;
  end: string | null;
  location: string | null;
  online: boolean;
  host: string | null;
  description: string;
  cost: string | null;
  source: EventSource;
  categories: string[];
};

export type EventSearchOptions = {
  query?: string | null;
  daysAhead?: number;
  limit?: number;
  now?: Date;
};

const CATEGORY_TERMS: Record<string, string[]> = {
  AI: ["ai", "artificial intelligence", "machine learning", "genai", "generative ai", "llm", "agents", "data science"],
  Product: ["product management", "product manager", "product tank", "producttank", "product design", "ux", "user research"],
  Startups: ["startup", "start-up", "founder", "entrepreneur", "venture capital", "investor", "pitch", "demo night", "hackathon"],
  Business: ["business", "leadership", "career", "marketing", "sales", "finance", "consulting", "innovation"],
  Networking: ["networking", "afterwork", "meetup", "community", "mixer"],
  Tech: ["tech", "software", "developer", "engineering", "python", "javascript", "cloud", "cybersecurity", "data"],
};

function cleanText(value: unknown, maxLength = 500): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:amp|#38);/g, "&")
    .replace(/&(?:lt|#60);/g, "<")
    .replace(/&(?:gt|#62);/g, ">")
    .replace(/&(?:quot|#34);/g, '"')
    .replace(/&(?:apos|#39);/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function includesTerm(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const left = /^[a-z0-9]/i.test(term) ? "\\b" : "";
  const right = /[a-z0-9]$/i.test(term) ? "\\b" : "";
  return new RegExp(`${left}${escaped}${right}`, "i").test(text);
}

function eventNodes(value: unknown): any[] {
  if (Array.isArray(value)) return value.flatMap(eventNodes);
  if (!value || typeof value !== "object") return [];
  const node = value as any;
  const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
  if (types.includes("Event")) return [node];
  if (Array.isArray(node.itemListElement)) {
    return node.itemListElement.flatMap((entry: any) => eventNodes(entry?.item ?? entry));
  }
  if (Array.isArray(node["@graph"])) return eventNodes(node["@graph"]);
  return [];
}

function names(value: unknown): string[] {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  return [...new Set(list
    .map((entry) => cleanText(typeof entry === "string" ? entry : entry?.name, 120))
    .filter(Boolean))];
}

function locationDetails(value: unknown): { location: string | null; online: boolean } {
  const places = Array.isArray(value) ? value : value ? [value] : [];
  const online = places.some((place) => place?.["@type"] === "VirtualLocation" || place?.url);
  const parts: string[] = [];
  for (const place of places) {
    if (typeof place === "string") {
      parts.push(cleanText(place, 200));
      continue;
    }
    if (!place || place["@type"] === "VirtualLocation") continue;
    const name = cleanText(place.name, 120);
    if (name) parts.push(name);
    const address = place.address;
    if (typeof address === "string") {
      parts.push(cleanText(address, 200));
    } else if (address && typeof address === "object") {
      const street = cleanText(address.streetAddress, 160);
      const postal = cleanText(address.postalCode, 20);
      const city = cleanText(address.addressLocality, 80);
      if (street) parts.push(street);
      if (postal || city) parts.push([postal, city].filter(Boolean).join(" "));
    }
  }
  const unique = [...new Set(parts.filter(Boolean))];
  const compact = unique.filter((part, index) =>
    part.includes(",") || !unique.some((other, otherIndex) => otherIndex !== index && other.split(",").map((piece) => piece.trim()).includes(part)),
  );
  return { location: compact.length ? compact.join(", ") : null, online };
}

function priceDetails(event: any): string | null {
  const offers = Array.isArray(event.offers) ? event.offers : event.offers ? [event.offers] : [];
  const offer = offers[0];
  if (event.isAccessibleForFree === true || offer?.isAccessibleForFree === true) return "Free";
  const price = offer?.price ?? offer?.lowPrice;
  if (price === 0 || price === "0") return "Free";
  if (price !== undefined && price !== null && price !== "") {
    return `${cleanText(String(price), 30)} ${cleanText(offer?.priceCurrency ?? "", 10)}`.trim();
  }
  return null;
}

/** Extract schema.org Event objects embedded by the public Luma and Meetup pages. */
export function extractCareerEvents(html: string, source: EventSource): CareerEvent[] {
  const events: CareerEvent[] = [];
  const scriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(scriptPattern)) {
    const attributes = match[1] ?? "";
    if (!/type\s*=\s*["']application\/ld\+json["']/i.test(attributes)) continue;
    let data: unknown;
    try {
      data = JSON.parse(match[2] ?? "");
    } catch {
      continue;
    }
    for (const event of eventNodes(data)) {
      const title = cleanText(event.name, 180);
      const url = cleanText(event.url ?? event["@id"], 500);
      const start = cleanText(event.startDate, 60);
      if (!title || !/^https?:\/\//.test(url) || !Number.isFinite(Date.parse(start))) continue;
      if (String(event.eventStatus ?? "").includes("EventCancelled")) continue;
      const place = locationDetails(event.location);
      const attendance = String(event.eventAttendanceMode ?? "");
      const online = place.online || attendance.includes("OnlineEventAttendanceMode");
      const description = cleanText(event.description, 450);
      const searchable = `${title} ${names(event.organizer).join(" ")} ${description}`.toLowerCase();
      const categories = Object.entries(CATEGORY_TERMS)
        .filter(([, terms]) => terms.some((term) => includesTerm(searchable, term)))
        .map(([category]) => category);
      events.push({
        id: `${source.toLowerCase()}:${url}`,
        title,
        url,
        start,
        end: Number.isFinite(Date.parse(event.endDate)) ? event.endDate : null,
        location: online ? null : place.location,
        online,
        host: names(event.organizer).join(", ") || null,
        description,
        cost: priceDetails(event),
        source,
        categories,
      });
    }
  }
  return events;
}

/** Keep only upcoming, career-relevant events and apply an optional exact-phrase keyword filter. */
export function filterCareerEvents(events: CareerEvent[], options: EventSearchOptions = {}): CareerEvent[] {
  const now = options.now ?? new Date();
  const daysAhead = Math.min(Math.max(Math.trunc(options.daysAhead ?? 30), 1), 90);
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 8), 1), 15);
  const until = now.getTime() + daysAhead * 86_400_000;
  const query = options.query?.trim() ?? "";
  const unique = new Map<string, CareerEvent>();
  for (const event of events) {
    const start = Date.parse(event.start);
    if (start < now.getTime() || start > until || event.categories.length === 0) continue;
    if (query) {
      const text = `${event.title} ${event.host ?? ""} ${event.description} ${event.location ?? ""} ${event.categories.join(" ")}`;
      if (!includesTerm(text, query)) continue;
    }
    if (!unique.has(event.url)) unique.set(event.url, event);
  }
  return [...unique.values()].sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).slice(0, limit);
}
