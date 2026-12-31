"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { AdditiveBlending, DoubleSide, PlaneGeometry, ShaderMaterial, type Mesh } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { useDisposable } from "../shared/disposal";
import { bladeAt, burnAt, CUTS, SLASH_SECONDS, waveAt, type Cut } from "./slash";

/** How far the blade reaches and how high it's held: in her own hands, or in the Susanoo's. */
const HERS = { radius: 2.3, height: 1.15 };
const SPIRITS = { radius: 3.5, height: 1.9 };

/** The Susanoo's sword at work, in her figure's frame: two crossing cuts of ghost fire, then a crescent flying ahead. */
export function SusanooSlash({ giant }: { giant: boolean }) {
  const card = useDisposable(useMemo(() => new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), []));
  // The spirit's reach as she strikes: called up later, it doesn't stretch a cut under way.
  const [{ radius, height }] = useState(giant ? SPIRITS : HERS);
  return (
    <group position-y={height} scale={radius}>
      {CUTS.map((cut) => (
        <CutArc key={cut.from} card={card} cut={cut} />
      ))}
      <Crescent card={card} radius={radius} />
    </group>
  );
}

function CutArc({ card, cut }: { card: PlaneGeometry; cut: Cut }) {
  const mesh = useRef<Mesh>(null);
  const material = useDisposable(useMemo(() => slashMaterial(), []));
  const age = useAge();
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = age(clock.elapsedTime) - cut.from;
    const burn = burnAt(t);
    mesh.current.visible = burn > 0;
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uBlade").value = bladeAt(t);
    uniform(material, "uBurn").value = burn;
  });
  return (
    <group rotation-z={cut.lean}>
      <mesh ref={mesh} geometry={card} material={material} scale-x={cut.way} renderOrder={5} visible={false} />
    </group>
  );
}

function Crescent({ card, radius }: { card: PlaneGeometry; radius: number }) {
  const mesh = useRef<Mesh>(null);
  const material = useDisposable(useMemo(() => slashMaterial(), []));
  const age = useAge();
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = age(clock.elapsedTime);
    const { ahead, left } = waveAt(t);
    mesh.current.visible = left > 0 && t < SLASH_SECONDS;
    mesh.current.position.z = ahead / radius;
    uniform(material, "uTime").value = clock.elapsedTime;
    // Whole from the start, its middle straight ahead.
    uniform(material, "uBlade").value = 1.25;
    uniform(material, "uEven").value = 1;
    uniform(material, "uBurn").value = left;
  });
  return <mesh ref={mesh} geometry={card} material={material} rotation-z={0.12} renderOrder={5} visible={false} />;
}

function slashMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uBlade: { value: -3 }, uBurn: { value: 0 }, uEven: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uBlade, uBurn, uEven;
      varying vec2 vAt;
      ${GLSL_STEADY_NOISE}
      void main() {
        float reach = length(vAt);
        float behind = uBlade - atan(vAt.x, vAt.y);
        if (behind < 0.0 || (uEven > 0.5 && behind > 2.5)) discard;
        // Thick just behind the blade and thinning away; the crescent is thickest in its middle.
        float thick = mix(smoothstep(0.0, 0.12, behind) * exp(-behind * 0.75), pow(max(0.0, sin(behind / 2.5 * 3.14159)), 0.8), uEven) * 0.42;
        float inner = 0.94 - thick;
        float across = clamp((reach - inner) / max(0.94 - inner, 0.001), 0.0, 1.0);
        if (reach < inner && uEven > 0.5) discard;
        float lick = steadyNoise(vec2(behind * 5.0 + uTime * 3.0, reach * 13.0 - uTime * 5.0)) * 0.65 + steadyNoise(vec2(behind * 14.0, reach * 30.0 - uTime * 9.0)) * 0.35;
        // Eaten away from the inside out as it dies.
        float body = smoothstep(0.0, 0.3, across - (1.0 - uBurn) * 0.9 - (lick - 0.5) * 0.9 * (1.0 - across)) * smoothstep(1.03, 0.98, reach / 0.94);
        float edge = smoothstep(0.75, 0.97, across) * body;
        float blade = exp(-behind * 16.0) * smoothstep(0.12, 0.3, reach) * smoothstep(1.0, 0.94, reach) * (1.0 - uEven);
        vec3 color = mix(vec3(0.5, 0.0, 0.004), vec3(0.95, 0.045, 0.02), across) + vec3(0.9, 0.42, 0.26) * edge * edge;
        float alpha = (body * (0.35 + 0.65 * across) + blade) * uBurn;
        gl_FragColor = vec4(color + vec3(1.0, 0.75, 0.6) * blade, alpha);
      }`,
  });
}
