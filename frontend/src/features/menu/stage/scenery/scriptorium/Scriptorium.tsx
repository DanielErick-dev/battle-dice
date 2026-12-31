"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { PointLight } from "three";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useInlay } from "../kit/inlay";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck } from "../kit/struck";
import type { SceneryProps } from "../types";
import { Candles } from "./Candles";
import { Contracts } from "./Contracts";
import { DAIS } from "./layout";
import { burningAt, PEN_AT, RAISED_AFTER, WRITING_SECONDS } from "./signing";
import { Skulls } from "./Skulls";
import { BLACK_MARBLE, BLOOD_CHANNELS } from "./textures";

/** Blood filling the channels as he writes: once round for each row of runes, then in to the star; it blazes with his arms. */
const BLOOD = /* glsl */ `
  float done = uStruck > 50.0 ? 0.0 : min(1.0, uStruck / ${WRITING_SECONDS.toFixed(3)});
  float row = reach > 0.838 ? 0.0 : reach > 0.715 ? 1.0 : reach > 0.61 ? 2.0 : 3.0;
  float round = fract(turn / 6.28318 + 0.25);
  float order = row < 3.0 ? (row + round) / 4.0 : 1.0 - 0.25 * reach / 0.61;
  float filled = smoothstep(0.0, 0.015, done * 1.02 - order);
  float fresh = exp(-max(0.0, done * 1.02 - order) * 14.0) * filled * step(done, 0.999);
  float raised = uStruck > 50.0 ? -1.0 : uStruck - ${RAISED_AFTER.toFixed(3)};
  float blaze = raised < 0.0 ? 0.0 : exp(-raised * 0.7) * smoothstep(0.0, 0.2, raised);
  float flow = 0.7 + 0.5 * noise(vec2(turn * 9.0 + reach * 20.0, uTime * 0.7));
  vec3 blood = mix(vec3(0.5, 0.01, 0.02), vec3(1.0, 0.16, 0.5), blaze * 0.6);
  return mix(vec3(0.035, 0.018, 0.024), blood * flow * (0.75 + 2.4 * blaze), filled) + vec3(1.0, 0.12, 0.06) * fresh;
`;

/** The Flesh Scribe's stage: contracts that write themselves behind him, and pay out in blood round his feet. */
export function Scriptorium({ intro, introSeconds }: SceneryProps) {
  return <Contracted key={intro} introSeconds={introSeconds} />;
}

function Contracted({ introSeconds }: Pick<SceneryProps, "introSeconds">) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, PEN_AT);
  const marble = useCanvasTexture(BLACK_MARBLE);
  const mask = useCanvasTexture(BLOOD_CHANNELS);
  const blaze = useRef<PointLight>(null);
  useFrame(() => {
    if (blaze.current) blaze.current.intensity = 1.6 + 5 * burningAt(struck());
  });
  return (
    <>
      <MirrorDais dais={DAIS} marble={marble} inlay={useInlay(mask, BLOOD, struck)} shine={30} trim="#5e1a24" />
      <Contracts struck={struck} />
      <Candles count={sparse ? 12 : 24} struck={struck} />
      <Skulls struck={struck} />
      <pointLight ref={blaze} position={[0, 1.3, -0.7]} color="#ff3a5c" intensity={1.6} distance={3.2} decay={2} />
    </>
  );
}
