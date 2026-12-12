import { test } from "node:test";
import { strict as assert } from "node:assert";
import { getOutfit, getWeatherCostume, COSTUME_STYLES } from "./outfit";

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
