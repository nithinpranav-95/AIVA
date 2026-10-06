import { describe, it as test } from "node:test";
import { strict as assert } from "node:assert";
import { getTaskAccountability, type Task } from "./tasks";

const task = (changes: Partial<Task> = {}): Task => ({
  id: "task-1", title: "Finish report", done: false,
  createdAt: "2026-10-06T10:00:00Z", ...changes,
});
const now = new Date(2026, 9, 6, 22, 28);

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