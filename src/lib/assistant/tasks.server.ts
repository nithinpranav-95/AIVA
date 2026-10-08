import fs from "fs";
import path from "path";
import os from "os";

const LOCAL_FILE = path.join(process.cwd(), "AIVA_Tasks_Store.json");
const TMP_FILE = path.join(os.tmpdir(), "AIVA_Tasks_Store.json");

export type SyncedStore = {
  tasks: any[];
  reminders: any[];
  updatedAt: string;
};

let memoryStore: SyncedStore = { tasks: [], reminders: [], updatedAt: new Date().toISOString() };

export async function getSyncedStore(): Promise<SyncedStore> {
  // 1. Check in-memory cache
  if (memoryStore.tasks.length > 0 || memoryStore.reminders.length > 0) {
    return memoryStore;
  }

  // 2. Check Google Sheets if configured
  const spreadsheetId = process.env["GOOGLE_SPREADSHEET_ID"];
  const apiKey = process.env["GOOGLE_SHEETS_API_KEY"] || process.env["LOVABLE_API_KEY"];
  if (spreadsheetId && apiKey && !spreadsheetId.includes("apps.googleusercontent.com")) {
    try {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/TasksSync!A1:B1`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (res.ok) {
        const json = await res.json();
        const rawCell = json.values?.[0]?.[0];
        if (rawCell) {
          const parsed = JSON.parse(rawCell);
          memoryStore = {
            tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
            reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
            updatedAt: parsed.updatedAt || new Date().toISOString(),
          };
          return memoryStore;
        }
      }
    } catch (e) {
      console.error("Google Sheets sync read error:", e);
    }
  }

  // 3. Fallback to filesystem
  for (const file of [LOCAL_FILE, TMP_FILE]) {
    try {
      if (fs.existsSync(file)) {
        const raw = fs.readFileSync(file, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed.tasks || parsed.reminders) {
          memoryStore = {
            tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
            reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
            updatedAt: parsed.updatedAt || new Date().toISOString(),
          };
          return memoryStore;
        }
      }
    } catch (err) {
      console.error(`Failed to read file ${file}:`, err);
    }
  }

  return memoryStore;
}

export async function saveSyncedStore(data: { tasks?: any[]; reminders?: any[] }): Promise<SyncedStore> {
  const current = await getSyncedStore();
  const updated: SyncedStore = {
    tasks: data.tasks !== undefined ? data.tasks : current.tasks,
    reminders: data.reminders !== undefined ? data.reminders : current.reminders,
    updatedAt: new Date().toISOString(),
  };

  memoryStore = updated;

  // Save to disk files
  for (const file of [LOCAL_FILE, TMP_FILE]) {
    try {
      fs.writeFileSync(file, JSON.stringify(updated, null, 2), "utf8");
    } catch {
      /* ignore serverless write restriction */
    }
  }

  // Save to Google Sheets / Webhooks if configured
  const spreadsheetId = process.env["GOOGLE_SPREADSHEET_ID"];
  const apiKey = process.env["GOOGLE_SHEETS_API_KEY"] || process.env["LOVABLE_API_KEY"];
  const webhookUrl = process.env["GOOGLE_DOCS_WEBHOOK_URL"] || process.env["GOOGLE_SHEETS_WEBHOOK_URL"];

  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "tasks_sync", ...updated }),
      });
    } catch (e) {
      console.error("Tasks sync webhook error:", e);
    }
  }

  if (spreadsheetId && apiKey && !spreadsheetId.includes("apps.googleusercontent.com")) {
    try {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/TasksSync!A1?valueInputOption=USER_ENTERED`;
      await fetch(url, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          values: [[JSON.stringify(updated)]],
        }),
      });
    } catch (e) {
      console.error("Tasks sync Google Sheets write error:", e);
    }
  }

  return updated;
}
