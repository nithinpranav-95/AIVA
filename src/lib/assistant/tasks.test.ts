import { describe, it as test } from "node:test";
import { strict as assert } from "node:assert";
import {
  getTaskAccountability,
  getWeekKey,
  getWeeklyStats,
  createBadgeForWeek,
  type Task,
} from "./tasks";
import { formatScreenTime, getTodayKey } from "./screentime";

const task = (changes: Partial<Task> = {}): Task => ({
  id: "task-1",
  title: "Finish report",
  done: false,
  createdAt: "2026-10-06T10:00:00Z",
  ...changes,
});
const now = new Date(2026, 9, 6, 22, 28); // Oct 6, 2026 (Tuesday)

describe("AIVA task accountability", () => {
  test("unfinished task due in future does NOT trigger meltdown", () => {
    assert.equal(getTaskAccountability([task({ due: "2026-10-10" })], now).meltdown, false);
  });
  test("past due unfinished tasks trigger meltdown (stressed)", () => {
    assert.deepEqual(getTaskAccountability([task({ due: "2026-10-05" })], now).overdue.map(t => t.id), ["task-1"]);
    assert.equal(getTaskAccountability([task({ due: "2026-10-05" })], now).meltdown, true);
  });
  test("tasks due today without time passed are not overdue and do NOT trigger meltdown", () => {
    assert.deepEqual(getTaskAccountability([task({ due: "2026-10-06" })], now).overdue, []);
    assert.equal(getTaskAccountability([task({ due: "2026-10-06" })], now).meltdown, false);
  });
  test("completing all tasks clears meltdown", () => {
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

  test("createBadgeForWeek creates a valid badge object", () => {
    const badge = createBadgeForWeek("2026-10-05", 10);
    assert.equal(badge.weekKey, "2026-10-05");
    assert.equal(badge.taskCount, 10);
    assert.ok(badge.title.length > 0);
  });

  test("tasks can include time and completion status metadata", () => {
    const timedTask = task({ time: "14:30", completedOnTime: true });
    assert.equal(timedTask.time, "14:30");
    assert.equal(timedTask.completedOnTime, true);
  });
});

describe("Screen Time Tracking", () => {
  test("getTodayKey formats date to YYYY-MM-DD", () => {
    assert.equal(getTodayKey(now), "2026-10-06");
  });

  test("formatScreenTime formats seconds into human readable duration", () => {
    assert.equal(formatScreenTime(45), "45s");
    assert.equal(formatScreenTime(150), "2m");
    assert.equal(formatScreenTime(3720), "1h 2m");
  });
});