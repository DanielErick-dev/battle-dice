/** What someone brings out in their own gesture (their signature clip). */
import type { Object3D } from "three";
import { GestureProp } from "@/features/characters/accessories/GestureProp";
import { FIGURE_HEIGHT } from "@/features/characters/core/figure";
import { JugglingBalls } from "@/features/characters/jester/JugglingBalls";
import type { TokenFx } from "./types";

export function Juggling({ token, figure }: { token: TokenFx; figure: Object3D }) {
  const beats = token.character?.juggles;
  return beats && <JugglingBalls figure={figure} size={FIGURE_HEIGHT} beats={beats} acting={token.live.acting} />;
}

export function OwnGesture({ token, figure }: { token: TokenFx; figure: Object3D }) {
  const gesture = token.character?.gesture;
  return gesture && <GestureProp gesture={gesture} figure={figure} size={FIGURE_HEIGHT} acting={token.live.acting} />;
}
