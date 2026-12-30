import { getTaskAccountability, type Task } from "./tasks";

export const TASK_FILTERS = ["All", "Overdue", "Today", "Important"] as const;
export type TaskFilter = typeof TASK_FILTERS[number];
export function getTaskView(tasks: Task[], filter: string, now: Date) {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const overdue = new Set(getTaskAccountability(tasks, now).overdue.map(t => t.id));
  const open = tasks.filter(t => !t.done);
  const group = (t: Task) => overdue.has(t.id) ? "Overdue" : t.due === today ? "Today" : "Coming up";
  const visible = open.filter(t => filter === "Overdue" ? overdue.has(t.id) : filter === "Today" ? t.due === today : filter === "Important" ? t.important : true);
  return { visible: visible.sort((a, b) => ["Overdue", "Today", "Coming up"].indexOf(group(a)) - ["Overdue", "Today", "Coming up"].indexOf(group(b))), group,
    counts: { All: open.length, Overdue: overdue.size, Today: open.filter(t => t.due === today).length, Important: open.filter(t => t.important).length },
    todayTotal: tasks.filter(t => t.due === today).length,
    todayDone: tasks.filter(t => t.due === today && t.done).length };
}