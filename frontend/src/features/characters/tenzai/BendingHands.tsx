"use client";

import { useEffect } from "react";
import type { Object3D } from "three";
import type { Element } from "@/game/domain/types";
import { ElementStreams } from "./ElementStream";
import { RaisedStones } from "./RaisedStones";
import { runesOf } from "./runes";
import { RELEASE_SECONDS } from "./entrance";

/** The element answering his hands while he bends it, up to and past the moment he lets it go. */
export function BentElement({ figure, element }: { figure: Object3D; element: Element }) {
  const release = RELEASE_SECONDS[element];
  useEffect(() => {
    const runes = runesOf(figure);
    runes.bending = element;
    return () => {
      // In his entrance the next element is already in his hands by now.
      if (runes.bending === element) runes.bending = null;
    };
  }, [figure, element]);
  if (element === "earth") return <RaisedStones figure={figure} release={release} />;
  return <ElementStreams figure={figure} element={element} release={release} />;
}
