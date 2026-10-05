const WMO: Record<number, string> = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Rime fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 80: "Rain showers", 81: "Rain showers", 82: "Violent showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail",
};

export async function getWeather(city: string) {
  const g = (await (
    await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`)
  ).json()) as { results?: { name: string; country: string; latitude: number; longitude: number }[] };
  const loc = g.results?.[0];
  if (!loc) throw new Error(`City not found: ${city}`);
  const w = (await (
    await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=3&timezone=auto`,
    )
  ).json()) as {
    current: { temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; weather_code: number; wind_speed_10m: number };
    daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; weather_code: number[] };
  };
  return {
    location: `${loc.name}, ${loc.country}`,
    now: {
      tempC: w.current.temperature_2m,
      feelsLikeC: w.current.apparent_temperature,
      humidity: w.current.relative_humidity_2m,
      windKmh: w.current.wind_speed_10m,
      condition: WMO[w.current.weather_code] ?? "Unknown",
    },
    forecast: w.daily.time.map((d, i) => ({
      date: d,
      maxC: w.daily.temperature_2m_max[i],
      minC: w.daily.temperature_2m_min[i],
      condition: WMO[w.daily.weather_code[i] ?? -1] ?? "Unknown",
    })),
  };
}

function tag(xml: string, name: string) {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return (m?.[1] ?? "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

async function rss(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 AIVA" } });
  if (!res.ok) throw new Error(`Feed failed [${res.status}]`);
  const xml = await res.text();
  return xml.split("<item").slice(1).map((it) => ({
    title: tag(it, "title"),
    description: tag(it, "description"),
    link: tag(it, "link"),
    date: tag(it, "pubDate"),
  }));
}

export async function getNews(limit: number) {
  const items = await rss("https://feeds.bbci.co.uk/news/rss.xml");
  return items.slice(0, Math.min(Math.max(limit, 1), 15));
}

export async function getWordOfDay() {
  const items = await rss("https://www.merriam-webster.com/wotd/feed/rss2");
  const w = items[0];
  if (!w) throw new Error("No word of the day found");
  return { word: w.title, details: w.description.slice(0, 1500), link: w.link, date: w.date };
}
