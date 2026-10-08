export type Outfit = {
  head?: string; // worn on top
  neck?: string; // scarf etc.
  hand?: string; // umbrella, etc.
  face?: string; // sunglasses
  tip: string;
};

/** Pick what AIVA wears from the "feels like" temperature and condition. */
export function getOutfit(feelsLikeC: number, condition = ""): Outfit {
  const c = condition.toLowerCase();
  const wet = /rain|drizzle|shower|thunder/.test(c);
  const snow = /snow/.test(c);
  const sunny = /clear|mainly clear/.test(c);
  const o: Outfit = { tip: "" };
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
