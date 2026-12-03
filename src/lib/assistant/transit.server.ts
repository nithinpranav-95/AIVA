import { describeLegs, travelSlotStart, type TransitLeg } from "./transit";

// Free BVG/VBB public transport API (no key). Docs: https://v6.bvg.transport.rest
const BVG = "https://v6.bvg.transport.rest";

async function getJson(url: string) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`BVG transit service returned ${res.status}`);
  return res.json() as Promise<any>;
}

async function findPlace(query: string) {
  const list = await getJson(`${BVG}/locations?query=${encodeURIComponent(query)}&results=1&addresses=true&poi=true&stops=true`);
  const p = Array.isArray(list) ? list[0] : null;
  if (!p) throw new Error(`Could not find "${query}" in Berlin/Brandenburg transit data`);
  return p;
}

function placeParams(prefix: "from" | "to", p: any) {
  if (p.type === "stop" || p.type === "station") return `${prefix}=${encodeURIComponent(p.id)}`;
  const q = new URLSearchParams();
  q.set(`${prefix}.latitude`, String(p.latitude ?? p.location?.latitude));
  q.set(`${prefix}.longitude`, String(p.longitude ?? p.location?.longitude));
  // Addresses are sent as coordinates + address; POIs need id + name.
  if (p.address) q.set(`${prefix}.address`, p.address);
  else if (p.id && p.name) {
    q.set(`${prefix}.id`, p.id);
    q.set(`${prefix}.name`, p.name);
  }
  return q.toString();
}

export async function planTransitRoute(input: { from: string; to: string; arriveBy?: string | null; departAt?: string | null }) {
  const [from, to] = await Promise.all([findPlace(input.from), findPlace(input.to)]);
  const when = input.arriveBy ? `arrival=${encodeURIComponent(input.arriveBy)}` : input.departAt ? `departure=${encodeURIComponent(input.departAt)}` : "";
  const data = await getJson(`${BVG}/journeys?${placeParams("from", from)}&${placeParams("to", to)}&${when}&results=3&stopovers=false&remarks=false`);
  const journeys = (data.journeys ?? []).map((j: any) => {
    const legs: TransitLeg[] = j.legs.map((l: any) => ({
      line: l.line?.name ?? null,
      mode: l.line?.product ?? (l.walking ? "walk" : "transit"),
      from: l.origin?.name ?? l.origin?.address ?? "start",
      to: l.destination?.name ?? l.destination?.address ?? "destination",
      departure: l.departure ?? l.plannedDeparture ?? null,
      arrival: l.arrival ?? l.plannedArrival ?? null,
      platform: l.departurePlatform ?? null,
      walking: !!l.walking,
    }));
    const departure = legs[0]?.departure ?? null;
    const arrival = legs[legs.length - 1]?.arrival ?? null;
    const minutes = departure && arrival ? Math.round((+new Date(arrival) - +new Date(departure)) / 60000) : null;
    return { departure, arrival, minutes, transfers: legs.filter((l) => !l.walking).length - 1, steps: describeLegs(legs), travelSlotStart: departure ? travelSlotStart(departure) : null };
  });
  if (!journeys.length) throw new Error("No public transport connection found");
  return { from: from.name ?? from.address, to: to.name ?? to.address, journeys };
}
