import { test } from "node:test";
import assert from "node:assert/strict";
import { getNewWins, getProgress, getTaskXp, type Win } from "./rewards";
import type { Task } from "./tasks";

const task = (over: Partial<Task>): Task => ({
  id: "a", title: "A", done: true, createdAt: "2026-12-30T09:00:00", completedAt: "2026-12-30T10:00:00", ...over,
});
const win = (date: string, xp = 10): Win => ({ id: `${date}-${xp}`, date, xp });

test("important and on-time to-dos are worth more", () => {
  assert.equal(getTaskXp({}, false), 10);
  assert.equal(getTaskXp({ important: true }, false), 20);
  assert.equal(getTaskXp({ important: true, due: "2026-12-30" }, true), 25);
});

test("a to-do pays out once, even when reopened and finished again", () => {
  const first = getNewWins([task({})], []);
  assert.deepEqual(first, [{ id: "a", date: "2026-12-30", xp: 10 }]);
  assert.deepEqual(getNewWins([task({ completedAt: "2026-12-31T10:00:00" })], first), []);
  assert.deepEqual(getNewWins([task({ id: "b", done: false })], first), []);
});

test("a streak survives until the day is over and resets after a missed day", () => {
  const wins = [win("2026-12-28"), win("2026-12-29")];
  assert.equal(getProgress(wins, "2026-12-29").streak, 2);
  assert.equal(getProgress(wins, "2026-12-30").streak, 2);
  assert.equal(getProgress(wins, "2026-12-31").streak, 0);
});

test("streaks run across month, year and clock changes", () => {
  assert.equal(getProgress([win("2026-12-31"), win("2027-01-01")], "2027-01-01").streak, 2);
  assert.equal(getProgress([win("2026-03-28"), win("2026-03-29"), win("2026-03-30")], "2026-03-30").streak, 3);
});

test("levels rise at the XP threshold", () => {
  assert.equal(getProgress([win("2026-12-30", 49)], "2026-12-30").level, 1);
  assert.equal(getProgress([win("2026-12-30", 50)], "2026-12-30").level, 2);
});

test("an outfit earned by a streak stays unlocked after the streak ends", () => {
  const wins = [win("2026-12-01"), win("2026-12-02"), win("2026-12-03")];
  const p = getProgress(wins, "2026-12-30");
  assert.equal(p.streak, 0);
  assert.ok(p.unlocked.some((r) => r.costume === "reward-crown"));
  assert.ok(!p.unlocked.some((r) => r.costume === "reward-astronaut"));
});
