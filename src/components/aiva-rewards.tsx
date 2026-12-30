import type { CSSProperties, ReactNode } from "react";
import { Check, Flame, Lock, Sparkles, Volume2, VolumeX } from "lucide-react";
import { AivaMascot } from "@/components/aiva-mascot";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { COSTUME_LABELS, type Outfit, type RewardCostume } from "@/lib/assistant/outfit";
import { rewardGoal, type Reward, type RewardProgress } from "@/lib/assistant/rewards";
import { wardrobe } from "@/lib/assistant/wardrobe";

export type Celebration = { key: number; xp: number; headline: string; detail: string; unlocked: Reward[]; big: boolean };

let audio: AudioContext | null = null;
/** A short rising chime; big moments get a longer run. Silent when the browser blocks sound. */
export function playCelebration(big: boolean) {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const ctx = audio;
    (big ? [523, 659, 784, 1047, 1319] : [659, 988]).forEach((freq, i) => {
      const at = ctx.currentTime + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.14, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.5);
    });
  } catch { /* Sound is optional. */ }
}

function Confetti({ count }: { count: number }) {
  return <span aria-hidden="true" className="reward-confetti">
    {Array.from({ length: count }, (_, i) => {
      const angle = (i * 137.5 * Math.PI) / 180;
      const reach = 90 + ((i * 53) % 150);
      return <i key={i} style={{
        "--x": `${Math.round(Math.cos(angle) * reach)}px`,
        "--y": `${Math.round(Math.sin(angle) * reach - 70)}px`,
        "--turn": `${(i * 97) % 720}deg`,
        "--tone": `var(--confetti-${(i % 4) + 1})`,
        animationDelay: `${(i % 6) * 25}ms`,
      } as CSSProperties} />;
    })}
  </span>;
}

export function CelebrationOverlay({ celebration, outfit }: { celebration: Celebration; outfit: Outfit | null }) {
  // Spoken feedback comes from the to-do list's live message, so this layer is visual only.
  return <div key={celebration.key} aria-hidden="true" data-testid="celebration" className="pointer-events-none fixed inset-x-0 bottom-28 z-50 sm:bottom-10 flex justify-center px-4">
    <div className="reward-pop relative flex flex-col items-center">
      <Confetti count={celebration.big ? 56 : 30} />
      <AivaMascot moodClass="mascot-celebrate" outfit={outfit} className="size-40" />
      <div className="-mt-3 flex items-center gap-3 rounded-2xl bg-primary px-5 py-3 text-primary-foreground shadow-soft">
        <span className="font-display text-2xl font-semibold text-accent">+{celebration.xp} XP</span>
        <span className="text-sm"><span className="block font-semibold">{celebration.headline}</span><span className="block opacity-80">{celebration.detail}</span></span>
      </div>
    </div>
  </div>;
}

export function UnlockDialog({ celebration, onClose, onWear }: {
  celebration: Celebration | null;
  onClose: () => void;
  onWear: (costume: RewardCostume) => void;
}) {
  const reward = celebration?.unlocked[0];
  return <Dialog open={!!reward} onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className="max-w-sm overflow-hidden text-center">
      {reward && celebration && <>
        <div className="relative flex justify-center pt-8">
          <Confetti count={56} />
          <img src={wardrobe[reward.costume]} alt={`AIVA wearing ${COSTUME_LABELS[reward.costume]}`} width={1024} height={1024} className="mascot-celebrate size-56 object-contain" />
        </div>
        <DialogHeader className="sm:text-center">
          <DialogTitle className="text-2xl">{COSTUME_LABELS[reward.costume]} unlocked!</DialogTitle>
          <DialogDescription>{rewardGoal(reward)}: done. +{celebration.xp} XP for your latest win.</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center gap-2">
          <Button variant="outline" onClick={onClose}>Later</Button>
          <Button onClick={() => { onWear(reward.costume); onClose(); }}><Sparkles />Wear it now</Button>
        </div>
      </>}
    </DialogContent>
  </Dialog>;
}

/** The to-do panel's scoreboard: streak, last seven days, level and the next outfit to earn. */
export function RewardsCard({ progress, todayDone, todayTotal, sound, onSoundChange, wardrobeButton }: {
  progress: RewardProgress;
  todayDone: number;
  todayTotal: number;
  sound: boolean;
  onSoundChange: (on: boolean) => void;
  wardrobeButton: ReactNode;
}) {
  const { streak, doneToday, week, level, levelXp, levelSize, next } = progress;
  const headline = streak === 0 ? "Start a streak today"
    : doneToday ? "Streak safe for today" : "Finish one to keep it alive";
  const remaining = next?.kind === "level" ? `at level ${next.need}` : next ? `at a ${next.need}-day streak` : "";
  return <section aria-label="Streak and level" className="rewards-card m-4 rounded-3xl bg-primary p-5 text-primary-foreground">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <Flame className={`size-11 shrink-0 ${doneToday ? "reward-flame fill-accent text-accent" : "text-accent"}`} />
          <p><span className="font-display text-4xl font-semibold leading-none">{streak}</span> <span className="text-sm">day streak</span></p>
        </div>
        <p className="mt-2 font-display text-lg leading-snug">{headline}</p>
        <p className="text-xs opacity-80">{todayTotal ? `${todayDone} of ${todayTotal} due today done` : "Nothing due today. Any to-do counts."}</p>
      </div>
      {next && <div className="w-24 text-center">
        <div className="relative mx-auto size-20">
          <img src={wardrobe[next.costume]} alt="" width={1024} height={1024} className="reward-silhouette size-full object-contain" />
          <span className="absolute inset-0 grid place-items-center"><Lock className="size-5 text-accent" /></span>
        </div>
        <p className="text-[11px] leading-tight"><span className="block font-semibold">{COSTUME_LABELS[next.costume]}</span>{remaining}</p>
      </div>}
    </div>
    <ol className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Last seven days">
      {week.map(({ date, done }, i) => <li key={date} className="flex flex-col items-center gap-1 text-[10px]">
        <span className={`grid size-7 place-items-center rounded-full ${done ? "bg-accent text-accent-foreground" : `border border-dashed border-primary-foreground/40 ${i === 6 ? "reward-today" : ""}`}`}>{done && <Check className="size-4" strokeWidth={3} />}</span>
        <span className="opacity-80">{i === 6 ? "Today" : new Date(`${date}T12:00:00Z`).toLocaleDateString("en", { weekday: "short", timeZone: "UTC" })}</span>
        <span className="sr-only">{done ? "to-do finished" : "no to-do finished"}</span>
      </li>)}
    </ol>
    <div className="mt-4 flex items-center gap-3">
      <span className="shrink-0 text-sm font-semibold">Level {level}</span>
      <div role="progressbar" aria-label={`Progress to level ${level + 1}`} aria-valuemin={0} aria-valuemax={levelSize} aria-valuenow={levelXp} className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-primary-foreground/20">
        <div className="reward-level h-full rounded-full bg-accent" style={{ width: `${(levelXp / levelSize) * 100}%` }} />
      </div>
      <span className="shrink-0 text-xs opacity-80">{levelXp}/{levelSize} XP</span>
    </div>
    <div className="mt-4 flex items-center justify-between gap-2">
      {wardrobeButton}
      <Button type="button" variant="ghost" size="icon" aria-pressed={sound} aria-label="Celebration sound" title={sound ? "Celebration sound on" : "Celebration sound off"} onClick={() => onSoundChange(!sound)}>
        {sound ? <Volume2 /> : <VolumeX />}
      </Button>
    </div>
  </section>;
}
