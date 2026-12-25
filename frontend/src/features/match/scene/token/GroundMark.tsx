"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type Ref } from "react";
import { Color, type Mesh, type ShaderMaterial } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { softRing } from "./ringGeometry";

const BAND = softRing();

const VERTEX = /* glsl */ `
  attribute vec4 color;
  varying vec2 vAt;
  varying float vEdge;
  void main() {
    vAt = position.xy;
    vEdge = color.a;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** A pool of light round the feet and a wisp that frays and drifts through it; a second, wider wisp for the team. */
const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uTeam;
  uniform float uHasTeam;
  uniform float uActive;
  uniform float uTime;
  varying vec2 vAt;
  varying float vEdge;

  // Whole turns only, or the wisp would show a seam where the circle closes.
  float drift(float angle, float seed) {
    return 0.5 + 0.22 * sin(angle * 2.0 + uTime * 0.31 + seed) + 0.17 * sin(angle * 5.0 - uTime * 0.47 + seed * 2.3)
      + 0.11 * sin(angle * 11.0 + uTime * 0.83 + seed * 4.1);
  }

  float wisp(float radius, float angle, float at, float seed) {
    float waver = (drift(angle, seed) - 0.5) * 0.07;
    float off = abs(radius - at - waver);
    float thread = exp(-off * off * 2600.0);
    float haze = exp(-off * off * 130.0);
    return (thread * 0.85 + haze * 0.3) * smoothstep(0.16, 0.78, drift(angle * 1.0 + 1.7, seed + 3.0));
  }

  void main() {
    float radius = length(vAt);
    float angle = atan(vAt.y, vAt.x);
    float breath = 1.0 + uActive * 0.18 * sin(uTime * 2.2);
    float pool = (1.0 - smoothstep(0.2, 0.85, radius)) * (0.16 + 0.26 * uActive);
    float own = pool + wisp(radius, angle, 0.6, 0.0) * (0.45 + 0.55 * uActive);
    float team = uHasTeam * wisp(radius, angle + uTime * 0.05, 0.84, 5.0) * (0.55 + 0.35 * uActive);
    float alpha = clamp((own + team) * breath, 0.0, 1.0) * vEdge;
    vec3 tint = (uColor * own + uTeam * team) / max(own + team, 0.001);
    gl_FragColor = vec4(tint, alpha);
    #include <colorspace_fragment>
  }
`;

interface GroundMarkProps {
  ref: Ref<Mesh>;
  color: string;
  teamColor?: string;
  /** Whoever plays now: brighter, breathing. */
  active: boolean;
}

/** The light a player casts on the ground at their feet, in their colour (and their team's). */
export function GroundMark({ ref, color, teamColor, active }: GroundMarkProps) {
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uColor: { value: new Color(color) },
      uTeam: { value: new Color(teamColor ?? color) },
      uHasTeam: { value: teamColor ? 1 : 0 },
      uActive: { value: 0 },
      uTime: { value: 0 },
    }),
    [color, teamColor],
  );
  useFrame(({ clock }, delta) => {
    if (!material.current) return;
    const lit = uniform(material.current, "uActive");
    lit.value += ((active ? 1 : 0) - lit.value) * Math.min(1, delta * 4);
    uniform(material.current, "uTime").value = clock.elapsedTime;
  });
  return (
    <mesh ref={ref} geometry={BAND} rotation-x={-Math.PI / 2} position-y={0.02}>
      <shaderMaterial
        ref={material}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
        polygonOffset
        polygonOffsetFactor={-2}
      />
    </mesh>
  );
}
