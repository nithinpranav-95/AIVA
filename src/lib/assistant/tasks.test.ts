import { describe, expect, test } from "bun:test";
import { getTaskAccountability, type Task } from "./tasks";

const task = (changes: Partial<Task> = {}): Task => ({
  id: "task-1", title: "Finish report", done: false,
  createdAt: "2026-10-06T10:00:00Z", ...changes,
});
const now = new Date(2026, 9, 6, 22, 28);

describe("AIVA task accountability", () => {
  test("unfinished tasks trigger meltdown even without a due date", () => {
    expect(getTaskAccountability([task()], now).meltdown).toBe(true);
  });
  test("past due unfinished tasks are overdue", () => {
    expect(getTaskAccountability([task({ due: "2026-10-05" })], now).overdue.map(t => t.id)).toEqual(["task-1"]);
  });
  test("tasks due today are not overdue", () => {
    expect(getTaskAccountability([task({ due: "2026-10-06" })], now).overdue).toEqual([]);
  });
  test("completing all tasks clears meltdown, including past due tasks", () => {
    const result = getTaskAccountability([task({ done: true, due: "2026-10-05" })], now);
    expect(result.meltdown).toBe(false);
    expect(result.overdue).toEqual([]);
  });
  test("an empty task list stays calm", () => {
    expect(getTaskAccountability([], now).meltdown).toBe(false);
  });
});