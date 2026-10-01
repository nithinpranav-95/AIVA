export type Task = {
  id: string;
  title: string;
  done: boolean;
  due?: string | null | undefined;
  createdAt: string;
};

export const TASK_TOOL_NAMES = ["add_task", "update_task", "remove_task", "list_tasks"] as const;
