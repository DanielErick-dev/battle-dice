/** Crimson Jester: the balls she juggles in her own gesture. */
import type { Object3D } from "three";
import { FIGURE_HEIGHT } from "@/features/characters/core/figure";
import { JugglingBalls } from "@/features/characters/jester/JugglingBalls";
import type { TokenFx } from "./types";

export function Juggling({ token, figure }: { token: TokenFx; figure: Object3D }) {
  const beats = token.character?.juggles;
  return beats && <JugglingBalls figure={figure} size={FIGURE_HEIGHT} beats={beats} acting={token.live.acting} />;
}
