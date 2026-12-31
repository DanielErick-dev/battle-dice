"use client";

import { useFrame } from "@react-three/fiber";
import type { Group, PointLight } from "three";
import { useSoftDisc } from "../kit/matchAssets";
import { HOT_GLOW } from "../kit/materials";
import { flicker, wave } from "../kit/motion";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { awakeAt } from "./haunting";
import { WISPS } from "./layout";

const FLICKER = { slow: [0.18, 2.6], fast: [0.1, 15] } as const;

/** Will-o'-the-wisps that light the ruins: they wander a little, and swell as the gate opens. */
export function Wisps({ struck }: { struck: Struck }) {
  const disc = useSoftDisc();
  const [wisps, bind] = useRefList<Group>();
  const [lights, bindLight] = useRefList<PointLight>();
  useFrame(({ clock }) => {
    const awake = 0.45 + 0.55 * awakeAt(struck());
    WISPS.forEach(({ x, y, z }, index) => {
      const t = clock.elapsedTime + index * 3.1;
      const bright = awake * flicker(t, FLICKER);
      wisps.current[index]?.position.set(x + wave(t, 0.07, 0.7), y + wave(t, 0.06, 1.1), z + wave(t, 0.05, 0.9));
      wisps.current[index]?.scale.setScalar(bright);
      const light = lights.current[index];
      if (light) light.intensity = bright * 1.5;
    });
  });
  return WISPS.map((_, index) => (
    <group key={index} ref={bind(index)}>
      <sprite scale={0.34}>
        <spriteMaterial map={disc} color="#3f9dff" opacity={0.55} {...HOT_GLOW} />
      </sprite>
      <sprite scale={0.1}>
        <spriteMaterial map={disc} color="#dff4ff" {...HOT_GLOW} />
      </sprite>
      <pointLight ref={bindLight(index)} color="#6fb8ff" distance={1.7} decay={2} />
    </group>
  ));
}
