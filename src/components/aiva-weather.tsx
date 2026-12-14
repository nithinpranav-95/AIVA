import type { CSSProperties } from "react";
import type { WeatherScene } from "@/lib/assistant/weather-scene";

const vars = (values: Record<string, string>) => values as CSSProperties;

/** Sun sits behind AIVA so it peeks out from the corner. */
export function AivaWeatherBack({ scene }: { scene: WeatherScene }) {
  if (scene.sky !== "sun") return null;
  return (
    <span aria-hidden="true" className="aiva-weather">
      <span className="aiva-sun"><i className="aiva-sun-rays" /><i className="aiva-sun-disc" /></span>
    </span>
  );
}

/** Snow, rain and wind pass in front of AIVA. Positions are fixed per index so server and browser match. */
export function AivaWeatherFront({ scene }: { scene: WeatherScene }) {
  const falling = scene.sky === "snow" || scene.sky === "rain";
  if (!falling && !scene.windy) return null;
  const count = scene.sky === "snow" ? 18 : 22;
  const lean = scene.windy ? -24 : 0;
  return (
    <span aria-hidden="true" data-weather={scene.sky ?? "wind"} data-windy={scene.windy} className="aiva-weather aiva-weather-front">
      {falling && Array.from({ length: count }, (_, i) => {
        const snow = scene.sky === "snow";
        const duration = snow ? 5 + (i % 5) * 0.9 : 0.9 + (i % 4) * 0.18;
        const speed = scene.windy ? 0.7 : 1;
        return (
          <i key={i} className={snow ? "aiva-snow" : "aiva-rain"} style={vars({
            left: `${((i * 37 + 11) % 100) + (scene.windy ? -22 : 0)}cqw`,
            "--dur": `${(duration * speed).toFixed(2)}s`,
            "--delay": `${(-(i * 0.61) % duration).toFixed(2)}s`,
            "--tilt": `${lean + (snow ? ((i % 5) - 2) * 4 : 0)}deg`,
            "--rest": `${(i * 53) % 90}cqw`,
            "--size": snow ? `${1.5 + (i % 3) * 0.6}cqw` : "1",
          })} />
        );
      })}
      {scene.windy && Array.from({ length: 9 }, (_, i) => (
        <i key={`g${i}`} className="aiva-gust" style={vars({
          top: `${8 + ((i * 29) % 82)}cqw`,
          "--w": `${26 + (i % 3) * 12}cqw`,
          "--dur": `${1.6 + (i % 3) * 0.5}s`,
          "--delay": `${(-i * 0.45).toFixed(2)}s`,
          "--rest": `${(i * 31) % 70}cqw`,
        })} />
      ))}
    </span>
  );
}
