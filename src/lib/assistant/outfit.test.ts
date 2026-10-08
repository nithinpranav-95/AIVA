import { test } from "node:test";
import { strict as assert } from "node:assert";
import { getOutfit } from "./outfit";

test("rain gives an umbrella", () => {
  assert.equal(getOutfit(11, "Light rain").hand, "☂️");
});
test("cold gives a scarf", () => {
  assert.equal(getOutfit(3, "Overcast").neck, "🧣");
});
test("warm sunny gives sunglasses, no umbrella", () => {
  const o = getOutfit(22, "Clear sky");
  assert.equal(o.face, "🕶️");
  assert.equal(o.hand, undefined);
});
