"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CircleGeometry, Color, MeshStandardMaterial, ShaderMaterial, TorusGeometry, type Group } from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Finishes } from "./finishes";
import { POWER_OFF_SECONDS, powerAt, RING } from "./layout";
import { ringShapes } from "./shapes";

/** The reactor ring behind her: dead metal until the power's on, then it spins up and holds a sheet of plasma. */
export function ReactorRing({ introSeconds, finishes }: { introSeconds: () => number | null; finishes: Finishes }) {
  const shapes = useMemo(
    () => ({
      ...ringShapes(),
      sheet: new CircleGeometry(RING.radius - 0.04, 72),
      lamp: new TorusGeometry(RING.radius + 0.004, 0.008, 8, 120),
    }),
    [],
  );
  useDisposables(shapes);
  const parts = useMemo(() => {
    const lamp = new MeshStandardMaterial({ color: "#04141a", emissive: new Color("#5fd8ff"), toneMapped: false });
    return { lamp, plasma: plasmaMaterial(), shine: (level: number) => void (lamp.emissiveIntensity = level) };
  }, []);
  useDisposables(parts.lamp);
  useDisposables(parts.plasma);
  const spin = useRef<Group>(null);
  const turned = useRef(0);
  useFrame(({ clock }, delta) => {
    const seconds = introSeconds() ?? 0;
    const power = powerAt(seconds);
    const surge = seconds < POWER_OFF_SECONDS ? 0 : Math.exp(-(seconds - POWER_OFF_SECONDS) * 0.55);
    turned.current += delta * power * (0.35 + 2.6 * surge);
    if (spin.current) spin.current.rotation.z = turned.current;
    parts.shine(0.1 + power * (1.4 + 1.6 * surge));
    uniform(parts.plasma, "uTime").value = clock.elapsedTime;
    uniform(parts.plasma, "uPower").value = power * (0.62 + 0.8 * surge);
  });
  return (
    <group position={[0, RING.y, RING.z]}>
      <mesh geometry={shapes.shell} material={finishes.hull} castShadow receiveShadow />
      <mesh geometry={shapes.coils} material={finishes.copper} position-z={0.03} />
      <mesh geometry={shapes.feet} material={finishes.dark} castShadow />
      <group ref={spin}>
        <mesh geometry={shapes.spin} material={finishes.dark} />
      </group>
      {[-0.074, 0.074].map((z) => (
        <mesh key={z} geometry={shapes.lamp} material={parts.lamp} position-z={z} />
      ))}
      <mesh geometry={shapes.sheet} material={parts.plasma} position-z={-0.02} renderOrder={1} />
    </group>
  );
}

function plasmaMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uPower;
      varying vec2 vAt;
      ${GLSL_NOISE}
      /** Threads of lightning, thin where the noise crosses its middle. */
      float thread(vec2 p, float thin) { return pow(1.0 - abs(noise(p) * 2.0 - 1.0), thin); }
      void main() {
        float reach = length(vAt);
        // Drawn round and in, faster towards the middle.
        float swirl = 1.7 * (1.0 - reach) + uTime * 0.12;
        vec2 p = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * vAt;
        vec2 warp = vec2(noise(p * 3.0 + uTime * 0.3), noise(p * 3.0 + 7.0 - uTime * 0.26)) - 0.5;
        float web = thread(p * 3.4 + warp * 1.5 + uTime * 0.18, 13.0) + 0.7 * thread(p * 6.5 - warp * 2.2 - uTime * 0.24, 16.0);
        float haze = noise(p * 2.2 + warp) * 0.6 + 0.4 * noise(p * 5.0 - warp);
        float rim = smoothstep(0.55, 1.0, reach);
        float light = web * (0.35 + 0.65 * rim) + 0.22 * haze + 0.75 * rim * rim * (0.6 + 0.7 * haze);
        vec3 color = mix(vec3(0.01, 0.12, 0.3), vec3(0.16, 0.72, 1.0), clamp(light, 0.0, 1.0));
        color = mix(color, vec3(0.85, 0.98, 1.0), smoothstep(0.75, 1.5, light));
        gl_FragColor = vec4(color, clamp((0.24 + 0.85 * light) * uPower, 0.0, 0.94));
        #include <colorspace_fragment>
      }`,
  });
}
