"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, Object3D } from "three";
import { jitter } from "../shared/hash";
import { useDisposable } from "../shared/disposal";
import { useAge } from "@/features/shared/three/useAge";

/** What flies off a bending: drops that fall, embers that climb, motes the wind takes round, chips of stone. */
export type SprayKind = "drops" | "embers" | "motes" | "chips";

interface SprayLook {
  color: Color;
  size: number;
  gravity: number;
  /** Turns round the middle as it flies (radians a second). */
  swirl: number;
  lit: boolean;
  seconds: number;
}

const LOOKS: Readonly<Record<SprayKind, SprayLook>> = {
  drops: { color: new Color("#7cc4dd"), size: 0.034, gravity: 5.5, swirl: 0, lit: true, seconds: 0.95 },
  embers: {
    color: new Color("#ff8a2a").multiplyScalar(2.2),
    size: 0.02,
    gravity: -0.8,
    swirl: 0.6,
    lit: false,
    seconds: 1.3,
  },
  motes: { color: new Color("#c9f7e2"), size: 0.018, gravity: -0.5, swirl: 5, lit: false, seconds: 1.4 },
  chips: { color: new Color("#6b5a48"), size: 0.06, gravity: 7, swirl: 0, lit: true, seconds: 1.1 },
};

/** A spark's glow, dying towards its rim: a flat disc would show its corners up close. */
function softBall(color: Color): MeshBasicMaterial {
  const glow = new MeshBasicMaterial({ color, toneMapped: false, transparent: true, depthWrite: false });
  glow.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vFacing;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vFacing = abs(dot(normalize(normalMatrix * mat3(instanceMatrix) * position), normalize(mvPosition.xyz)));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vFacing;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= vFacing * vFacing;");
  };
  return glow;
}

const dummy = new Object3D();

/** One burst thrown out from `radius` round the middle: `reach` outwards and `lift` upwards (units a second). */
export function Spray({
  kind,
  count,
  reach = 2,
  lift = 2.6,
  radius = 0.2,
  seed = 0,
}: {
  kind: SprayKind;
  count: number;
  reach?: number;
  lift?: number;
  radius?: number;
  seed?: number;
}) {
  const look = LOOKS[kind];
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useDisposable(useMemo(() => new IcosahedronGeometry(1, kind === "chips" ? 0 : 1), [kind]));
  const material = useDisposable(
    useMemo(
      () =>
        look.lit
          ? new MeshStandardMaterial({
              color: look.color,
              roughness: kind === "drops" ? 0.08 : 0.9,
              flatShading: kind === "chips",
            })
          : softBall(look.color),
      [look, kind],
    ),
  );
  const age = useAge();
  useFrame(({ clock }) => {
    const drops = mesh.current;
    if (!drops) return;
    const t = age(clock.elapsedTime);
    drops.visible = t < look.seconds;
    if (!drops.visible) return;
    for (let i = 0; i < count; i++) {
      const roll = (salt: number) => jitter(seed * 97 + i, salt);
      const turn = roll(1) * Math.PI * 2 + look.swirl * t;
      const out = radius + reach * (0.35 + roll(2) * 0.65) * t * (1 - t * 0.25);
      const up = 0.1 + lift * (0.4 + roll(3) * 0.6) * t - (look.gravity * t * t) / 2;
      const left = Math.max(0, 1 - t / (look.seconds * (0.6 + roll(4) * 0.4)));
      dummy.position.set(Math.cos(turn) * out, Math.max(0.03, up), Math.sin(turn) * out);
      dummy.rotation.set(t * 9 * roll(5), t * 7, i);
      dummy.scale.setScalar(look.size * (0.5 + roll(6)) * Math.min(1, left * 2.5) || 1e-4);
      dummy.updateMatrix();
      drops.setMatrixAt(i, dummy.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />;
}
