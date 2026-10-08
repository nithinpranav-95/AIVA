import fs from "fs";
import path from "path";

const STORAGE_FILE = path.join(process.cwd(), "AIVA_Tasks_Store.json");

export type SyncedStore = {
  tasks: any[];
  reminders: any[];
  updatedAt: string;
};

export function getSyncedStore(): SyncedStore {
  try {
    if (fs.existsSync(STORAGE_FILE)) {
      const raw = fs.readFileSync(STORAGE_FILE, "utf8");
      const parsed = JSON.parse(raw);
      return {
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
  } catch (err) {
    console.error("Failed to read AIVA_Tasks_Store.json:", err);
  }
  return { tasks: [], reminders: [], updatedAt: new Date().toISOString() };
}

export function saveSyncedStore(data: { tasks?: any[]; reminders?: any[] }): SyncedStore {
  const current = getSyncedStore();
  const updated: SyncedStore = {
    tasks: data.tasks !== undefined ? data.tasks : current.tasks,
    reminders: data.reminders !== undefined ? data.reminders : current.reminders,
    updatedAt: new Date().toISOString(),
  };

  try {
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(updated, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write AIVA_Tasks_Store.json:", err);
  }

  return updated;
}
