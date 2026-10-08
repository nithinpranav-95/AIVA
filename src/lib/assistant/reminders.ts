export type DailyReminder = {
  id: string;
  title: string;
  startTime: string; // "HH:MM" 24hr format e.g. "09:00"
  endTime: string;   // "HH:MM" 24hr format e.g. "17:00"
  enabled: boolean;
  createdAt: string;
};

export function formatTime12h(timeStr: string): string {
  if (!timeStr || !timeStr.includes(":")) return timeStr;
  const [hStr, mStr] = timeStr.split(":");
  let h = parseInt(hStr || "0", 10);
  const m = mStr || "00";
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${ampm}`;
}

export function formatReminderRange(startTime: string, endTime: string): string {
  return `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`;
}
