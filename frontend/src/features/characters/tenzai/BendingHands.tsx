import type { Object3D } from "three";
import type { Element } from "@/game/domain/types";
import { ElementStreams } from "./ElementStream";
import { RaisedStones } from "./RaisedStones";

/** Seconds into each bending's clip that his hands (or his foot) let the element go. */
export const RELEASE_SECONDS: Readonly<Record<Element, number>> = { earth: 0.9, water: 1.4, fire: 0.88, wind: 1.3 };

/** The element answering his hands while he bends it, up to and past the moment he lets it go. */
export function BentElement({ figure, element }: { figure: Object3D; element: Element }) {
  const release = RELEASE_SECONDS[element];
  if (element === "earth") return <RaisedStones figure={figure} release={release} />;
  return <ElementStreams figure={figure} element={element} release={release} />;
}
