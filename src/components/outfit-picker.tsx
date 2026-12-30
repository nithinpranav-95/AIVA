import { useState } from "react";
import { Lock, Shirt, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { COSTUME_LABELS, type RewardCostume, type WeatherCostume } from "@/lib/assistant/outfit";
import { REWARDS, rewardGoal } from "@/lib/assistant/rewards";
import { wardrobe } from "@/lib/assistant/wardrobe";

export function OutfitPicker({ available, unlocked, active, preference, onChange, label = "Change outfit", className = "mt-2" }: {
  available: WeatherCostume[];
  unlocked: RewardCostume[];
  active: WeatherCostume | RewardCostume | undefined;
  preference: string | null;
  onChange: (value: WeatherCostume | RewardCostume | null) => void;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const look = (costume: WeatherCostume | RewardCostume, goal?: string) => <Button key={costume} variant="outline" aria-pressed={active === costume} disabled={!!goal}
    className={`h-auto min-w-0 flex-col gap-2 p-2 disabled:opacity-100 ${active === costume ? "border-primary bg-secondary" : ""}`}
    onClick={() => { onChange(costume); setOpen(false); }}>
    <span className="relative block w-full">
      <img src={wardrobe[costume]} alt="" className={`aspect-square w-full object-contain ${goal ? "opacity-30 grayscale" : ""}`} width={1024} height={1024} />
      {goal && <Lock className="absolute inset-0 m-auto size-6" />}
    </span>
    <span className="min-h-8 w-full whitespace-normal text-center text-xs">{COSTUME_LABELS[costume]}{goal && <span className="block text-muted-foreground">{goal}</span>}</span>
  </Button>;
  return <>
    <Button size="sm" variant="outline" className={`text-foreground ${className}`} onClick={() => setOpen(true)}><Shirt />{label}</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85dvh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>AIVA’s wardrobe</DialogTitle>
          <DialogDescription>Rewards you earn, plus looks for the current weather</DialogDescription>
        </DialogHeader>
        <Button variant={preference === null ? "default" : "outline"} onClick={() => { onChange(null); setOpen(false); }}><Sparkles />Let AIVA choose</Button>
        <h3 className="font-display text-lg">Rewards · {unlocked.length} of {REWARDS.length} earned</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {REWARDS.map(r => look(r.costume, unlocked.includes(r.costume) ? undefined : rewardGoal(r)))}
        </div>
        {available.length > 0 && <>
          <h3 className="font-display text-lg">For today’s weather</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{available.map(costume => look(costume))}</div>
        </>}
      </DialogContent>
    </Dialog>
  </>;
}
