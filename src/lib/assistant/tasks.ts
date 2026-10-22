export type Task = {
  id: string;
  title: string;
  description?: string | null | undefined;
  done: boolean;
  due?: string | null | undefined;
  time?: string | null | undefined;
  moved?: boolean | null | undefined;
  createdAt: string;
  completedAt?: string | null | undefined;
  completedOnTime?: boolean | null | undefined;
  important?: boolean | null | undefined;
};

export function formatTimeRemaining(due?: string | null, time?: string | null, now = new Date()): string | null {
  if (!due) return null;

  let target: Date;
  if (time && /^\d{2}:\d{2}$/.test(time)) {
    target = new Date(`${due}T${time}:00`);
  } else {
    target = new Date(`${due}T23:59:59`);
  }

  if (isNaN(target.getTime())) return null;

  const diffMs = target.getTime() - now.getTime();

  if (diffMs >= 0) {
    const totalMins = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      const remHours = hours % 24;
      return `${days}d ${remHours}h remaining`;
    }
    if (hours > 0) {
      return `${hours}h ${mins}m remaining`;
    }
    return `${mins}m remaining`;
  } else {
    const overdueMins = Math.floor(Math.abs(diffMs) / (1000 * 60));
    const hours = Math.floor(overdueMins / 60);
    const mins = overdueMins % 60;
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      return `Overdue by ${days}d`;
    }
    if (hours > 0) {
      return `Overdue by ${hours}h ${mins}m`;
    }
    return `Overdue by ${mins}m`;
  }
}

export type Badge = {
  id: string;
  weekKey: string;
  title: string;
  description: string;
  icon: string;
  earnedAt: string;
  taskCount: number;
};

export const TASK_TOOL_NAMES = ["add_task", "update_task", "remove_task", "list_tasks"] as const;
export const MIN_WEEKLY_TASKS = 10;

export function getStartOfWeek(d: Date | string = new Date()): Date {
  const date = typeof d === "string" ? new Date(d.includes("T") ? d : `${d}T00:00:00`) : new Date(d);
  if (isNaN(date.getTime())) return new Date();
  const day = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date);
  monday.setDate(diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export function getWeekKey(d: Date | string = new Date()): string {
  const monday = getStartOfWeek(d);
  const year = monday.getFullYear();
  const month = String(monday.getMonth() + 1).padStart(2, "0");
  const date = String(monday.getDate()).padStart(2, "0");
  return `${year}-${month}-${date}`;
}

export function getWeekRangeLabel(weekKey: string): string {
  const monday = getStartOfWeek(weekKey);
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);

  const startMonth = monday.toLocaleDateString(undefined, { month: "short" });
  const startDate = monday.getDate();
  const endMonth = sunday.toLocaleDateString(undefined, { month: "short" });
  const endDate = sunday.getDate();
  const year = monday.getFullYear();

  if (startMonth === endMonth) {
    return `${startMonth} ${startDate} – ${endDate}, ${year}`;
  }
  return `${startMonth} ${startDate} – ${endMonth} ${endDate}, ${year}`;
}

export function getWeeklyStats(tasks: Task[], date: Date | string = new Date()) {
  const weekKey = getWeekKey(date);
  const weekTasks = tasks.filter((t) => getWeekKey(t.due || t.createdAt) === weekKey);
  const total = weekTasks.length;
  const completed = weekTasks.filter((t) => t.done).length;
  const hasMinimum10 = total >= MIN_WEEKLY_TASKS;
  const isComplete = hasMinimum10 && completed === total;

  return {
    weekKey,
    weekTasks,
    total,
    completed,
    hasMinimum10,
    isComplete,
  };
}

export function createBadgeForWeek(weekKey: string, taskCount: number): Badge {
  const weekLabel = getWeekRangeLabel(weekKey);
  return {
    id: `badge-${weekKey}`,
    weekKey,
    title: "Weekly Task Master",
    description: `Completed all ${taskCount} to-dos for the week of ${weekLabel}!`,
    icon: "🏆",
    earnedAt: new Date().toISOString(),
    taskCount,
  };
}

/** 
 * AIVA task accountability:
 * AIVA is stressed (meltdown = true) ONLY if an unfinished task passes its deadline.
 */
export function getTaskAccountability(tasks: Task[], now = new Date()) {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const unfinished = tasks.filter((task) => !task.done);
  const overdue = unfinished.filter((task) => {
    if (!task.due) return false;
    if (task.due < today) return true;
    if (task.due === today && task.time && task.time < currentTime) return true;
    return false;
  });

  // Meltdown triggers ONLY when there are overdue tasks past deadline
  return { unfinished, overdue, meltdown: overdue.length > 0 };
}

export async function logTaskToGoogleDocs(task: Task) {
  const spreadsheetId = process.env["GOOGLE_SPREADSHEET_ID"] || process.env["GOOGLE_SHEETS_API_KEY"];
  const webhookUrl = process.env["GOOGLE_DOCS_WEBHOOK_URL"] || process.env["GOOGLE_SHEETS_WEBHOOK_URL"];
  const apiKey = process.env["GOOGLE_SHEETS_API_KEY"] || process.env["LOVABLE_API_KEY"] || process.env["GROQ_API_KEY"];

  const statusLabel = task.done
    ? task.completedOnTime
      ? "Completed on time"
      : "Completed late"
    : "Pending";

  const titleWithPriority = task.important ? `[IMPORTANT] ${task.title}` : task.title;
  const record = {
    date: task.due || task.createdAt.slice(0, 10),
    time: task.time || "N/A",
    title: task.description ? `${titleWithPriority} (${task.description})` : titleWithPriority,
    status: statusLabel,
    completedAt: task.completedAt ? new Date(task.completedAt).toLocaleString() : "N/A",
  };

  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      return { success: true, method: "webhook" };
    } catch (err) {
      console.error("Docs/Sheets task webhook error:", err);
    }
  }

  if (spreadsheetId && apiKey && !spreadsheetId.includes("apps.googleusercontent.com")) {
    try {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Tasks!A:E:append?valueInputOption=USER_ENTERED`;
      await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          values: [[record.date, record.time, record.title, record.status, record.completedAt]],
        }),
      });
      return { success: true, method: "google_api" };
    } catch (err) {
      console.error("Docs/Sheets API error:", err);
    }
  }

  return { success: false, record };
}
