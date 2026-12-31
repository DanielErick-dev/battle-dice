"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ShaderMaterial, type Mesh } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { openedAt, surgeAt } from "./collapse";

/** Where it hangs behind him, and how wide the whole swirl is. */
const HOLE = { y: 1.5, z: -1.7, size: 3.6 };

/** A black hole torn open behind him: matter winding into it, light bent round its edge, nothing in its middle. */
export function BlackHole({ struck }: { struck: Struck }) {
  const swirl = useMemo(() => swirlMaterial(), []);
  useDisposables(swirl);
  const sheet = useRef<Mesh>(null);
  useFrame(({ clock, camera }) => {
    const since = struck();
    uniform(swirl, "uTime").value = clock.elapsedTime;
    uniform(swirl, "uSurge").value = surgeAt(since);
    sheet.current?.quaternion.copy(camera.quaternion);
    sheet.current?.scale.setScalar(Math.max(0.001, openedAt(since)) * HOLE.size);
  });
  return (
    <mesh ref={sheet} position={[0, HOLE.y, HOLE.z]} material={swirl} renderOrder={-3}>
      <planeGeometry />
    </mesh>
  );
}

function swirlMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uSurge: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = position.xy * 2.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uSurge;
      varying vec2 vAt;
      ${GLSL_STEADY_NOISE}
      // Arms of matter, wound tighter the nearer they fall; cut on a circle so they meet without a seam.
      float arms(vec2 at, float reach, float scale) {
        float wound = 1.5 / (reach + 0.12) + uTime * 0.35;
        vec2 way = mat2(cos(wound), -sin(wound), sin(wound), cos(wound)) * (at / max(reach, 0.001));
        return steadyNoise(way * scale + reach * scale * 1.6 + uTime * 0.15);
      }
      void main() {
        // The disc is seen aslant, so it's flatter than it's wide.
        float tilt = 0.32;
        vec2 turned = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * vAt;
        vec2 disc = vec2(turned.x, turned.y * 1.35);
        float reach = length(disc);
        float matter = arms(disc, reach, 2.2) * 0.65 + arms(disc, reach, 5.5) * 0.35;
        float body = smoothstep(0.3, 0.42, reach) * smoothstep(1.0, 0.45, reach);
        float bright = body * smoothstep(0.3, 0.85, matter) * (1.0 + 0.6 * uSurge);
        // One side comes towards us, and burns brighter for it.
        bright *= 0.75 + 0.5 * turned.x / max(reach, 0.001);
        float middle = length(vAt);
        float ring = exp(-pow((middle - 0.31) * 34.0, 2.0)) * (1.1 + 1.4 * uSurge);
        float halo = exp(-max(0.0, middle - 0.31) * 6.0) * step(0.31, middle) * 0.45;
        vec3 heat = mix(vec3(0.25, 0.05, 0.75), vec3(0.95, 0.55, 1.0), smoothstep(0.9, 0.35, reach));
        vec3 colour = heat * bright * 1.5 + vec3(0.92, 0.78, 1.0) * ring + vec3(0.4, 0.12, 0.95) * halo;
        float black = 1.0 - smoothstep(0.29, 0.31, middle);
        float light = max(colour.r, max(colour.g, colour.b));
        float seen = max(black, min(1.0, light));
        gl_FragColor = vec4(mix(colour / max(light, 1.0), vec3(0.004, 0.0, 0.012), black), seen);
        #include <colorspace_fragment>
      }`,
  });
}
