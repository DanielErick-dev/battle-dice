/** Morwen's staff, out while she bangs it on the ground to call a beast. */
import type { Object3D } from "three";
import { MorwenStaff } from "@/features/characters/morwen/MorwenStaff";
import type { TokenFx } from "./types";

export function SummonStaff({ token, figure }: { token: TokenFx; figure: Object3D }) {
  if (!token.character?.holdsStaff) return null;
  return <MorwenStaff figure={figure} color={token.color} active={token.live.wandOut} />;
}
