import mascot from "@/assets/aiva-3d.png";
import type { Outfit } from "@/lib/assistant/outfit";
import { wardrobe } from "@/lib/assistant/wardrobe";
import type { WeatherScene } from "@/lib/assistant/weather-scene";
import { AivaWeatherBack, AivaWeatherFront } from "@/components/aiva-weather";

export function AivaMascot({ className, moodClass, meltdown = false, outfit, weather }: {
  className: string;
  moodClass: string;
  meltdown?: boolean;
  outfit?: Outfit | null;
  weather?: WeatherScene | null;
}) {
  const costume = outfit?.costume;
  const image = costume ? wardrobe[costume] : mascot;
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ containerType: "inline-size" }}>
      {weather && <AivaWeatherBack scene={weather} />}
      <img src={image} alt="AIVA" title={costume ? `AIVA · ${costume.replaceAll("-", " · ")}` : "AIVA"} width={1024} height={1024}
        onError={(event) => { if (event.currentTarget.getAttribute("src") !== mascot) event.currentTarget.src = mascot; }}
        className={`h-full w-full object-contain ${meltdown ? "mascot-meltdown" : moodClass}`} />
      {meltdown && <img src={image} alt="" aria-hidden="true" width={1024} height={1024}
        className="mascot-glitch-echo absolute inset-0 h-full w-full object-contain" />}
      {outfit && !costume && (
        <span aria-hidden="true" className={`pointer-events-none absolute inset-0 ${meltdown ? "" : moodClass}`}
          style={{ lineHeight: 1 }}>
          {outfit.head && <span className="absolute left-1/2 top-[2%] -translate-x-1/2 rotate-[-8deg]" style={{ fontSize: "28cqw" }}>{outfit.head}</span>}
          {outfit.face && <span className="absolute left-1/2 top-[34%] -translate-x-1/2" style={{ fontSize: "26cqw" }}>{outfit.face}</span>}
          {outfit.neck && <span className="absolute left-1/2 top-[60%] -translate-x-1/2" style={{ fontSize: "26cqw" }}>{outfit.neck}</span>}
          {outfit.hand && <span className="absolute right-[-4%] top-[30%] rotate-[12deg]" style={{ fontSize: "34cqw" }}>{outfit.hand}</span>}
        </span>
      )}
      {weather && <AivaWeatherFront scene={weather} />}
    </span>
  );
}
