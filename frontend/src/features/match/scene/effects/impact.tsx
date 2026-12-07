"use client";

import { ImpactBurst } from "../vfx/ImpactBurst";
import type { TokenFx } from "./types";

/** A burst at the feet of whoever a hit lands on (see token/impact). */
export function HitBurst({ token }: { token: TokenFx }) {
  const hit = token.hit;
  return <ImpactBurst trigger={hit?.recoil ? hit.id : null} strength={hit?.strength ?? 0} />;
}
