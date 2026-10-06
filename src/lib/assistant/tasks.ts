export type Task = {
  id: string;
  title: string;
  done: boolean;
  due?: string | null | undefined;
  createdAt: string;
};

export const TASK_TOOL_NAMES = ["add_task", "update_task", "remove_task", "list_tasks"] as const;

/** Due dates are calendar dates in the user's local time, not UTC timestamps. */
export function getTaskAccountability(tasks: Task[], now = new Date()) {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const unfinished = tasks.filter((task) => !task.done);
  const overdue = unfinished.filter((task) => task.due && task.due < today);
  return { unfinished, overdue, meltdown: unfinished.length > 0 };
}
