"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, MeshStandardMaterial, ShaderMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { crackedTo, crackLightAt } from "./breaking";
import { FLOE, floeOutline, IMPACT } from "./layout";
import { BLOW_CRACKS, PACKED_SNOW } from "./textures";

const CORNERS = 22;

/** The floe he stands on, whole until his fist lands: then light runs through it along the cracks. */
export function IceFloe({ struck }: { struck: Struck }) {
  const snow = useCanvasTexture(PACKED_SNOW);
  const cracks = useCanvasTexture(BLOW_CRACKS);
  const floe = useMemo(
    () => ({
      top: floeTop(),
      sides: floeSides(),
      packed: new MeshStandardMaterial({ map: snow, bumpMap: snow, bumpScale: 6, roughness: 0.6, metalness: 0 }),
      ice: new MeshStandardMaterial({
        color: "#3a7fae",
        emissive: "#06263f",
        roughness: 0.25,
        metalness: 0.1,
        flatShading: true,
      }),
      light: new ShaderMaterial({
        uniforms: {
          uCracks: { value: cracks },
          uReach: { value: 0 },
          uLight: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv, vFrom;
          void main() {
            vUv = uv;
            vFrom = position.xz - vec2(${IMPACT.x.toFixed(2)}, ${IMPACT.z.toFixed(2)});
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uCracks;
          uniform float uReach, uLight;
          varying vec2 vUv, vFrom;
          void main() {
            float line = texture2D(uCracks, vUv).r;
            float from = length(vFrom);
            float there = smoothstep(0.0, 0.25, uReach - from);
            float front = exp(-pow((uReach - from) * 3.5, 2.0)) * step(0.001, uReach);
            vec3 colour = mix(vec3(0.02, 0.2, 0.45), vec3(0.2, 0.75, 1.0), line) * line * (uLight + front * 2.0);
            // A crack is a dark split first, whatever light comes up it.
            gl_FragColor = vec4(colour, line * there);
            #include <colorspace_fragment>
          }
        `,
        transparent: true,
        depthWrite: false,
      }),
    }),
    [snow, cracks],
  );
  useDisposables(floe);
  useFrame(({ clock }) => {
    const since = struck();
    uniform(floe.light, "uReach").value = crackedTo(since);
    uniform(floe.light, "uLight").value = crackLightAt(clock.elapsedTime, since);
  });
  return (
    <>
      <mesh geometry={floe.top} material={floe.packed} receiveShadow />
      <mesh geometry={floe.top} material={floe.light} position-y={0.004} />
      <mesh geometry={floe.sides} material={floe.ice} />
    </>
  );
}

function floeTop(): BufferGeometry {
  const outline = floeOutline(CORNERS);
  const corners = [[0, 0] as [number, number], ...outline];
  const top = new BufferGeometry();
  top.setAttribute("position", new BufferAttribute(new Float32Array(corners.flatMap(([x, z]) => [x, 0, z])), 3));
  top.setAttribute(
    "uv",
    // The canvas's own rows run from the back (its top) to the front.
    new BufferAttribute(
      new Float32Array(corners.flatMap(([x, z]) => [0.5 + x / (FLOE.reach * 2), 0.5 - z / (FLOE.reach * 2)])),
      2,
    ),
  );
  top.setIndex(outline.flatMap((_, index) => [0, 1 + ((index + 1) % CORNERS), 1 + index]));
  top.computeVertexNormals();
  return top;
}

/** Its broken edge and the ragged keel under it, narrowing to a point. */
function floeSides(): BufferGeometry {
  const random = seededRandom(31);
  const outline = floeOutline(CORNERS);
  const rows = [
    outline.map(([x, z]) => [x, 0, z]),
    ...[
      [0.97, 0.2],
      [0.72, 0.62],
      [0.3, 0.9],
    ].map(([share = 0, deep = 0]) =>
      outline.map(([x, z]) => {
        const ragged = share * (0.88 + random() * 0.2);
        return [x * ragged, -FLOE.depth * (deep + (random() - 0.5) * 0.24), z * ragged];
      }),
    ),
  ];
  const places: number[] = [];
  rows.slice(1).forEach((below, row) => {
    const above = rows[row] ?? [];
    for (let index = 0; index < CORNERS; index++) {
      const next = (index + 1) % CORNERS;
      const [a, b, c, d] = [above[index], above[next], below[index], below[next]];
      if (a && b && c && d) places.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
  });
  const sides = new BufferGeometry();
  sides.setAttribute("position", new BufferAttribute(new Float32Array(places), 3));
  sides.computeVertexNormals();
  return sides;
}
