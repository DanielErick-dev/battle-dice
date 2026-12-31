"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, ShaderMaterial } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";

/** How far one bulb's glow spreads (stage units). */
const GLOW = 0.15;

/** Marquee bulbs at `places`, runs of them lit and chasing along; they race and all blaze at the beat. */
export function Bulbs({ places, struck }: { places: readonly (readonly [number, number, number])[]; struck: Struck }) {
  const parts = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(places.flat(), 3));
    geometry.setAttribute(
      "along",
      new Float32BufferAttribute(
        places.map((_, index) => index),
        1,
      ),
    );
    return { geometry, material: bulbMaterial() };
  }, [places]);
  useDisposables(parts);
  const tall = useThree(({ gl, size }) => size.height * gl.getPixelRatio());

  useFrame(({ clock }) => {
    const since = struck();
    uniform(parts.material, "uTime").value = clock.elapsedTime;
    uniform(parts.material, "uTall").value = tall;
    uniform(parts.material, "uBlaze").value = since === null ? 0 : Math.exp(-since * 0.9);
  });
  return <points geometry={parts.geometry} material={parts.material} renderOrder={4} />;
}

function bulbMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uTall: { value: 1000 }, uBlaze: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float along;
      uniform float uTime, uTall, uBlaze;
      varying float vLit;
      void main() {
        float chase = 0.5 + 0.5 * cos(along * 1.5708 - uTime * 5.0);
        vLit = max(0.16 + 0.84 * chase * chase, uBlaze * (0.7 + 0.3 * sin(uTime * 30.0 + along)));
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * at;
        gl_PointSize = ${GLOW.toFixed(3)} * projectionMatrix[1][1] * uTall * 0.5 / -at.z;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLit;
      void main() {
        float from = length(gl_PointCoord - 0.5) * 2.0;
        float glass = smoothstep(0.2, 0.13, from);
        float halo = pow(max(0.0, 1.0 - from), 3.0);
        vec3 color = mix(vec3(0.55, 0.16, 0.02), vec3(1.0, 0.86, 0.55), vLit) * glass + vec3(1.0, 0.5, 0.12) * halo * vLit * 0.7;
        // Its light is its alpha too: the canvas is see-through, and dark corners would show on the page.
        float light = clamp(max(color.r, max(color.g, color.b)), 0.0001, 1.0);
        gl_FragColor = vec4(color / light, light);
      }`,
  });
}
