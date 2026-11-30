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

export async function appendWordToGoogleSheets(wotd: { word: string; date: string; details: string; link?: string }) {
  const webhookUrl = process.env["GOOGLE_SHEETS_WEBHOOK_URL"];
  const spreadsheetId = process.env["GOOGLE_SPREADSHEET_ID"];
  const apiKey = process.env["GOOGLE_SHEETS_API_KEY"] || process.env["LOVABLE_API_KEY"];

  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(wotd),
      });
      return { success: true, method: "webhook" };
    } catch (err) {
      console.error("Google Sheets webhook error:", err);
    }
  }

  if (spreadsheetId && apiKey) {
    try {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A:D:append?valueInputOption=USER_ENTERED`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          values: [[wotd.date, wotd.word, wotd.details.slice(0, 300), wotd.link || ""]],
        }),
      });
      return { success: res.ok, method: "google_api" };
    } catch (err) {
      console.error("Google Sheets API error:", err);
    }
  }

  return { success: false, reason: "No Google Sheets Webhook URL or Spreadsheet ID configured in .env" };
}

export async function getWordOfDay() {
  const items = await rss("https://www.merriam-webster.com/wotd/feed/rss2");
  const w = items[0];
  if (!w) throw new Error("No word of the day found");

  let wotdResult = { word: w.title, details: w.description.slice(0, 1500), link: w.link, date: w.date };

  // Enrich with official Merriam-Webster API when configured
  const mwKey = process.env["MERRIAM_WEBSTER_API_KEY"];
  if (mwKey) {
    try {
      const word = w.title.replace(/[^a-zA-Z -].*$/, "").trim().toLowerCase();
      const res = await fetch(
        `https://dictionaryapi.com/api/v3/references/collegiate/json/${encodeURIComponent(word)}?key=${mwKey}`,
      );
      if (res.ok) {
        const data = (await res.json()) as {
          fl?: string;
          shortdef?: string[];
          meta?: { stems?: string[] };
        }[];
        const entry = data.find((e) => Array.isArray(e.shortdef) && e.shortdef.length > 0);
        if (entry) {
          wotdResult = {
            word: w.title,
            details: (entry.shortdef ?? []).join("; ") + " — " + w.description.slice(0, 1000),
            link: w.link,
            date: w.date,
          };
        }
      }
    } catch (e) {
      console.error("Merriam-Webster lookup failed:", e);
    }
  }

  // Auto-append Word of the Day to Google Sheets if configured
  await appendWordToGoogleSheets(wotdResult).catch((err) => console.error("Google Sheets WOTD error:", err));

  return wotdResult;
}

export const JOURNAL_DOC_ID = "1-0JH56TYrjDCZ14FNOGBV_Ubl-c05F9ZleLMb_BmHnI";
export const JOURNAL_DOC_URL = `https://docs.google.com/document/d/${JOURNAL_DOC_ID}/edit`;

async function appendToJournalDoc(text: string): Promise<boolean> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const docsKey = process.env["GOOGLE_DOCS_API_KEY"];
  if (!lovableKey || !docsKey) return false;
  try {
    const res = await fetch(
      `https://connector-gateway.lovable.dev/google_docs/v1/documents/${JOURNAL_DOC_ID}:batchUpdate`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lovableKey}`,
          "X-Connection-Api-Key": docsKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ requests: [{ insertText: { endOfSegmentLocation: {}, text } }] }),
      },
    );
    if (!res.ok) {
      console.error(`Google Docs append failed [${res.status}]: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Google Docs append error:", err);
    return false;
  }
}

export type ArticulationEntry = {
  word: string;
  speechText: string;
  definition?: string;
  feedback?: string;
  /** Local date and time of the speech, e.g. "2026-11-11 14:05"; defaults to now (UTC) */
  date?: string;
};

export async function logArticulationPractice(data: ArticulationEntry) {
  const now = new Date();
  const dateStr = data.date || now.toISOString().replace("T", " ").slice(0, 19);
  let sentToDoc = false;

  const entryText = `
==================================================
ARTICULATION PRACTICE SESSION
Date & Time: ${dateStr}
Word: ${data.word}
Definition: ${data.definition || "N/A"}
Speech / Articulation Response:
${data.speechText}

Assistant Feedback / Notes:
${data.feedback || "Saved successfully."}
==================================================
`;

  // Hosted runtimes have no writable disk (or no fs at all); the local file is a best-effort copy
  let filePath = "Articulation_Practice.doc";
  try {
    const fs = await import("fs");
    const path = await import("path");
    filePath = path.join(process.cwd(), "Articulation_Practice.doc");
    fs.appendFileSync(filePath, entryText, "utf8");
  } catch (err) {
    console.error("Failed to append to Articulation_Practice.doc:", err);
  }

  // Append to the "AIVA Articulation Journal" Google Doc through the connector gateway
  sentToDoc = await appendToJournalDoc(entryText);

  const webhookUrl = process.env["GOOGLE_SHEETS_WEBHOOK_URL"] || process.env["GOOGLE_DOCS_WEBHOOK_URL"];
  const spreadsheetId = process.env["GOOGLE_SPREADSHEET_ID"] || process.env["GOOGLE_SHEETS_API_KEY"];
  const apiKey = process.env["GOOGLE_SHEETS_API_KEY"] || process.env["LOVABLE_API_KEY"];

  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "articulation_practice", ...data, date: dateStr }),
      });
      sentToDoc = sentToDoc || res.ok;
    } catch (e) {
      console.error("Webhook error logging articulation practice:", e);
    }
  }

  if (spreadsheetId && apiKey && !spreadsheetId.includes("apps.googleusercontent.com")) {
    try {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Articulation!A:E:append?valueInputOption=USER_ENTERED`;
      await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          values: [[dateStr, data.word, data.definition || "", data.speechText, data.feedback || ""]],
        }),
      });
    } catch (e) {
      console.error("Google Sheets API error logging articulation practice:", e);
    }
  }

  return {
    success: true,
    file: "Articulation_Practice.doc",
    docUrl: JOURNAL_DOC_URL,
    path: filePath,
    savedAt: dateStr,
    sentToDoc,
  };
}
