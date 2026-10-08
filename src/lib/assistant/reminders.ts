export type DailyReminder = {
  id: string;
  title: string;
  startDate?: string | null; // "YYYY-MM-DD"
  endDate?: string | null;   // "YYYY-MM-DD"
  startTime?: string | null; // "HH:MM" 24hr format
  endTime?: string | null;   // "HH:MM" 24hr format
  enabled: boolean;
  completedCount?: number;   // Number of times this daily to-do has been completed
  lastCompletedAt?: string | null; // ISO 8601 timestamp
  createdAt: string;
};

export function formatTime12h(timeStr?: string | null): string {
  if (!timeStr || !timeStr.includes(":")) return timeStr || "";
  const [hStr, mStr] = timeStr.split(":");
  let h = parseInt(hStr || "0", 10);
  const m = mStr || "00";
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${ampm}`;
}

export function formatReminderRange(
  startDate?: string | null,
  endDate?: string | null,
  startTime?: string | null,
  endTime?: string | null
): string {
  const parts: string[] = [];
  if (startDate && endDate) {
    parts.push(`${startDate} to ${endDate}`);
  } else if (startDate) {
    parts.push(`From ${startDate}`);
  } else if (endDate) {
    parts.push(`Until ${endDate}`);
  }

  if (startTime && endTime) {
    parts.push(`${formatTime12h(startTime)} – ${formatTime12h(endTime)}`);
  } else if (startTime) {
    parts.push(`At ${formatTime12h(startTime)}`);
  }

  return parts.length > 0 ? parts.join(" • ") : "Daily";
}
