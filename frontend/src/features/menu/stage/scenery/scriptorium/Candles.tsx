"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, CylinderGeometry, MeshStandardMaterial, ShaderMaterial } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GLOW } from "../kit/materials";
import type { Struck } from "../kit/struck";
import { joined, turned } from "../kit/turned";
import { candles, type Candle } from "./layout";
import { burningAt } from "./signing";

/** Candles of red wax round the rim, their flames leaping as his contracts take fire. */
export function Candles({ count, struck }: { count: number; struck: Struck }) {
  const lit = useMemo(() => {
    const row = candles(count);
    return {
      wax: joined(row.map(waxOf)),
      flames: flamesOf(row),
      red: new MeshStandardMaterial({ color: "#7c1420", emissive: "#3a0508", roughness: 0.45 }),
      fire: new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uLeap: { value: 0 } },
        vertexShader: /* glsl */ `
          uniform float uTime, uLeap;
          attribute float phase;
          varying float vPhase;
          void main() {
            vPhase = phase;
            vec4 seen = modelViewMatrix * vec4(position + vec3(0.0, 0.035 + 0.06 * uLeap, 0.0), 1.0);
            gl_Position = projectionMatrix * seen;
            gl_PointSize = (120.0 + 130.0 * uLeap) * (0.92 + 0.08 * sin(uTime * 9.0 + phase * 7.0)) * 2.4 / -seen.z;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          varying float vPhase;
          ${GLSL_STEADY_NOISE}
          void main() {
            // y runs from the wick (0) to the flame's tip (1), in the middle third of the point.
            vec2 at = vec2((gl_PointCoord.x - 0.5) * 2.0, (0.78 - gl_PointCoord.y) / 0.6);
            at.x += (steadyNoise(vec2(at.y * 2.5 - uTime * 3.0, vPhase * 9.0)) - 0.5) * 0.3 * max(0.0, at.y);
            float wide = 0.17 * sqrt(max(0.0, at.y + 0.08)) * (1.0 - smoothstep(0.1, 1.0, at.y)) * 2.0;
            float inside = smoothstep(wide, wide * 0.35, abs(at.x)) * step(-0.08, at.y) * step(at.y, 1.0);
            float halo = smoothstep(1.0, 0.0, length(vec2(at.x, (at.y - 0.3) * 1.1))) ;
            vec3 colour = mix(vec3(1.0, 0.2, 0.03), vec3(1.0, 0.78, 0.36), inside * (1.0 - at.y * 0.6)) * inside * 1.6;
            colour += vec3(0.9, 0.16, 0.05) * halo * halo * 0.22;
            float bright = max(colour.r, max(colour.g, colour.b));
            gl_FragColor = vec4(colour / max(bright, 0.001), min(1.0, bright));
            #include <colorspace_fragment>
          }
        `,
        ...GLOW,
      }),
    };
  }, [count]);
  useDisposables(lit);
  useFrame(({ clock }) => {
    uniform(lit.fire, "uTime").value = clock.elapsedTime;
    uniform(lit.fire, "uLeap").value = burningAt(struck());
  });
  return (
    <>
      <mesh geometry={lit.wax} material={lit.red} castShadow />
      <points geometry={lit.flames} material={lit.fire} frustumCulled={false} renderOrder={3} />
    </>
  );
}

/** A candle with a melted lip, standing in the pool of its own wax. */
function waxOf({ x, z, tall, thick }: Candle): BufferGeometry {
  return joined([
    turned(
      [
        [thick * 1.9, 0],
        [thick * 1.6, 0.008],
        [thick * 1.05, 0.02],
        [thick, tall * 0.5],
        [thick * 1.04, tall - 0.008],
        [thick * 0.9, tall],
        [0.001, tall - 0.012],
      ],
      18,
    ),
    new CylinderGeometry(0.002, 0.002, 0.03, 5).translate(0, tall, 0),
  ]).translate(x, 0, z);
}

function flamesOf(row: readonly Candle[]): BufferGeometry {
  const flames = new BufferGeometry();
  flames.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(row.flatMap(({ x, z, tall }) => [x, tall, z])), 3),
  );
  flames.setAttribute("phase", new BufferAttribute(new Float32Array(row.map((_, index) => index * 0.37)), 1));
  return flames;
}
