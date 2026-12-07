"use client";

import { Suspense } from "react";
import { WarmGroup } from "../WarmGroup";
import type { TokenEffect, TokenFx } from "../effects/types";

/** Each effect waits for its own models apart: one still loading never blanks the figure or the scene. */
export function TokenEffects({ effects, token }: { effects: readonly TokenEffect[]; token: TokenFx }) {
  return (
    <WarmGroup>
      {effects.map((Effect, index) => (
        <Suspense key={index} fallback={null}>
          <Effect token={token} />
        </Suspense>
      ))}
    </WarmGroup>
  );
}

/** Stand-in figure while a model loads, or for a player without one. */
export function Placeholder({ color }: { color: string }) {
  return (
    <mesh position-y={0.55} castShadow>
      <capsuleGeometry args={[0.24, 0.5, 8, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} roughness={0.35} />
    </mesh>
  );
}
