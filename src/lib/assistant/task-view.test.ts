import { test } from "node:test";
import { strict as assert } from "node:assert";
import { getTaskView } from "./task-view";
import type { Task } from "./tasks";
const now = new Date(2026, 11, 30, 12);
const tasks: Task[] = [
  { id: "future", title: "Later", due: "2027-01-01", done: false, createdAt: "2026-12-30" },
  { id: "today", title: "Today", due: "2026-12-30", important: true, done: false, createdAt: "2026-12-30" },
  { id: "late", title: "Late", due: "2026-12-29", done: false, createdAt: "2026-12-29" },
  { id: "done", title: "Done", due: "2026-12-30", done: true, createdAt: "2026-12-30" },
];
test("open tasks group overdue before today and upcoming without deleting anything", () => {
  assert.deepEqual(getTaskView(tasks, "All", now).visible.map(t => t.id), ["late", "today", "future"]);
  assert.equal(tasks.length, 4);
});
test("filters include only matching open tasks", () => {
  for (const [filter, id] of [["Overdue", "late"], ["Today", "today"], ["Important", "today"]])
    assert.deepEqual(getTaskView(tasks, filter ?? "", now).visible.map(t => t.id), [id]);
});
test("daily progress includes completed tasks due today only", () => {
  const view = getTaskView(tasks, "All", now);
  assert.equal(view.todayDone, 1);
  assert.equal(view.todayTotal, 2);
});