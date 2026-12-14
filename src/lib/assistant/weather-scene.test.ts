import { test } from "node:test";
import { strict as assert } from "node:assert";
import { getWeatherScene } from "./weather-scene";

test("snowy weather makes snow fall on AIVA", () => {
  assert.equal(getWeatherScene("Light snow", 5).sky, "snow");
});
test("rainy weather makes rain fall on AIVA", () => {
  assert.equal(getWeatherScene("Rain showers", 5).sky, "rain");
  assert.equal(getWeatherScene("Thunderstorm", 5).sky, "rain");
});
test("sunny weather brings the sun out", () => {
  assert.equal(getWeatherScene("Clear sky", 5).sky, "sun");
});
test("windy weather blows wind, calm weather does not", () => {
  assert.equal(getWeatherScene("Overcast", 30).windy, true);
  assert.equal(getWeatherScene("Overcast", 12).windy, false);
});
test("grey weather shows no snow, rain or sun", () => {
  assert.equal(getWeatherScene("Overcast", 5).sky, null);
});
