"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, DoubleSide, MeshBasicMaterial, ShaderMaterial, Vector3, type Group } from "three";
import { GLSL_STEADY_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useTriggerAge } from "@/features/shared/three/useAge";
import { canvasTexture, createCanvas, useCanvasTexture } from "../shared/canvas";
import { useDisposables } from "../shared/disposal";
import { clamp01, easeOutCubic, ramp, smoothstep } from "../shared/easing";

/** Just inside the ability's notice (noticeMs), which ends the effect. */
const SECONDS = 1.25;
const CARDS = 5;
const RING_RADIUS = 0.85;
const CARD_HEIGHT = 0.44;
const CARD_WIDTH = 0.3;
const HOVER_HEIGHT = 1.25;
const STAGGER = 0.09;
const RISE_SECONDS = 0.6;
/** When the cards are drawn in to him, burning out. */
const GATHER_AT = 0.85;
/** A soul under each card: how wide and tall its fire burns. */
const SOUL = { width: 0.62, height: 1.55 };

/** Resurrection: cards claw up out of the ground on teal fire and are drawn into him. Pooled; replayed per trigger. */
export function RisenCards({ trigger, delay = 0 }: { trigger: unknown; delay?: number }) {
  const root = useRef<Group>(null);
  const cards = useRef<(Group | null)[]>([]);
  const flames = useRef<(Group | null)[]>([]);
  const face = useCanvasTexture(cardFace);
  const materials = useMemo(
    () => ({
      card: new MeshBasicMaterial({ map: face, transparent: true, depthWrite: false, side: DoubleSide }),
      soul: soulMaterial(),
    }),
    [face],
  );
  useDisposables(materials);
  const age = useTriggerAge(trigger, delay);

  const spot = useMemo(() => new Vector3(), []);

  useFrame(({ clock, camera }) => {
    const t = age(clock.elapsedTime);
    const playing = t >= 0 && t < SECONDS;
    if (root.current && root.current.visible !== playing) root.current.visible = playing;
    if (!playing) return;

    const gather = smoothstep(ramp(t, GATHER_AT, SECONDS - GATHER_AT));
    materials.card.setValues({ opacity: 1 - gather ** 2 });
    uniform(materials.soul, "uTime").value = clock.elapsedTime;
    uniform(materials.soul, "uBright").value = clamp01(t * 6) * (1 - gather);
    root.current?.getWorldPosition(spot);
    const facing = Math.atan2(camera.position.x - spot.x, camera.position.z - spot.z);
    for (let index = 0; index < CARDS; index++) {
      const rise = easeOutCubic(ramp(t, index * STAGGER, RISE_SECONDS));
      const angle = (index / CARDS) * Math.PI * 2 + t * 0.9;
      const radius = RING_RADIUS * (1 - gather * 0.85);
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      const card = cards.current[index];
      if (card) {
        card.visible = rise > 0;
        card.position.set(x, rise * HOVER_HEIGHT, z);
        // Face outwards, turning over once on the way up.
        card.rotation.set(0, angle + (1 - rise) * Math.PI * 2, Math.sin(t * 9 + index) * 0.06);
        card.scale.setScalar(Math.max(0.01, rise * (1 - gather * 0.6)));
      }
      const flame = flames.current[index];
      if (flame) {
        flame.position.set(x, 0, z);
        flame.rotation.y = facing;
        // Mirrored every other one, so no two burn alike.
        flame.scale.set(index % 2 ? 1 : -1, Math.max(0.01, rise), 1);
      }
    }
  });

  return (
    <group ref={root} visible={false}>
      {Array.from({ length: CARDS }, (_, index) => (
        <group key={index}>
          <group ref={(group) => void (cards.current[index] = group)}>
            <mesh material={materials.card}>
              <planeGeometry args={[CARD_WIDTH, CARD_HEIGHT]} />
            </mesh>
          </group>
          <group ref={(group) => void (flames.current[index] = group)}>
            <mesh material={materials.soul} position-y={SOUL.height / 2}>
              <planeGeometry args={[SOUL.width, SOUL.height]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/** Teal soul fire: a hooded wisp with two hollow eyes, its tail licking up off the ground. */
function soulMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uBright: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      varying float vSeed;
      void main() {
        vAt = uv;
        vSeed = modelMatrix[3].x * 3.1 + modelMatrix[3].z * 5.7;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uBright;
      varying vec2 vAt;
      varying float vSeed;
      ${GLSL_STEADY_NOISE}
      void main() {
        float up = vAt.y;
        float t = uTime * 1.6;
        // It sways more the nearer the ground: the head leads, the tail follows.
        float sway = (steadyNoise(vec2(up * 3.0 + t, 7.0)) - 0.5) * 0.45 * (1.0 - up);
        float x = (vAt.x - 0.5 - sway) * 2.0;
        float wide = 0.62 * smoothstep(0.0, 0.62, up) * sqrt(max(0.0, 1.0 - pow(max(0.0, up - 0.55) / 0.42, 2.0)));
        float torn = steadyNoise(vec2(x * 3.5 + 4.0, up * 6.0 - t * 1.7));
        float body = smoothstep(0.0, 0.5, wide * (0.7 + 0.6 * torn) - abs(x));
        float rim = body * (1.0 - body) * 4.0;
        vec2 eye = vec2(abs(x) - 0.17, (up - 0.72) * 2.4);
        float hollow = smoothstep(0.055, 0.1, length(eye * vec2(1.0, 0.7)));
        float mouth = smoothstep(0.05, 0.09, length(vec2(x, (up - 0.6) * 1.5)));
        float lit = (body * (0.35 + 0.5 * torn) + rim * 0.55) * mix(0.12, 1.0, hollow * mouth);
        gl_FragColor = vec4(mix(vec3(0.05, 0.6, 0.5), vec3(0.75, 1.0, 0.95), clamp(rim * 0.7 + torn * 0.2, 0.0, 1.0)) * lit * 1.7, uBright);
      }`,
  });
}

/** A scorched card with a burning teal edge and a rune in the middle. */
function cardFace() {
  const { canvas, context } = createCanvas(128, 188);
  context.fillStyle = "#071614";
  context.fillRect(0, 0, 128, 188);
  context.strokeStyle = "#5eead4";
  context.shadowColor = "#2dd4bf";
  context.shadowBlur = 14;
  context.lineWidth = 5;
  context.strokeRect(9, 9, 110, 170);
  context.lineWidth = 3;
  context.beginPath();
  context.arc(64, 94, 30, 0, Math.PI * 2);
  context.moveTo(64, 50);
  context.lineTo(64, 138);
  context.moveTo(38, 79);
  context.lineTo(90, 79);
  context.stroke();
  return canvasTexture(canvas, true);
}
