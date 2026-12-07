import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { buildTravelEventSlots, describeLegs, selectTransitJourney, travelSlotStart, type TransitJourney } from "./transit";

describe("travel buffer", () => {
  it("starts the travel slot 10 minutes before departure", () => {
    assert.equal(travelSlotStart("2026-12-03T14:12:00+01:00"), "2026-12-03T13:02:00.000Z");
  });
  it("names the U-Bahn line and platform for each step", () => {
    const steps = describeLegs([
      { line: "U8", mode: "subway", from: "Hermannplatz", to: "Alexanderplatz", departure: "2026-12-03T14:12:00+01:00", arrival: "2026-12-03T14:24:00+01:00", platform: "2", walking: false },
    ]);
    assert.equal(steps[0], "U8 Hermannplatz → Alexanderplatz (dep 14:12, platform 2, arr 14:24)");
  });

  it("builds separate linked travel and event slots with the exact event times", () => {
    const journey: TransitJourney = {
      departure: "2026-12-10T17:05:00.000+01:00",
      arrival: "2026-12-10T17:40:00.000+01:00",
      minutes: 35,
      transfers: 1,
      steps: ["U6 Westphalweg → Stadtmitte", "U2 Stadtmitte → Potsdamer Platz"],
      travelSlotStart: "2026-12-10T15:55:00.000Z",
    };
    const slots = buildTravelEventSlots(
      { title: "AI Product Berlin", start: "2026-12-10T18:00:00.000+01:00", end: "2026-12-10T20:00:00.000+01:00", location: "Factory Berlin", rsvpUrl: "https://luma.com/ai-product" },
      { from: "Kurfürstenstraße 50, 12105 Berlin", to: "Factory Berlin" },
      journey,
    );
    assert.equal(slots.length, 2);
    assert.equal(slots[0]?.summary, "🚇 Travel to AI Product Berlin");
    assert.equal(slots[0]?.start, "2026-12-10T15:55:00.000Z");
    assert.equal(slots[0]?.end, "2026-12-10T18:00:00.000+01:00");
    assert.equal(slots[1]?.start, "2026-12-10T18:00:00.000+01:00");
    assert.equal(slots[1]?.end, "2026-12-10T20:00:00.000+01:00");
    assert.match(slots[0]?.description ?? "", /U6 Westphalweg/);
    assert.match(slots[1]?.description ?? "", /AIVA linked itinerary/);
  });

  it("selects the latest connection that arrives before the event", () => {
    const journeys: TransitJourney[] = [
      { departure: "2026-12-10T16:00:00.000+01:00", arrival: "2026-12-10T17:00:00.000+01:00", minutes: 60, transfers: 0, steps: [], travelSlotStart: null },
      { departure: "2026-12-10T17:00:00.000+01:00", arrival: "2026-12-10T17:45:00.000+01:00", minutes: 45, transfers: 0, steps: [], travelSlotStart: null },
      { departure: "2026-12-10T17:30:00.000+01:00", arrival: "2026-12-10T18:15:00.000+01:00", minutes: 45, transfers: 0, steps: [], travelSlotStart: null },
    ];
    assert.equal(selectTransitJourney(journeys, "2026-12-10T18:00:00.000+01:00").departure, "2026-12-10T17:00:00.000+01:00");
  });
});
