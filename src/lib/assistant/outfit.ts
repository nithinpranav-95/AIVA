export type Outfit = {
  costume?: WeatherCostume;
  head?: string; // worn on top
  neck?: string; // scarf etc.
  hand?: string; // umbrella, etc.
  face?: string; // sunglasses
  tip: string;
};

export const COSTUME_STYLES = ["cozy", "props", "minimal", "playful"] as const;
export type WeatherCostume = `${"winter" | "rain" | "sunny"}-${typeof COSTUME_STYLES[number]}`;

/** Rain takes priority; cold or snow gets winter clothes, otherwise a light sunny look. */
export function getWeatherCostume(feelsLikeC: number, condition: string, choice = 0): WeatherCostume {
  const weather = condition.toLowerCase();
  const season = /snow|sleet/.test(weather) ? "winter"
    : /rain|drizzle|shower|thunder|hail/.test(weather) ? "rain"
    : feelsLikeC < 12 ? "winter" : "sunny";
  const index = Number.isFinite(choice) ? ((Math.floor(choice) % 4) + 4) % 4 : 0;
  const style = COSTUME_STYLES[index] ?? "cozy";
  return `${season}-${style}`;
}

/** Pick what AIVA wears from the "feels like" temperature and condition. */
export function getOutfit(feelsLikeC: number, condition = "", choice = 0): Outfit {
  const c = condition.toLowerCase();
  const wet = /rain|drizzle|shower|thunder/.test(c);
  const snow = /snow/.test(c);
  const sunny = /clear|mainly clear/.test(c);
  const o: Outfit = { tip: "", costume: getWeatherCostume(feelsLikeC, condition, choice) };
  const parts: string[] = [];

  if (feelsLikeC < 5) {
    o.head = "🧢"; o.neck = "🧣";
    parts.push("a warm coat, scarf, hat and gloves");
  } else if (feelsLikeC < 12) {
    o.neck = "🧣";
    parts.push("a jacket and a scarf");
  } else if (feelsLikeC < 18) {
    parts.push("a light jacket or sweater");
  } else if (feelsLikeC < 25) {
    parts.push("a T-shirt with a light layer");
  } else {
    o.head = "👒";
    parts.push("light clothes and sunscreen");
  }
  if (snow) { o.head = "🧢"; o.neck = "🧣"; parts.push("waterproof boots"); }
  if (wet) { o.hand = "☂️"; parts.push("an umbrella"); }
  if (sunny && feelsLikeC >= 15) { o.face = "🕶️"; parts.push("sunglasses"); }

  o.tip = `Wear ${parts.join(", ").replace(/, ([^,]*)$/, " and $1")}.`;
  return o;
}
