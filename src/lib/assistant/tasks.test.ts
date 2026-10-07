import { describe, it as test } from "node:test";
import { strict as assert } from "node:assert";
import {
  getTaskAccountability,
  getWeekKey,
  getWeeklyStats,
  fillWeeklyTasksToMinimum,
  createBadgeForWeek,
  type Task,
} from "./tasks";

const task = (changes: Partial<Task> = {}): Task => ({
  id: "task-1",
  title: "Finish report",
  done: false,
  createdAt: "2026-10-06T10:00:00Z",
  ...changes,
});
const now = new Date(2026, 9, 6, 22, 28); // Oct 6, 2026 (Tuesday)

describe("AIVA task accountability", () => {
  test("unfinished tasks trigger meltdown even without a due date", () => {
    assert.equal(getTaskAccountability([task()], now).meltdown, true);
  });
  test("past due unfinished tasks are overdue", () => {
    assert.deepEqual(getTaskAccountability([task({ due: "2026-10-05" })], now).overdue.map(t => t.id), ["task-1"]);
  });
  test("tasks due today are not overdue", () => {
    assert.deepEqual(getTaskAccountability([task({ due: "2026-10-06" })], now).overdue, []);
  });
  test("completing all tasks clears meltdown, including past due tasks", () => {
    const result = getTaskAccountability([task({ done: true, due: "2026-10-05" })], now);
    assert.equal(result.meltdown, false);
    assert.deepEqual(result.overdue, []);
  });
  test("an empty task list stays calm", () => {
    assert.equal(getTaskAccountability([], now).meltdown, false);
  });
});

describe("Weekly tasks & Badges", () => {
  test("calculates correct weekKey for Tuesday Oct 6 2026 (Monday Oct 5)", () => {
    assert.equal(getWeekKey(now), "2026-10-05");
  });

  test("does NOT mark week complete if fewer than 10 tasks, even if 100% done", () => {
    const tasks = Array.from({ length: 5 }, (_, i) =>
      task({ id: `t-${i}`, done: true, due: "2026-10-06" })
    );
    const stats = getWeeklyStats(tasks, now);
    assert.equal(stats.total, 5);
    assert.equal(stats.completed, 5);
    assert.equal(stats.hasMinimum10, false);
    assert.equal(stats.isComplete, false);
  });

  test("marks week complete if 10+ tasks and all are done", () => {
    const tasks = Array.from({ length: 10 }, (_, i) =>
      task({ id: `t-${i}`, done: true, due: "2026-10-06" })
    );
    const stats = getWeeklyStats(tasks, now);
    assert.equal(stats.total, 10);
    assert.equal(stats.completed, 10);
    assert.equal(stats.hasMinimum10, true);
    assert.equal(stats.isComplete, true);
  });

  test("fillWeeklyTasksToMinimum adds tasks until at least 10 exist for the week", () => {
    const existing = [task({ id: "t-1", title: "Custom task", due: "2026-10-06" })];
    const filled = fillWeeklyTasksToMinimum(existing, now);
    const stats = getWeeklyStats(filled, now);
    assert.equal(stats.total >= 10, true);
  });

  test("createBadgeForWeek creates a valid badge object", () => {
    const badge = createBadgeForWeek("2026-10-05", 10);
    assert.equal(badge.weekKey, "2026-10-05");
    assert.equal(badge.taskCount, 10);
    assert.ok(badge.title.length > 0);
  });

  test("tasks can include time property", () => {
    const timedTask = task({ time: "14:30" });
    assert.equal(timedTask.time, "14:30");
  });
});