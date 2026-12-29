"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, DoubleSide, MeshBasicMaterial, type Group } from "three";
import { useTriggerAge } from "@/features/shared/three/useAge";
import { additiveMaterial } from "../shared/additive";
import { beamTexture } from "../shared/beamTexture";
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
const SOUL_FIRE = new Color("#2dd4bf").multiplyScalar(2);

/** Resurrection: cards claw up out of the ground on teal fire and are drawn into him. Pooled; replayed per trigger. */
export function RisenCards({ trigger, delay = 0 }: { trigger: unknown; delay?: number }) {
  const root = useRef<Group>(null);
  const cards = useRef<(Group | null)[]>([]);
  const flames = useRef<(Group | null)[]>([]);
  const face = useCanvasTexture(cardFace);
  const rays = useCanvasTexture(flameRays);
  const materials = useMemo(
    () => ({
      card: new MeshBasicMaterial({ map: face, transparent: true, depthWrite: false, side: DoubleSide }),
      flame: additiveMaterial({ map: rays, color: SOUL_FIRE, side: DoubleSide }),
    }),
    [face, rays],
  );
  useDisposables(materials);
  const age = useTriggerAge(trigger, delay);

  useFrame(({ clock }) => {
    const t = age(clock.elapsedTime);
    const playing = t >= 0 && t < SECONDS;
    if (root.current && root.current.visible !== playing) root.current.visible = playing;
    if (!playing) return;

    const gather = smoothstep(ramp(t, GATHER_AT, SECONDS - GATHER_AT));
    materials.card.setValues({ opacity: 1 - gather ** 2 });
    materials.flame.setValues({ opacity: 0.75 * clamp01(t * 6) * (1 - gather) });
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
        flame.scale.set(1, Math.max(0.01, rise * (0.85 + Math.sin(t * 23 + index * 2) * 0.15)), 1);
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
            <mesh material={materials.flame} position-y={HOVER_HEIGHT / 2}>
              <cylinderGeometry args={[0.03, 0.2, HOVER_HEIGHT, 16, 1, true]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

const flameRays = () =>
  beamTexture({
    midStop: 0.4,
    midAlpha: 0.45,
    streakEvery: 7,
    streakWidth: (x) => 2 + (x % 3),
    streakAlpha: 0.2,
    streakAlphaStep: 0.12,
  });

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
