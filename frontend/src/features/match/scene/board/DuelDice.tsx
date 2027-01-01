"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Color, Quaternion, Vector3, type Group } from "three";
import { FIGURE_HEIGHT } from "@/features/characters/core/figure";
import { DICE_STOP, DUEL_BLOW } from "@/features/characters/necromancer/deadTiming";
import { easeOutBack, easeOutCubic, ramp } from "@/features/characters/shared/easing";
import { useAge } from "@/features/shared/three/useAge";
import { DieBody, type DicePalette } from "./DiceThrow";
import { facingRotation } from "./diceMotion";

/** The living roll ivory, the dead old bone with pips of soul fire. */
const LIVING: DicePalette = { body: "#cfc7b6", pip: "#18181b", ace: "#c1121f", glow: new Color(0, 0, 0) };
const DEAD: DicePalette = {
  body: "#26231c",
  pip: "#6dffb8",
  ace: "#6dffb8",
  glow: new Color("#35ff9e").multiplyScalar(1.3),
};
const SIZE = 1.05;
const OVER_HEAD = FIGURE_HEIGHT + 0.95;
/** Pushed this much further apart than the heads they hang over. */
const SPREAD = 0.5;
const AXIS = new Vector3(0.6, 1, 0.35).normalize();
const spin = new Quaternion();
const aside = new Vector3();

interface DuelDiceProps {
  /** The rival's die, then the skeleton's. */
  dice: readonly [number, number];
  won: boolean;
  rivalId: string;
  deadId: string;
  figures: ReadonlyMap<string, Vector3>;
  standing: ReadonlyMap<string, Vector3>;
}

/** A duel with a skeleton: a die spins over each head, both stop on their number, and the losing one drops. */
export function DuelDice({ dice, won, rivalId, deadId, figures, standing }: DuelDiceProps) {
  const nodes = useRef<(Group | null)[]>([]);
  const age = useAge();

  useFrame(({ clock, camera }) => {
    const [rival, dead] = [figures.get(rivalId), standing.get(deadId)];
    if (!rival || !dead) return;
    const t = age(clock.elapsedTime);
    aside.subVectors(dead, rival).setY(0).normalize();
    nodes.current.forEach((node, index) => {
      if (!node) return;
      const wins = (index === 0) === won;
      const stopped = easeOutCubic(ramp(t, DICE_STOP - 0.75, 0.75));
      const over = ramp(t, DUEL_BLOW - 0.15, 0.45);
      node.position.copy(index === 0 ? rival : dead).addScaledVector(aside, index === 0 ? -SPREAD : SPREAD);
      node.position.y += OVER_HEAD + Math.sin(t * 3 + index * 2) * 0.05;
      facingRotation(dice[index]!, camera.quaternion, node.quaternion);
      node.quaternion.multiply(spin.setFromAxisAngle(AXIS, (1 - stopped) * (9 + index * 2)));
      // The winner's swells as it settles it; the loser's falls out of the air.
      const settled = ramp(t, DICE_STOP + 0.15, 0.25);
      const swell = wins ? 1 + 0.28 * Math.sin(Math.PI * settled) + 0.12 * settled : 1 - 0.15 * settled;
      if (!wins) node.position.y -= over ** 2 * OVER_HEAD;
      const size = SIZE * easeOutBack(ramp(t, index * 0.08, 0.3)) * swell * (1 - ramp(t, DUEL_BLOW + 0.1, 0.3));
      node.visible = size > 0.01;
      node.scale.setScalar(Math.max(1e-3, size));
    });
  });

  return [LIVING, DEAD].map((palette, index) => (
    <group key={index} ref={(group) => void (nodes.current[index] = group)} visible={false}>
      <DieBody palette={palette} />
    </group>
  ));
}
