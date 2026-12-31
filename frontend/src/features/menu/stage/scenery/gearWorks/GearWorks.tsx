"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { MeshStandardMaterial, type PointLight } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposal } from "../kit/dispose";
import { ABOVE_FLOOR } from "../kit/geometry";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck, type Struck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { beatAt, REWIND_SECONDS } from "./clockwork";
import { GreatClock } from "./GreatClock";
import { CLOCK, DAIS } from "./layout";
import { BLUED_STEEL, DIAL_INLAY } from "./painting";
import { SunkenWheels } from "./SunkenWheels";

/** The works wake this far into his entrance. */
const WAKE = 0.35;
/** The brass glows where the second hand would be, dragging a tail, and all of it flares as time runs on again. */
const TICKING = /* glsl */ `
  float since = uStruck - ${REWIND_SECONDS.toFixed(2)};
  float beat = since < 0.0 ? -30.0 * smoothstep(0.0, 1.0, uStruck / ${REWIND_SECONDS.toFixed(2)}) : floor(since);
  // Clockwise from the twelve at the back.
  float at = fract(0.25 - turn / 6.28318 - beat / 60.0);
  float hand = pow(1.0 - fract(1.0 - at + 0.004), 14.0) * smoothstep(0.55, 0.75, reach);
  float ran = max(since, 0.0);
  float flare = since < 0.0 ? 0.0 : exp(-pow((reach - ran * 1.1) * 6.0, 2.0)) * exp(-ran * 0.9);
  return vec3(0.62, 0.37, 0.13) + vec3(1.0, 0.62, 0.24) * hand * 1.4 + vec3(0.45, 0.8, 1.0) * flare * 2.2;
`;

/** Cronos's stage: a clock's face in blued steel, the works of a great clock behind him, and time running back as he arrives. */
export function GearWorks({ intro, introSeconds }: SceneryProps) {
  return <Works key={intro} introSeconds={introSeconds} />;
}

function Works({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const struck = useStruck(introSeconds, WAKE);
  const steel = useCanvasTexture(BLUED_STEEL);
  const mask = useCanvasTexture(DIAL_INLAY);
  const inlay = useInlay(mask, TICKING, struck);
  const metals = useMemo(
    () => ({
      brass: metal("#cf9445", "#3d2207"),
      copper: metal("#a5744f", "#22100a"),
      steel: metal("#5a77ad", "#101f42"),
      sunken: Object.assign(metal("#a8743a", "#2c1806"), { clippingPlanes: ABOVE_FLOOR }),
    }),
    [],
  );
  useDisposal(metals);
  return (
    <>
      <MirrorDais dais={DAIS} marble={steel} inlay={inlay} shine={6} />
      <GreatClock {...metals} struck={struck} />
      <SunkenWheels metal={metals.sunken} struck={struck} />
      <Furnace struck={struck} />
    </>
  );
}

/** The warm light among the wheels, that jumps a little with every beat. */
function Furnace({ struck }: { struck: Struck }) {
  const light = useRef<PointLight>(null);
  useFrame(() => {
    if (!light.current) return;
    const beat = beatAt(struck());
    light.current.intensity = 2.6 + 0.9 * (Math.ceil(beat) - beat);
  });
  return (
    <>
      <pointLight ref={light} position={[0, CLOCK.y, CLOCK.z + 0.35]} color="#ffa24d" distance={3.2} decay={2} />
      {/* On him from in front, or his brass is a silhouette against the works. */}
      <pointLight position={[0.7, 1.9, 1.5]} color="#ffe2b8" intensity={5} distance={3.4} decay={2} />
    </>
  );
}

const metal = (color: string, emissive: string) =>
  new MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.7, roughness: 0.32, metalness: 0.7 });
