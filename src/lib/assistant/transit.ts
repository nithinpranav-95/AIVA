// Pure helpers for travel-buffer planning (tested in transit.test.ts).
export const TRANSIT_SAFETY_MINUTES = 10;

/** Start of the travel slot: planned departure minus a safety margin. */
export function travelSlotStart(departureIso: string, safetyMinutes = TRANSIT_SAFETY_MINUTES): string {
  const d = new Date(departureIso);
  return new Date(d.getTime() - safetyMinutes * 60_000).toISOString();
}

export type TransitLeg = { line: string | null; mode: string; from: string; to: string; departure: string | null; arrival: string | null; platform: string | null; walking: boolean };

export type TransitJourney = {
  departure: string | null;
  arrival: string | null;
  minutes: number | null;
  transfers: number;
  steps: string[];
  travelSlotStart: string | null;
};

export type EventDetails = {
  title: string;
  start: string;
  end: string;
  location: string;
  description?: string | null;
  rsvpUrl?: string | null;
};

export type CalendarSlotProposal = {
  kind: "travel" | "event";
  summary: string;
  start: string;
  end: string;
  description: string;
  location: string | null;
};

/** Choose the latest journey that still arrives before the event starts. */
export function selectTransitJourney(journeys: TransitJourney[], eventStart: string): TransitJourney {
  const viable = journeys
    .filter((journey) => journey.departure && journey.arrival && Date.parse(journey.arrival) <= Date.parse(eventStart))
    .sort((a, b) => Date.parse(b.departure ?? "") - Date.parse(a.departure ?? ""));
  const journey = viable[0];
  if (!journey?.departure || !journey.arrival) throw new Error("No BVG connection arrives before the event starts");
  return journey;
}

/** Build the two linked, confirmation-gated calendar slots for one in-person event. */
export function buildTravelEventSlots(
  event: EventDetails,
  route: { from: string; to: string },
  journey: TransitJourney,
): CalendarSlotProposal[] {
  if (!journey.departure) throw new Error("The selected journey has no departure time");
  const travelStart = travelSlotStart(journey.departure);
  const reference = `AIVA linked itinerary: ${event.title} — ${event.start}`;
  const travelDescription = [
    `Public transport: ${route.from} → ${route.to}`,
    ...journey.steps,
    `Planned arrival: ${journey.arrival}. Includes a ${TRANSIT_SAFETY_MINUTES}-minute safety margin before departure.`,
    reference,
  ].join("\n");
  const eventDescription = [
    event.description?.trim() || null,
    event.rsvpUrl ? `RSVP: ${event.rsvpUrl}` : null,
    `Linked travel slot: ${travelStart}–${event.start}`,
    reference,
  ].filter(Boolean).join("\n");
  return [
    {
      kind: "travel",
      summary: `🚇 Travel to ${event.title}`,
      start: travelStart,
      end: event.start,
      description: travelDescription,
      location: route.from,
    },
    {
      kind: "event",
      summary: event.title,
      start: event.start,
      end: event.end,
      description: eventDescription,
      location: event.location,
    },
  ];
}

/** Human-readable step list, e.g. "U8 Hermannplatz → Alexanderplatz (dep 14:12, platform 2)". */
export function describeLegs(legs: TransitLeg[], timeZone = "Europe/Berlin"): string[] {
  const t = (iso: string | null) =>
    iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }) : "?";
  return legs.map((l) =>
    l.walking
      ? `Walk ${l.from} → ${l.to}`
      : `${l.line ?? l.mode} ${l.from} → ${l.to} (dep ${t(l.departure)}${l.platform ? `, platform ${l.platform}` : ""}, arr ${t(l.arrival)})`,
  );
}
