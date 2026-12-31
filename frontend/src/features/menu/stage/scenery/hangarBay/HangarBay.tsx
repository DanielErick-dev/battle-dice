"use client";

import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import type { SceneryProps } from "../types";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck } from "../kit/struck";
import { Drones } from "./Drones";
import { useFinishes } from "./finishes";
import { DAIS, POWER_OFF_SECONDS } from "./layout";
import { CIRCUITS, DECK } from "./painting";
import { PowerSurge } from "./PowerSurge";
import { PowerUp } from "./PowerUp";
import { ReactorRing } from "./ReactorRing";
import { Reticle } from "./Reticle";
import { ServiceArms } from "./ServiceArms";

/** Dead traces until the power's on; then current runs out along them, in pulses from there on. */
const CURRENT = /* glsl */ `
  float full = uStruck > 98.0 ? 0.0 : 1.0;
  float reached = full * smoothstep(0.1, -0.03, reach - uStruck * 1.5);
  float lane = floor(turn * 7.0);
  float pulse = pow(fract(reach * 1.4 - uTime * (0.35 + 0.25 * hash(vec2(lane, 1.0))) + hash(vec2(lane, 4.0))), 9.0);
  float lit = 0.05 + reached * (0.3 + 1.1 * pulse + 0.6 * exp(-uStruck * 0.8));
  return mix(vec3(0.01, 0.06, 0.09), vec3(0.22, 0.8, 1.0), min(lit, 1.0)) * (0.3 + lit) + vec3(0.5, 0.9, 1.0) * ring(reach) * full;
`;

/** Unidade Alva's stage: a service bay that lies dead until she's switched on, then wakes with her. */
export function HangarBay({ intro, setLights, introSeconds }: SceneryProps) {
  const struck = useStruck(introSeconds, POWER_OFF_SECONDS, intro);
  const finishes = useFinishes();
  const deck = useCanvasTexture(DECK);
  const circuits = useCanvasTexture(CIRCUITS);
  return (
    <group>
      <MirrorDais dais={DAIS} marble={deck} inlay={useInlay(circuits, CURRENT, struck)} shine={14} trim="#7fa9bd" />
      <ReactorRing introSeconds={introSeconds} finishes={finishes} />
      <ServiceArms introSeconds={introSeconds} finishes={finishes} />
      <Drones introSeconds={introSeconds} finishes={finishes} />
      <Reticle />
      <PowerUp setLights={setLights} introSeconds={introSeconds} />
      <PowerSurge introSeconds={introSeconds} />
    </group>
  );
}
