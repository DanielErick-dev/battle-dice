"use client";

import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import type { Struck } from "../kit/struck";
import { DAIS } from "./layout";
import { NIGHT_MARBLE, SUN_INLAY } from "./painting";

/** Gold leaf that a slow sunbeam sweeps round, and a ring of light that runs out from where her sword strikes. */
const SUNLIT = /* glsl */ `
  float beam = pow(0.5 + 0.5 * cos(turn - uTime * 0.35), 10.0) + 0.6 * pow(0.5 + 0.5 * cos(turn * 2.0 + uTime * 0.23), 14.0);
  return vec3(0.72, 0.47, 0.16) * (0.75 + beam * 0.9) + vec3(1.0, 0.72, 0.3) * (beam * 0.35 + ring(reach) * 2.4);
`;

/** Her dais of night-blue marble with a golden sun set in it. `struck` reads the seconds since the ground shook. */
export function SunFloor({ struck }: { struck: Struck }) {
  const marble = useCanvasTexture(NIGHT_MARBLE);
  const mask = useCanvasTexture(SUN_INLAY);
  return <MirrorDais dais={DAIS} marble={marble} inlay={useInlay(mask, SUNLIT, struck)} shine={30} />;
}
