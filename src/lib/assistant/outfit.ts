export type Outfit = {
  costume?: WeatherCostume | RewardCostume;
  head?: string; // worn on top
  neck?: string; // scarf etc.
  hand?: string; // umbrella, etc.
  face?: string; // sunglasses
  tip: string;
};

export const COSTUME_STYLES = ["cozy", "props", "minimal", "playful"] as const;
export const KNITWEAR = ["forest-hoodie", "black-hoodie", "teddy-hoodie", "ivory-rollneck", "burgundy-halfzip", "black-cableknit"] as const;
export type WeatherCostume = `${"winter" | "rain" | "sunny"}-${typeof COSTUME_STYLES[number]}` | typeof KNITWEAR[number];

/** Earned looks: year-round, only worn when the user picks them, never part of the automatic weather choice. */
export type RewardCostume = `reward-${"party" | "crown" | "hero" | "astronaut" | "wizard" | "champion"}`;

export const COSTUME_LABELS: Record<WeatherCostume | RewardCostume, string> = {
  "reward-party": "Party AIVA", "reward-crown": "Royal AIVA", "reward-hero": "Super AIVA",
  "reward-astronaut": "Astro AIVA", "reward-wizard": "Wizard AIVA", "reward-champion": "Champion AIVA",
  "winter-cozy": "Cozy knitwear", "winter-props": "Earmuffs & cocoa", "winter-minimal": "Beanie & scarf", "winter-playful": "Bear hood",
  "rain-cozy": "Yellow raincoat", "rain-props": "Clear umbrella", "rain-minimal": "Forest raincoat", "rain-playful": "Duck raincoat",
  "sunny-cozy": "Sun hat & shades", "sunny-props": "Hat & iced drink", "sunny-minimal": "Sun visor", "sunny-playful": "Daisy sun hat",
  "forest-hoodie": "Forest hoodie", "black-hoodie": "NITHIN black hoodie", "teddy-hoodie": "Blue teddy hoodie",
  "ivory-rollneck": "Ivory polo-neck", "burgundy-halfzip": "Burgundy half-zip", "black-cableknit": "NITHIN black polo-neck",
};

/** Month is Berlin's calendar month, 1–12. Winter/summer wardrobes never mix. */
export function getAvailableOutfits(feelsLikeC: number, condition: string, month?: number): WeatherCostume[] {
  const wet = /rain|drizzle|shower|thunder|hail/.test(condition.toLowerCase());
  if (wet && !/snow|sleet/.test(condition.toLowerCase())) return COSTUME_STYLES.map((style): WeatherCostume => `rain-${style}`);
  const winter = month === 11 || month === 12 || month === 1 || month === 2 || month === 3;
  const summer = month === 6 || month === 7 || month === 8;
  if (winter || (!summer && (feelsLikeC < 18 || /snow|sleet/i.test(condition)))) {
    return [...KNITWEAR, ...COSTUME_STYLES.map((style): WeatherCostume => `winter-${style}`)];
  }
  return COSTUME_STYLES.map((style): WeatherCostume => `sunny-${style}`);
}

export function resolveCostume(available: WeatherCostume[], preference: string | null, choice: number): WeatherCostume {
  const preferred = available.find(value => value === preference);
  if (preferred) return preferred;
  const index = Number.isFinite(choice) ? Math.abs(Math.floor(choice)) % available.length : 0;
  return available[index] ?? "winter-cozy";
}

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
