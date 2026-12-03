import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { describeLegs, travelSlotStart } from "./transit";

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
});
