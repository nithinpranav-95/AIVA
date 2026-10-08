import { expect, test } from "bun:test";
import { getOutfit } from "./outfit";

test("rain gives an umbrella", () => {
  expect(getOutfit(11, "Light rain").hand).toBe("☂️");
});
test("cold gives a scarf", () => {
  expect(getOutfit(3, "Overcast").neck).toBe("🧣");
});
test("warm sunny gives sunglasses, no umbrella", () => {
  const o = getOutfit(22, "Clear sky");
  expect(o.face).toBe("🕶️");
  expect(o.hand).toBeUndefined();
});
