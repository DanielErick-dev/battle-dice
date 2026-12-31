"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ConeGeometry, DoubleSide, MeshStandardMaterial, ShaderMaterial, type Group } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { flownAt } from "./arms";
import type { Finishes } from "./finishes";
import { POWER_OFF_SECONDS, powerAt } from "./layout";
import { droneShapes } from "./shapes";

/** Where each drone sleeps on the deck, and the middle of where it flies. */
const DRONES = [
  { from: [0.72, 0.46], to: [0.98, 1.5, 0.12], size: 1.05 },
  { from: [-0.74, 0.5], to: [-0.98, 1.72, 0.02], size: 0.9 },
  { from: [1.02, 0.2], to: [0.5, 2.02, -0.2], size: 0.75 },
] as const;
const SCAN_LONG = 0.62;

/** Three drones asleep on the deck: they lift off as the power comes on, and keep running their beams over her. */
export function Drones({ introSeconds, finishes }: { introSeconds: () => number | null; finishes: Finishes }) {
  const shapes = useMemo(
    () => ({
      ...droneShapes(),
      beam: new ConeGeometry(0.2, SCAN_LONG, 28, 1, true).rotateX(-Math.PI / 2).translate(0, 0, SCAN_LONG / 2 + 0.09),
    }),
    [],
  );
  useDisposables(shapes);
  const parts = useMemo(() => {
    const eye = new MeshStandardMaterial({ color: "#04141a", emissive: "#6fe0ff", toneMapped: false });
    return { eye, beam: beamMaterial(), see: (level: number) => void (eye.emissiveIntensity = level) };
  }, []);
  useDisposables(parts.eye);
  useDisposables(parts.beam);
  const drones = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const seconds = introSeconds() ?? 0;
    const power = powerAt(seconds);
    parts.see(0.08 + power * 2.6);
    uniform(parts.beam, "uTime").value = t;
    uniform(parts.beam, "uPower").value = flownAt(seconds - POWER_OFF_SECONDS, 2);
    DRONES.forEach(({ from, to, size }, index) => {
      const drone = drones.current[index];
      if (!drone) return;
      const up = flownAt(seconds - POWER_OFF_SECONDS, index);
      const phase = index * 2.1;
      const [x, y, z] = [
        to[0] + 0.1 * Math.sin(t * 0.5 + phase),
        to[1] + 0.09 * Math.sin(t * 0.8 + phase * 2) + 0.012 * Math.sin(t * 6 + phase),
        to[2] + 0.12 * Math.cos(t * 0.43 + phase),
      ];
      const floor = 0.1 * size;
      drone.position.set(from[0] + (x - from[0]) * up, floor + (y - floor) * up, from[1] + (z - from[1]) * up);
      // Asleep, facing out; aloft, looking up and down her.
      const watching = 1.15 + 0.45 * Math.sin(t * 0.7 + phase);
      const level = Math.hypot(drone.position.x, drone.position.z);
      const away = Math.atan2(-drone.position.x, -drone.position.z);
      const asleep = Math.sign(from[0]) * 0.5;
      drone.rotation.set(
        up * Math.atan2(drone.position.y - watching, level) + (1 - up) * 0.3,
        asleep + (away - asleep) * up,
        (1 - up) * 0.25 + up * 0.12 * Math.sin(t * 0.9 + phase),
        "YXZ",
      );
    });
  });
  return DRONES.map(({ size }, index) => (
    <group key={index} ref={(group) => void (drones.current[index] = group)} scale={size}>
      <mesh geometry={shapes.shell} material={finishes.white} castShadow />
      <mesh geometry={shapes.dark} material={finishes.dark} />
      <mesh material={parts.eye} position={[0, 0.006, 0.096]} scale={[1, 1, 0.45]}>
        <sphereGeometry args={[0.032, 18, 12]} />
      </mesh>
      <mesh geometry={shapes.beam} material={parts.beam} renderOrder={4} />
    </group>
  ));
}

/** A fan of light with a brighter line sweeping along it. */
function beamMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uPower;
      varying vec2 vAt;
      void main() {
        float sweep = exp(-pow((vAt.y - fract(uTime * 0.55)) * 16.0, 2.0));
        float light = (0.1 * vAt.y + 0.3 * sweep * vAt.y) * uPower;
        gl_FragColor = vec4(vec3(0.4, 0.88, 1.0), light);
      }`,
  });
}
