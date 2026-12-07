"use client";

import { Sparkles as DreiSparkles } from "@react-three/drei";
import { forwardRef, useCallback, type ComponentProps } from "react";
import type { Points, ShaderMaterial } from "three";

const DIVIDE = "0.05 / distanceToCenter - 0.1";
/** A point shrunk to one pixel samples exactly its centre: 0.05 / 0 is Inf, and bloom spreads the NaN into black squares. */
const GUARDED = "0.05 / max(distanceToCenter, 0.05) - 0.1";

/** drei's Sparkles, safe at any distance (see GUARDED). */
export const Sparkles = forwardRef<Points, ComponentProps<typeof DreiSparkles>>(function Sparkles(props, forwarded) {
  const attach = useCallback(
    (points: Points | null) => {
      guard(points);
      if (typeof forwarded === "function") forwarded(points);
      else if (forwarded) forwarded.current = points;
    },
    [forwarded],
  );
  return <DreiSparkles {...props} ref={attach} />;
});

export function guard(points: Points | null): void {
  const material = points?.material as ShaderMaterial | undefined;
  if (!material?.fragmentShader?.includes(DIVIDE)) return;
  material.fragmentShader = material.fragmentShader.replace(DIVIDE, GUARDED);
  material.needsUpdate = true;
}
