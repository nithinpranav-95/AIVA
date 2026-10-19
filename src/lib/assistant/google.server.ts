const GMAIL_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const GMAIL_BATCH_URL = "https://connector-gateway.lovable.dev/google_mail/batch/gmail/v1";
const CAL_URL = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";

function getAuthHeaders(connectorKeyName: "GOOGLE_MAIL_API_KEY" | "GOOGLE_CALENDAR_API_KEY", providerToken?: string | null) {
  if (providerToken && !providerToken.includes("your_")) {
    return { Authorization: `Bearer ${providerToken}` };
  }
  const lovable = process.env["LOVABLE_API_KEY"];
  const conn = process.env[connectorKeyName];
  if (!lovable || lovable.includes("your_")) throw new Error("LOVABLE_API_KEY or Google OAuth session is required");
  if (!conn || conn.includes("your_")) throw new Error(`${connectorKeyName} is not configured in .env`);
  return { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": conn };
}

async function gw(url: string, key: "GOOGLE_MAIL_API_KEY" | "GOOGLE_CALENDAR_API_KEY", init?: RequestInit, providerToken?: string | null) {
  const isDirectGoogle = !!(providerToken && !providerToken.includes("your_"));
  const targetUrl = isDirectGoogle
    ? url.replace("https://connector-gateway.lovable.dev/google_mail", "https://gmail.googleapis.com")
         .replace("https://connector-gateway.lovable.dev/google_calendar", "https://www.googleapis.com")
    : url;

  const res = await fetch(targetUrl, {
    ...init,
    headers: { ...getAuthHeaders(key, providerToken), "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Google API request failed [${res.status}]: ${body}`);
    throw new Error(`Google request failed [${res.status}]: ${body.slice(0, 500)}`);
  }
  return res.json();
}

export type EmailSummaryRow = {
  id: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
  unread: boolean;
};

export async function searchEmails(query: string, maxResults: number): Promise<EmailSummaryRow[]> {
  const n = Math.min(Math.max(maxResults, 1), 25);
  const list = (await gw(
    `${GMAIL_URL}/users/me/messages?maxResults=${n}&q=${encodeURIComponent(query)}`,
    "GOOGLE_MAIL_API_KEY",
  )) as { messages?: { id: string }[] };
  const ids = (list.messages ?? []).map((m) => m.id);
  if (ids.length === 0) return [];

  const boundary = `batch_${crypto.randomUUID()}`;
  const parts = ids
    .map(
      (id, i) =>
        `--${boundary}\r\nContent-Type: application/http\r\nContent-ID: <item${i}>\r\n\r\n` +
        `GET /gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date&fields=id,snippet,labelIds,payload/headers\r\n\r\n`,
    )
    .join("");
  const body = `${parts}--${boundary}--\r\n`;
  const res = await fetch(GMAIL_BATCH_URL, {
    method: "POST",
    headers: { ...getAuthHeaders("GOOGLE_MAIL_API_KEY"), "Content-Type": `multipart/mixed; boundary=${boundary}` },
    body,
  });
  if (!res.ok) {
    const t = await res.text();
    console.error(`Gmail batch failed [${res.status}]: ${t}`);
    throw new Error(`Gmail batch failed [${res.status}]: ${t.slice(0, 500)}`);
  }
  const ct = res.headers.get("content-type") ?? "";
  const m = ct.match(/boundary=("?)([^";]+)\1/i);
  if (!ct.includes("multipart/mixed") || !m) throw new Error("Unexpected Gmail batch response");
  const text = await res.text();
  const rows: EmailSummaryRow[] = [];
  const errors: string[] = [];
  for (const raw of text.split(`--${m[2]}`)) {
    const part = raw.trim();
    if (!part || part === "--") continue;
    const httpIdx = part.search(/HTTP\/1\.1 \d{3}/);
    if (httpIdx < 0) continue;
    const http = part.slice(httpIdx);
    const status = Number(http.slice(9, 12));
    const jsonStart = http.indexOf("{");
    const jsonEnd = http.lastIndexOf("}");
    if (status < 200 || status >= 300) {
      errors.push(`part ${status}`);
      continue;
    }
    if (jsonStart < 0) continue;
    const msg = JSON.parse(http.slice(jsonStart, jsonEnd + 1)) as {
      id: string;
      snippet?: string;
      labelIds?: string[];
      payload?: { headers?: { name: string; value: string }[] };
    };
    const h = (n: string) => msg.payload?.headers?.find((x) => x.name.toLowerCase() === n)?.value ?? "";
    rows.push({
      id: msg.id,
      from: h("from"),
      subject: h("subject"),
      date: h("date"),
      snippet: msg.snippet ?? "",
      unread: msg.labelIds?.includes("UNREAD") ?? false,
    });
  }
  if (errors.length) console.error("Gmail batch part errors:", errors);
  return rows;
}

export type CalendarEvent = {
  id: string;
  summary: string;
  start: string;
  end: string;
  location?: string | undefined;
  link?: string | undefined;
};

type RawEvent = {
  id: string;
  summary?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  location?: string | undefined;
  htmlLink?: string;
};

const toEvent = (e: RawEvent): CalendarEvent => ({
  id: e.id,
  summary: e.summary ?? "(no title)",
  start: e.start?.dateTime ?? e.start?.date ?? "",
  end: e.end?.dateTime ?? e.end?.date ?? "",
  location: e.location,
  link: e.htmlLink,
});

export async function listEvents(timeMin: string, timeMax: string, timeZone: string) {
  const q = new URLSearchParams({
    timeMin,
    timeMax,
    timeZone,
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "100",
  });
  const data = (await gw(`${CAL_URL}/calendars/primary/events?${q}`, "GOOGLE_CALENDAR_API_KEY")) as {
    items?: RawEvent[];
  };
  return (data.items ?? []).map(toEvent);
}

export async function createEvent(input: {
  summary: string;
  start: string;
  end: string;
  timeZone: string;
  description?: string | null;
  location?: string | null;
}) {
  const e = (await gw(`${CAL_URL}/calendars/primary/events`, "GOOGLE_CALENDAR_API_KEY", {
    method: "POST",
    body: JSON.stringify({
      summary: input.summary,
      description: input.description ?? undefined,
      location: input.location ?? undefined,
      start: { dateTime: input.start, timeZone: input.timeZone },
      end: { dateTime: input.end, timeZone: input.timeZone },
    }),
  })) as RawEvent;
  return toEvent(e);
}

export async function deleteEvent(id: string) {
  const res = await fetch(`${CAL_URL}/calendars/primary/events/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: getAuthHeaders("GOOGLE_CALENDAR_API_KEY"),
  });
  if (!res.ok && res.status !== 410) {
    const t = await res.text();
    throw new Error(`Could not delete event [${res.status}]: ${t.slice(0, 300)}`);
  }
  return { deleted: id };
}

function b64url(s: string) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sendEmail(input: { to: string; subject: string; body: string }) {
  const subj = `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(input.subject)))}?=`;
  const mime = [
    `To: ${input.to}`,
    `Subject: ${subj}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    input.body,
  ].join("\r\n");
  const r = (await gw(`${GMAIL_URL}/users/me/messages/send`, "GOOGLE_MAIL_API_KEY", {
    method: "POST",
    body: JSON.stringify({ raw: b64url(mime) }),
  })) as { id: string };
  return { sent: true, id: r.id };
}
