import type { RewardCostume } from "./outfit";
import type { Task } from "./tasks";

/** One finished to-do. Wins are append-only, keyed by task id, so a to-do pays out once and clearing the archive never lowers XP. */
export type Win = { id: string; date: string; xp: number };

export type Reward = { costume: RewardCostume; kind: "level" | "streak"; need: number };
export const REWARDS: Reward[] = [
  { costume: "reward-party", kind: "level", need: 2 },
  { costume: "reward-crown", kind: "streak", need: 3 },
  { costume: "reward-hero", kind: "level", need: 4 },
  { costume: "reward-astronaut", kind: "streak", need: 7 },
  { costume: "reward-wizard", kind: "level", need: 6 },
  { costume: "reward-champion", kind: "streak", need: 14 },
];

export const rewardGoal = (r: Reward) => (r.kind === "level" ? `Reach level ${r.need}` : `${r.need}-day streak`);

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function shiftDay(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 10 XP per to-do, +10 when important, +5 when a deadline was met. */
export function getTaskXp(task: Pick<Task, "important" | "due">, onTime: boolean): number {
  return 10 + (task.important ? 10 : 0) + (task.due && onTime ? 5 : 0);
}

/** Wins for finished to-dos that have not paid out yet. */
export function getNewWins(tasks: Task[], wins: Win[]): Win[] {
  const paid = new Set(wins.map((w) => w.id));
  return tasks
    .filter((t) => t.done && !paid.has(t.id))
    .map((t) => {
      const when = new Date(t.completedAt || t.createdAt);
      return {
        id: t.id,
        date: dayKey(Number.isNaN(when.getTime()) ? new Date() : when),
        xp: getTaskXp(t, t.completedOnTime === true),
      };
    });
}

/** Total XP needed to reach a level: 0, 50, 150, 300, 500, 750… */
export const xpForLevel = (level: number) => 25 * level * (level - 1);

export function getProgress(wins: Win[], today: string) {
  const xp = wins.reduce((sum, w) => sum + w.xp, 0);
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;

  const days = new Set(wins.map((w) => w.date));
  const doneToday = days.has(today);
  // Today still counts as open, so an unfinished day does not break the streak until it is over.
  let streak = 0;
  for (let d = doneToday ? today : shiftDay(today, -1); days.has(d); d = shiftDay(d, -1)) streak++;

  let bestStreak = 0;
  for (const day of days) {
    if (days.has(shiftDay(day, -1))) continue;
    let run = 0;
    for (let d = day; days.has(d); d = shiftDay(d, 1)) run++;
    bestStreak = Math.max(bestStreak, run);
  }

  const isUnlocked = (r: Reward) => (r.kind === "level" ? level : bestStreak) >= r.need;
  return {
    xp,
    level,
    levelXp: xp - xpForLevel(level),
    levelSize: xpForLevel(level + 1) - xpForLevel(level),
    streak,
    bestStreak,
    doneToday,
    week: Array.from({ length: 7 }, (_, i) => {
      const date = shiftDay(today, i - 6);
      return { date, done: days.has(date) };
    }),
    unlocked: REWARDS.filter(isUnlocked),
    next: REWARDS.find((r) => !isUnlocked(r)) ?? null,
  };
}
export type RewardProgress = ReturnType<typeof getProgress>;
