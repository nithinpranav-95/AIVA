import type { WeatherCostume } from "./outfit";
import rain_cozy from "@/assets/wardrobe/rain-cozy.asset.json";
import rain_minimal from "@/assets/wardrobe/rain-minimal.asset.json";
import rain_playful from "@/assets/wardrobe/rain-playful.asset.json";
import rain_props from "@/assets/wardrobe/rain-props.asset.json";
import sunny_cozy from "@/assets/wardrobe/sunny-cozy.asset.json";
import sunny_minimal from "@/assets/wardrobe/sunny-minimal.asset.json";
import sunny_playful from "@/assets/wardrobe/sunny-playful.asset.json";
import sunny_props from "@/assets/wardrobe/sunny-props.asset.json";
import winter_cozy from "@/assets/wardrobe/winter-cozy.asset.json";
import winter_minimal from "@/assets/wardrobe/winter-minimal.asset.json";
import winter_playful from "@/assets/wardrobe/winter-playful.asset.json";
import winter_props from "@/assets/wardrobe/winter-props.asset.json";

export const wardrobe: Record<WeatherCostume, string> = {
  "rain-cozy": rain_cozy.url,
  "rain-minimal": rain_minimal.url,
  "rain-playful": rain_playful.url,
  "rain-props": rain_props.url,
  "sunny-cozy": sunny_cozy.url,
  "sunny-minimal": sunny_minimal.url,
  "sunny-playful": sunny_playful.url,
  "sunny-props": sunny_props.url,
  "winter-cozy": winter_cozy.url,
  "winter-minimal": winter_minimal.url,
  "winter-playful": winter_playful.url,
  "winter-props": winter_props.url,
};
