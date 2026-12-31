"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, DoubleSide, ShaderMaterial, Vector3, type Group } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useTriggerAge } from "@/features/shared/three/useAge";
import { useDisposable } from "../shared/disposal";
import { dialAt, handAt, strikeAt, type DialMode } from "./timeDial";

/** Against a figure 1.7 tall: the dial on the ground, and the one standing behind them. */
const GROUND = 3.1;
const UPRIGHT = { size: 2.5, y: 1.05, z: -0.5 };

/**
 * A golden clock on the ground and another at their back, its hands doing to time what `mode` says. Pooled; replayed per trigger.
 * No light of its own: one that comes and goes makes every material in the scene compile again.
 */
export function TimeDial({ mode, trigger, delay = 0 }: { mode: DialMode; trigger: unknown; delay?: number }) {
  const root = useRef<Group>(null);
  const upright = useRef<Group>(null);
  const face = useDisposable(useMemo(() => dialMaterial(), []));
  const age = useTriggerAge(trigger, delay);
  const spot = useMemo(() => new Vector3(), []);
  useFrame(({ clock, camera }) => {
    if (!root.current || !upright.current) return;
    const t = age(clock.elapsedTime);
    const { size, bright } = dialAt(t);
    root.current.visible = size > 0;
    if (!root.current.visible) return;
    root.current.scale.setScalar(size);
    const strike = strikeAt(mode, t);
    uniform(face, "uHand").value = handAt(mode, t);
    uniform(face, "uBright").value = bright;
    uniform(face, "uStrike").value = strike;
    // Behind them as the camera sees it, whichever way it has swung.
    root.current.getWorldPosition(spot);
    const facing = Math.atan2(camera.position.x - spot.x, camera.position.z - spot.z) - turnOf(root.current);
    upright.current.position.set(Math.sin(facing) * UPRIGHT.z, UPRIGHT.y, Math.cos(facing) * UPRIGHT.z);
    upright.current.rotation.y = facing;
  });
  return (
    <group ref={root} visible={false}>
      <mesh material={face} rotation-x={-Math.PI / 2} position-y={0.06} renderOrder={3}>
        <planeGeometry args={[GROUND, GROUND]} />
      </mesh>
      <group ref={upright}>
        <mesh material={face} renderOrder={3}>
          <planeGeometry args={[UPRIGHT.size, UPRIGHT.size]} />
        </mesh>
      </group>
    </group>
  );
}

/** The way a group is turned about the vertical in the world. */
function turnOf(group: Group): number {
  const { elements } = group.matrixWorld;
  return Math.atan2(elements[8]!, elements[10]!);
}

function dialMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    toneMapped: false,
    uniforms: { uHand: { value: 0 }, uBright: { value: 0 }, uStrike: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uHand, uBright, uStrike;
      varying vec2 vAt;
      const float TAU = 6.2831853;
      float line(float off, float wide) { float soft = fwidth(off) + 0.002; return 1.0 - smoothstep(wide, wide + soft, abs(off)); }
      // A tapered hand from the middle, \`angle\` clockwise from twelve.
      float hand(float angle, float length_, float wide) {
        vec2 way = vec2(sin(angle), cos(angle));
        float along = dot(vAt, way), off = dot(vAt, vec2(way.y, -way.x));
        float body = wide * (1.0 - 0.75 * clamp(along / length_, 0.0, 1.0));
        return line(off, body) * step(-0.09, along) * (1.0 - smoothstep(length_ - 0.01, length_, along));
      }
      void main() {
        float reach = length(vAt);
        if (reach > 1.0) discard;
        float turn = atan(vAt.x, vAt.y);
        // The toothed rim turns with the hands, geared down.
        float teeth = smoothstep(-0.25, 0.25, sin((turn - uHand / 12.0) * 36.0));
        float gear = line(reach - 0.91, 0.022) + step(0.93, reach) * (1.0 - smoothstep(0.955, 0.975, reach)) * teeth;
        float hours = abs(fract(turn / TAU * 12.0 + 0.5) - 0.5) / 12.0 * TAU * reach;
        float minutes = abs(fract(turn / TAU * 60.0 + 0.5) - 0.5) / 60.0 * TAU * reach;
        float ticks = line(hours, 0.014) * step(0.66, reach) * step(reach, 0.82)
          + line(minutes, 0.004) * step(0.77, reach) * step(reach, 0.82);
        float rings = line(reach - 0.84, 0.006) + line(reach - 0.6, 0.004) + line(reach - 0.24, 0.004) + line(reach - 0.05, 0.025);
        float hands = hand(uHand, 0.76, 0.022) + hand(uHand / 12.0, 0.5, 0.034);
        float face = clamp(gear + ticks + rings, 0.0, 1.0) * 0.75 + clamp(hands, 0.0, 1.0) * 1.5;
        // The sweep it leaves behind it, and the whole face flashing as it strikes.
        float behind = fract((uHand - turn) / TAU);
        float sweep = pow(1.0 - behind, 5.0) * step(reach, 0.82) * 0.25;
        float glow = face + sweep + uStrike * (0.35 + exp(-pow((reach - 0.84) * 9.0, 2.0)) * 0.8);
        gl_FragColor = vec4(mix(vec3(1.0, 0.46, 0.08), vec3(1.0, 0.72, 0.28), clamp(face, 0.0, 1.0)) * glow * 1.15, uBright);
      }`,
  });
}
