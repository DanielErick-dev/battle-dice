"use client";

import { useEffect } from "react";
import type { Object3D } from "three";
import type { Element } from "@/game/domain/types";
import { ElementStreams } from "./ElementStream";
import { RaisedStones } from "./RaisedStones";
import { runesOf } from "./runes";

/** Seconds into each bending's clip that his hands (or his foot) let the element go. */
export const RELEASE_SECONDS: Readonly<Record<Element, number>> = { earth: 1.58, water: 1.44, fire: 1.06, wind: 1.28 };

/** The element answering his hands while he bends it, up to and past the moment he lets it go. */
export function BentElement({ figure, element }: { figure: Object3D; element: Element }) {
  const release = RELEASE_SECONDS[element];
  useEffect(() => {
    const runes = runesOf(figure);
    runes.bending = element;
    return () => {
      runes.bending = null;
    };
  }, [figure, element]);
  if (element === "earth") return <RaisedStones figure={figure} release={release} />;
  return <ElementStreams figure={figure} element={element} release={release} />;
}
