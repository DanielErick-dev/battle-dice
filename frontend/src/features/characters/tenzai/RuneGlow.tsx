"use client";

import { useFrame } from "@react-three/fiber";
import type { Object3D } from "three";
import { ELEMENTS } from "@/game/domain/characters/tenzai/types";
import type { Element } from "@/game/domain/types";
import { RUNE_AXIS, runesOf } from "./runes";

/** The runes' own faint life, lit by an element he holds, and at full blaze while he bends it. */
const EMBER = 0.25;
const HELD = 1.3;
const BLAZE = 3.4;

/** Lights the runes on his skin: those of the elements `lit` names, and of the one he's bending. */
export function RuneGlow({ figure, lit }: { figure: Object3D; lit: () => readonly Element[] }) {
  useFrame(({ clock }, delta) => {
    const { light, bending } = runesOf(figure);
    const held = lit();
    ELEMENTS.forEach((element, i) => {
      const bright = element === bending ? BLAZE : held.includes(element) ? HELD : EMBER;
      const breath = 1 + 0.25 * Math.sin(clock.elapsedTime * 2.2 + i * 1.7);
      const axis = RUNE_AXIS[element];
      light[axis] += (bright * breath - light[axis]) * Math.min(1, delta * 6);
    });
  });
  return null;
}
