import { useState } from "react";
import { Shirt, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { COSTUME_LABELS, type WeatherCostume } from "@/lib/assistant/outfit";
import { wardrobe } from "@/lib/assistant/wardrobe";

export function OutfitPicker({ available, active, preference, onChange }: {
  available: WeatherCostume[];
  active: WeatherCostume | undefined;
  preference: string | null;
  onChange: (value: WeatherCostume | null) => void;
}) {
  const [open, setOpen] = useState(false);
  return <>
    <Button size="sm" variant="outline" className="mt-2" onClick={() => setOpen(true)}><Shirt />Change outfit</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85dvh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>AIVA’s wardrobe</DialogTitle>
          <DialogDescription>Looks for the current weather</DialogDescription>
        </DialogHeader>
        <Button variant={preference === null ? "default" : "outline"} onClick={() => { onChange(null); setOpen(false); }}><Sparkles />Let AIVA choose</Button>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {available.map(costume => <Button key={costume} variant="outline" aria-pressed={active === costume}
            className={`h-auto min-w-0 flex-col gap-2 p-2 ${active === costume ? "border-primary bg-secondary" : ""}`}
            onClick={() => { onChange(costume); setOpen(false); }}>
            <img src={wardrobe[costume]} alt="" className="aspect-square w-full object-contain" width={1024} height={1024} />
            <span className="min-h-8 w-full whitespace-normal text-center text-xs">{COSTUME_LABELS[costume]}</span>
          </Button>)}
        </div>
      </DialogContent>
    </Dialog>
  </>;
}