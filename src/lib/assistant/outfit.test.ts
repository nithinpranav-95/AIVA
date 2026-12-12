import { test } from "node:test";
import { strict as assert } from "node:assert";
import { getOutfit, getWeatherCostume, COSTUME_STYLES, getAvailableOutfits, resolveCostume, KNITWEAR } from "./outfit";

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

for (const [choice, style] of COSTUME_STYLES.entries()) {
  test(`AIVA can choose ${style} for winter`, () => {
    assert.equal(getWeatherCostume(3, "Overcast", choice), `winter-${style}`);
  });
  test(`AIVA can choose ${style} for rain`, () => {
    assert.equal(getWeatherCostume(11, "Light rain", choice), `rain-${style}`);
  });
  test(`AIVA can choose ${style} for sunny weather`, () => {
    assert.equal(getWeatherCostume(22, "Clear sky", choice), `sunny-${style}`);
  });
}
test("snow stays in winter clothes and rain wins over cold", () => {
  assert.equal(getWeatherCostume(13, "Snow", 2), "winter-minimal");
  assert.equal(getWeatherCostume(3, "Rain", 3), "rain-playful");
});
test("no summer outfits in winter, even on a warm day", () => {
  const available = getAvailableOutfits(22, "Clear sky", 12);
  assert.equal(available.some(value => value.startsWith("sunny-")), false);
  for (const knit of KNITWEAR) assert.ok(available.includes(knit));
});
test("no winter outfits in summer, even on a cool day", () => {
  assert.deepEqual(getAvailableOutfits(10, "Overcast", 7), ["sunny-cozy", "sunny-props", "sunny-minimal", "sunny-playful"]);
});
test("rain only offers rain outfits", () => {
  assert.deepEqual(getAvailableOutfits(8, "Light rain", 12), ["rain-cozy", "rain-props", "rain-minimal", "rain-playful"]);
});
test("a saved summer selection cannot override winter weather", () => {
  assert.equal(resolveCostume(getAvailableOutfits(3, "Clear sky", 12), "sunny-playful", 1), "black-hoodie");
});
test("manual black NITHIN hoodie choice overrides automatic choice", () => {
  assert.equal(resolveCostume(getAvailableOutfits(3, "Overcast", 12), "black-hoodie", 4), "black-hoodie");
});
