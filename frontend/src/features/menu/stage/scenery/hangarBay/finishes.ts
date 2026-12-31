import { useWorn } from "../kit/worn";

/** The bay's metals: chipped amber paint on the arms, her own white on the drones, bare and blackened steel. */
const FINISHES = {
  paint: {
    color: "#c97c14",
    roughness: 0.42,
    metalness: 0.25,
    wear: { grime: "#2a2622", covered: 0.24, patch: 0.1, grain: 0.02, depth: 0.1, scratched: 0.8, mirrors: 0.7 },
  },
  white: {
    color: "#b9c4cf",
    roughness: 0.34,
    metalness: 0.35,
    wear: { grime: "#2c333c", covered: 0.12, patch: 0.16, grain: 0.024, depth: 0.05, scratched: 0.5, mirrors: 0.8 },
  },
  /** The ring's: gunmetal, so she stands out white before it. */
  hull: {
    color: "#3d4856",
    roughness: 0.36,
    metalness: 0.75,
    wear: { grime: "#11151b", covered: 0.26, patch: 0.24, grain: 0.03, depth: 0.08, scratched: 0.8, mirrors: 0.9 },
  },
  steel: {
    color: "#a7b0ba",
    roughness: 0.24,
    metalness: 1,
    wear: { grime: "#3a332b", covered: 0.16, patch: 0.08, grain: 0.016, depth: 0.05, scratched: 0.8, mirrors: 1 },
  },
  dark: {
    color: "#23282f",
    roughness: 0.5,
    metalness: 0.7,
    wear: { grime: "#0c0d10", covered: 0.3, patch: 0.1, grain: 0.02, depth: 0.12, scratched: 0.5, mirrors: 0.7 },
  },
  copper: {
    color: "#b4683a",
    roughness: 0.3,
    metalness: 1,
    wear: { grime: "#2f4a44", covered: 0.22, patch: 0.1, grain: 0.015, depth: 0.3, scratched: 0.6, mirrors: 0.9 },
  },
};

export type Finishes = ReturnType<typeof useFinishes>;

export function useFinishes() {
  return useWorn(FINISHES);
}
