export type Task = {
  id: string;
  title: string;
  done: boolean;
  due?: string | null | undefined;
  time?: string | null | undefined;
  createdAt: string;
};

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

/** Due dates are calendar dates in the user's local time, not UTC timestamps. */
export function getTaskAccountability(tasks: Task[], now = new Date()) {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const unfinished = tasks.filter((task) => !task.done);
  const overdue = unfinished.filter((task) => task.due && task.due < today);
  return { unfinished, overdue, meltdown: unfinished.length > 0 };
}
