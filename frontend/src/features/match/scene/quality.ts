import type { EffectsQuality } from "@/features/shared/config";

/** One rung of rendering cost: pixel density, antialiasing samples, bloom mip levels. */
export interface QualityStep {
  dpr: number | [number, number];
  multisampling: number;
  bloomLevels: number;
  bloomIntensity: number;
  /** Contact shadows (N8AO) where things meet the ground; "light" takes fewer samples; null on the cheap rungs. */
  ao: "high" | "light" | null;
  /** Samples along each ray of light from the sun or moon; null skips the rays. */
  godRays: number | null;
  /** Shadow edges blurred over this many shadow-map texels (1 is a hard edge). */
  shadowSoftness: number;
  /** Close-ups blur what's far behind the figure in focus. */
  depthOfField: boolean;
  /** The picture smears while the camera swings fast (an extra full-screen pass). */
  motionBlur: boolean;
  /** Noise octaves in the cloud shadows and mist, the costliest per-pixel work left on the cheap rungs. */
  atmosphereOctaves: number;
  /** Fewer grass blades, raindrops, motes and fog patches: only counts change, so no shader compiles mid-match. */
  sparseScenery: boolean;
}

/** Cheapest-visible first: resolution, then depth of field, contact shadows, light rays, antialiasing, bloom detail. */
export const QUALITY_STEPS: readonly QualityStep[] = [
  {
    dpr: [1, 1.5],
    multisampling: 4,
    bloomLevels: 8,
    bloomIntensity: 1.15,
    ao: "high",
    godRays: 60,
    shadowSoftness: 3,
    depthOfField: true,
    motionBlur: true,
    atmosphereOctaves: 4,
    sparseScenery: false,
  },
  {
    dpr: 1.25,
    multisampling: 4,
    bloomLevels: 6,
    bloomIntensity: 1.1,
    ao: "light",
    godRays: 36,
    shadowSoftness: 2.5,
    depthOfField: false,
    motionBlur: true,
    atmosphereOctaves: 4,
    sparseScenery: false,
  },
  {
    dpr: 1,
    multisampling: 2,
    bloomLevels: 5,
    bloomIntensity: 1,
    ao: null,
    godRays: null,
    shadowSoftness: 2,
    depthOfField: false,
    motionBlur: false,
    atmosphereOctaves: 3,
    sparseScenery: false,
  },
  {
    dpr: 1,
    multisampling: 0,
    bloomLevels: 5,
    bloomIntensity: 0.9,
    ao: null,
    godRays: null,
    shadowSoftness: 1,
    depthOfField: false,
    motionBlur: false,
    atmosphereOctaves: 2,
    sparseScenery: true,
  },
];

/** The rung a chosen quality starts on: "low" is the cheapest. */
export function firstStep(quality: EffectsQuality): number {
  return quality === "low" ? QUALITY_STEPS.length - 1 : 0;
}

/** One rung cheaper or dearer, never past either end (nor dearer than the chosen quality allows). */
export function stepQuality(step: number, change: 1 | -1, quality: EffectsQuality): number {
  return Math.min(QUALITY_STEPS.length - 1, Math.max(firstStep(quality), step + change));
}

/** Where the match stands on the ladder, and how often each rung has turned out too heavy. */
export interface QualityState {
  step: number;
  failures: readonly number[];
}

/** A rung that proved too heavy this many times is not tried again. */
const CHANCES = 2;

/** One verdict on the frame rate; going back and forth for good would show as the whole picture blinking. */
export function judgeQuality(state: QualityState, verdict: "slow" | "fast", quality: EffectsQuality): QualityState {
  const { step, failures } = state;
  if (verdict === "slow") {
    const next = stepQuality(step, 1, quality);
    if (next === step) return state;
    return { step: next, failures: QUALITY_STEPS.map((_, rung) => (failures[rung] ?? 0) + (rung === step ? 1 : 0)) };
  }
  const next = stepQuality(step, -1, quality);
  return next === step || (failures[next] ?? 0) >= CHANCES ? state : { ...state, step: next };
}

/** The shadowed square only changes size in steps this big, so the shadow camera isn't rebuilt every frame. */
const EXTENT_STEP = 2;

/** Grows at once to cover `wanted`, shrinks only well below it: a camera resting on the edge would flip it every frame. */
export function shadowExtentStep(current: number, wanted: number): number {
  const stepped = Math.ceil(wanted / EXTENT_STEP) * EXTENT_STEP;
  return stepped < current && wanted > current - EXTENT_STEP * 1.5 ? current : stepped;
}

/** Shadow edges blur more under the moon and in a shower, less under the noon sun. */
export function shadowRadius(softness: number, daylight: number, rain: number): number {
  return Math.max(1, softness * (1.3 - daylight * 0.5) * (1 + rain * 0.4));
}
