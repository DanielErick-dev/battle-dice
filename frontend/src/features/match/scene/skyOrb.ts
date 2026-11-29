import { useSyncExternalStore } from "react";
import type { Mesh } from "three";

/** The sky's sun or moon, shared with the post-processing so light rays can stream from it (null until mounted). */
let orb: Mesh | null = null;
const listeners = new Set<() => void>();

export function setSkyOrb(mesh: Mesh | null): void {
  if (mesh === orb) return;
  orb = mesh;
  listeners.forEach((listener) => listener());
}

export function useSkyOrb(): Mesh | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => orb,
    () => null,
  );
}
