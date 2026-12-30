import type { RewardCostume, WeatherCostume } from "./outfit";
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

import forest_hoodie from "@/assets/wardrobe/forest-hoodie.asset.json";
import black_hoodie from "@/assets/wardrobe/black-hoodie.asset.json";
import teddy_hoodie from "@/assets/wardrobe/teddy-hoodie.asset.json";
import ivory_rollneck from "@/assets/wardrobe/ivory-rollneck.asset.json";
import burgundy_halfzip from "@/assets/wardrobe/burgundy-halfzip.asset.json";
import black_cableknit from "@/assets/wardrobe/black-cableknit.asset.json";
import reward_party from "@/assets/wardrobe/reward-party.asset.json";
import reward_crown from "@/assets/wardrobe/reward-crown.asset.json";
import reward_hero from "@/assets/wardrobe/reward-hero.asset.json";
import reward_astronaut from "@/assets/wardrobe/reward-astronaut.asset.json";
import reward_wizard from "@/assets/wardrobe/reward-wizard.asset.json";
import reward_champion from "@/assets/wardrobe/reward-champion.asset.json";

export const wardrobe: Record<WeatherCostume | RewardCostume, string> = {
  "reward-party": reward_party.url,
  "reward-crown": reward_crown.url,
  "reward-hero": reward_hero.url,
  "reward-astronaut": reward_astronaut.url,
  "reward-wizard": reward_wizard.url,
  "reward-champion": reward_champion.url,
  "forest-hoodie": forest_hoodie.url,
  "black-hoodie": black_hoodie.url,
  "teddy-hoodie": teddy_hoodie.url,
  "ivory-rollneck": ivory_rollneck.url,
  "burgundy-halfzip": burgundy_halfzip.url,
  "black-cableknit": black_cableknit.url,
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
