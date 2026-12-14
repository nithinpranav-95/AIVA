/** What the sky is doing around AIVA, derived locally from the live weather reading. */
export type WeatherScene = { sky: "snow" | "rain" | "sun" | null; windy: boolean };

/** Wind at or above this speed counts as windy. */
export const WINDY_KMH = 30;

export function getWeatherScene(condition: string, windKmh = 0): WeatherScene {
  const c = condition.toLowerCase();
  const sky = /snow|sleet/.test(c) ? "snow"
    : /rain|drizzle|shower|thunder|hail/.test(c) ? "rain"
    : /clear|sunny|partly cloudy/.test(c) ? "sun"
    : null;
  return { sky, windy: Number.isFinite(windKmh) && windKmh >= WINDY_KMH };
}
