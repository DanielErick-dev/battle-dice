"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { CylinderGeometry, DoubleSide, ShaderMaterial } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { wallAt } from "./blaze";
import { DAIS } from "./layout";

/** How tall the wall is at its fullest, behind him; in front it stays low, so he's seen. */
const TALL = 1.15;
/** Two sheets of flame, one within the other: how far out, and how the inner one's tongues differ. */
const SHEETS = [
  { radius: DAIS.radius + 0.14, seed: 0 },
  { radius: DAIS.radius + 0.05, seed: 7.3 },
];

/** A ring of fire round the courtyard, roaring up at the snap and then burning on. */
export function FireWall({ struck }: { struck: Struck }) {
  const parts = useMemo(
    () =>
      SHEETS.map(({ radius, seed }) => ({
        sheet: new CylinderGeometry(radius * 0.97, radius, TALL, 96, 24, true).translate(0, TALL / 2, 0),
        fire: fireMaterial(seed),
      })),
    [],
  );
  useDisposables(parts);
  useFrame(({ clock }) => {
    const tall = wallAt(struck());
    parts.forEach(({ fire }) => {
      uniform(fire, "uTime").value = clock.elapsedTime;
      uniform(fire, "uTall").value = tall;
    });
  });
  return parts.map(({ sheet, fire }, index) => (
    <mesh key={index} geometry={sheet} material={fire} position-y={-DAIS.step} renderOrder={3 + index} />
  ));
}

function fireMaterial(seed: number): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uTall: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      varying float vBehind;
      varying vec3 vPlace;
      void main() {
        vAt = uv;
        vPlace = position;
        vBehind = 0.5 - 0.5 * normalize(position.xz).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uTall;
      varying vec2 vAt;
      varying float vBehind;
      varying vec3 vPlace;
      ${GLSL_NOISE}
      // Taken in the round, not along the sheet, so it has no seam to hide.
      float round3(vec3 p) {
        float layer = floor(p.y), between = p.y - layer;
        between = between * between * (3.0 - 2.0 * between);
        return mix(noise(p.xz + layer * 37.0), noise(p.xz + (layer + 1.0) * 37.0), between);
      }
      float tongues(vec3 at) {
        vec3 p = vec3(at.x * 4.6 + ${seed.toFixed(1)}, at.y * 2.9 - uTime * 2.1, at.z * 4.6);
        p.xz += (round3(p * 0.7 + 11.0) - 0.5) * 1.3 * at.y;
        return round3(p) * 0.55 + round3(vec3(p.x * 2.1, p.y * 1.9 - uTime * 1.3, p.z * 2.1)) * 0.3 +
          round3(vec3(p.x * 4.3, p.y * 3.1 - uTime * 2.0, p.z * 4.3)) * 0.15;
      }
      void main() {
        // How tall it may stand here: high at his back, knee-high in front, and never even.
        float reach = uTall * mix(0.2, 1.0, vBehind * vBehind) * (0.6 + 0.8 * round3(vec3(vPlace.x * 1.8, uTime * 0.5, vPlace.z * 1.8 + ${seed.toFixed(1)})));
        if (reach < 0.01) discard;
        float up = vAt.y / reach;
        float body = tongues(vPlace);
        float heat = body * 1.75 - up * 0.95;
        float alpha = smoothstep(0.12, 0.42, heat) * smoothstep(0.0, 0.03, vAt.y);
        if (alpha < 0.01) discard;
        vec3 color = mix(vec3(0.42, 0.015, 0.0), vec3(0.95, 0.2, 0.01), smoothstep(0.15, 0.55, heat));
        color = mix(color, vec3(1.0, 0.56, 0.1), smoothstep(0.6, 1.05, heat));
        color = mix(color, vec3(1.0, 0.86, 0.45), smoothstep(1.1, 1.55, heat));
        gl_FragColor = vec4(color, alpha * 0.92);
      }`,
  });
}
