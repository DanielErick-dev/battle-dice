"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, PointLight } from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { Vortex } from "@/features/characters/tenzai/Vortex";
import { GrassTufts } from "../kit/GrassTufts";
import { useInlay } from "../kit/inlay";
import { preloadProps } from "../kit/matchAssets";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck, type Struck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { Columns } from "./Columns";
import { DAIS, GROUND, POOL, VOLCANO, WHIRL } from "./layout";
import { LeafSpiral } from "./LeafSpiral";
import { LowClouds } from "./LowClouds";
import { FOUR_SIGNS, JADE } from "./painting";
import { surgeOf } from "./peak";
import { Pool } from "./Pool";
import { Summit } from "./Summit";
import { Volcano } from "./Volcano";
import { Waterfall } from "./Waterfall";
import { WindStreaks } from "./WindStreaks";

preloadProps(["tenzaiBoulder", "leviathan"]);

/** No grass grows out of the water. */
const POOL_BARE = { ...POOL, radius: POOL.radius * 1.2 };

/** The first element answers him this far into his intro. */
const FIRST_WAKES = 0.35;

/** Each quarter lights in its element's colour as that element wakes (as in peak.ts), then glows on. */
const QUARTERS = /* glsl */ `
  bool left = turn > 1.5708 || turn < -1.5708, back = turn > 0.0;
  vec3 own = left ? (back ? vec3(1.0, 0.3, 0.04) : vec3(0.1, 0.55, 0.95)) : (back ? vec3(0.62, 1.0, 0.84) : vec3(0.72, 0.62, 0.2));
  float wakes = left ? (back ? 0.8 : 0.0) : (back ? 1.2 : 0.4);
  float since = uStruck > 98.0 ? -1.0 : uStruck - wakes;
  float awake = smoothstep(0.0, 0.35, since);
  float flare = awake * exp(-max(since - 0.35, 0.0) * 0.8);
  float breath = 0.75 + 0.25 * sin(uTime * 1.2 + wakes * 5.0);
  float drift = 0.7 + 0.5 * noise(vec2(turn * 4.0, reach * 7.0 - uTime * 0.8));
  return mix(vec3(0.2, 0.26, 0.23), own * drift * breath, 0.25 + 0.75 * awake) * (0.9 + 1.8 * flare);
`;

/** Tenzai's stage: a mountain top where each element has a corner of its own, and wakes in turn as he calls. */
export function ElementalPeak({ intro, introSeconds }: SceneryProps) {
  return <Peak key={intro} introSeconds={introSeconds} />;
}

function Peak({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const struck = useStruck(introSeconds, FIRST_WAKES);
  const jade = useCanvasTexture(JADE);
  const signs = useCanvasTexture(FOUR_SIGNS);
  return (
    <>
      <MirrorDais dais={DAIS} marble={jade} inlay={useInlay(signs, QUARTERS, struck)} shine={14} trim="#8d7a48" />
      <Summit />
      <group position-y={GROUND}>
        <GrassTufts count={46} inner={DAIS.lower} outer={1.5} clear={POOL_BARE} root="#1c2f12" tip="#7ea843" />
      </group>
      <Pool struck={struck} />
      <Waterfall />
      <Volcano struck={struck} />
      <Columns struck={struck} />
      <Whirl struck={struck} />
      <LeafSpiral />
      <WindStreaks />
      <LowClouds />
      <Firelight struck={struck} />
    </>
  );
}

/** The whirlwind on its corner, wandering a little; it towers as the wind answers. */
function Whirl({ struck }: { struck: Struck }) {
  const root = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const surge = surgeOf("wind", struck());
    root.current?.position.set(WHIRL.x + Math.sin(t * 0.5) * 0.09, GROUND, WHIRL.z + Math.cos(t * 0.37) * 0.07);
    root.current?.scale.set(1 + surge * 0.5, 1 + surge * 0.45, 1 + surge * 0.5);
  });
  return (
    <group ref={root}>
      <Vortex height={WHIRL.height} radius={WHIRL.radius} speed={5} />
    </group>
  );
}

/** The volcano's glow on the stones round it. */
function Firelight({ struck }: { struck: Struck }) {
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (light.current)
      light.current.intensity = 1.6 + 0.25 * Math.sin(t * 7) + 0.2 * Math.sin(t * 13) + 5 * surgeOf("fire", struck());
  });
  return (
    <pointLight
      ref={light}
      position={[VOLCANO.x + 0.25, GROUND + VOLCANO.height + 0.35, VOLCANO.z + 0.3]}
      color="#ff8a3a"
      distance={2.6}
      decay={2}
    />
  );
}
