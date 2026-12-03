// Pure helpers for travel-buffer planning (tested in transit.test.ts).
export const TRANSIT_SAFETY_MINUTES = 10;

/** Start of the travel slot: planned departure minus a safety margin. */
export function travelSlotStart(departureIso: string, safetyMinutes = TRANSIT_SAFETY_MINUTES): string {
  const d = new Date(departureIso);
  return new Date(d.getTime() - safetyMinutes * 60_000).toISOString();
}

export type TransitLeg = { line: string | null; mode: string; from: string; to: string; departure: string | null; arrival: string | null; platform: string | null; walking: boolean };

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
