import { useSyncExternalStore } from "react";

/** Post-processing switches flipped from the F9 meter to compare looks (each on by default, where quality allows). */
export interface LookSwitches {
  /** AgX tone mapping, else ACES. */
  agx: boolean;
  /** Contact shadows. */
  ao: boolean;
  /** Light rays from the sun and moon. */
  rays: boolean;
  /** Depth of field in close-ups. */
  focus: boolean;
  /** Cloud shadows, low mist and distant haze. */
  air: boolean;
  /** Film grading and grain. */
  film: boolean;
  /** Blur while the camera swings fast. */
  blur: boolean;
  /** The eye adapting to dim and bright scenes. */
  eye: boolean;
}

let switches: LookSwitches = {
  agx: true,
  ao: true,
  rays: true,
  focus: true,
  air: true,
  film: true,
  blur: true,
  eye: true,
};
const listeners = new Set<() => void>();

export function flipLook(key: keyof LookSwitches): void {
  switches = { ...switches, [key]: !switches[key] };
  listeners.forEach((listener) => listener());
}

export function lookSwitches(): LookSwitches {
  return switches;
}

export function useLookSwitches(): LookSwitches {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    lookSwitches,
    lookSwitches,
  );
}
