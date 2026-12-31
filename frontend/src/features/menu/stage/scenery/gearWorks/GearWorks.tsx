"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { PointLight } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { ABOVE_FLOOR } from "../kit/geometry";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck, type Struck } from "../kit/struck";
import { useWorn } from "../kit/worn";
import type { SceneryProps } from "../types";
import { beatAt, REWIND_SECONDS } from "./clockwork";
import { Dragonflies } from "./Dragonflies";
import { GreatClock } from "./GreatClock";
import { CLOCK, DAIS } from "./layout";
import { BLUED_STEEL, DIAL_INLAY } from "./painting";
import { Steam } from "./Steam";
import { SunkenWheels } from "./SunkenWheels";

/** Brass handled for a century, copper gone brown, blued steel. */
const METALS = {
  brass: {
    color: "#d9a04a",
    roughness: 0.24,
    metalness: 1,
    wear: { grime: "#2c1a0a", covered: 0.4, patch: 0.16, grain: 0.035, depth: 0.1, scratched: 0.8, mirrors: 0.75 },
  },
  copper: {
    color: "#b06a42",
    roughness: 0.3,
    metalness: 1,
    wear: { grime: "#2f4a40", covered: 0.42, patch: 0.12, grain: 0.035, depth: 0.14, scratched: 0.6, mirrors: 0.7 },
  },
  steel: {
    color: "#5b86d8",
    roughness: 0.16,
    metalness: 1,
    wear: { grime: "#0a1226", covered: 0.2, patch: 0.2, grain: 0.03, depth: 0.04, scratched: 0.6, mirrors: 1.6 },
  },
  sunken: {
    color: "#a9783c",
    roughness: 0.34,
    metalness: 1,
    clippingPlanes: ABOVE_FLOOR,
    wear: { grime: "#1d140c", covered: 0.52, patch: 0.22, grain: 0.045, depth: 0.2, scratched: 0.7, mirrors: 0.7 },
  },
};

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
  const metals = useWorn(METALS);
  return (
    <>
      <MirrorDais dais={DAIS} marble={steel} inlay={inlay} shine={5} soft={3} />
      <GreatClock {...metals} struck={struck} />
      <SunkenWheels metal={metals.sunken} struck={struck} />
      <Dragonflies brass={metals.brass} struck={struck} />
      <Steam struck={struck} />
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
