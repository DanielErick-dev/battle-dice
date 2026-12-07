"use client";

import { ContactShadow } from "../vfx/ContactShadow";
import { RunDust } from "../vfx/RunDust";
import type { TokenFx } from "./types";

/** Dust kicked up by the figure's feet as it runs. */
export function FootDust({ token }: { token: TokenFx }) {
  return <RunDust stride={token.live.stride} />;
}

/** The soft shadow right under the figure, fading with the body. */
export function FootShadow({ token }: { token: TokenFx }) {
  return <ContactShadow rise={token.live.rise} shown={token.live.shown} />;
}
