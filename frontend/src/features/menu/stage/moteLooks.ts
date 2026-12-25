/** What drifts through the air of each stage without weather of its own (drawn by RisingMotes). */
import type { CanvasTexture } from "three";
import { canvasTexture, createCanvas } from "@/features/characters/shared/canvas";
import { radialDisc } from "@/features/characters/shared/softDisc";

export interface MoteLook {
  /** Each sprite takes an even share of the motes; without a colour it glows in the character's accent. */
  sprites: readonly { draw: () => CanvasTexture; color?: string }[];
  size: number;
  /** Slowest and fastest, in units per second; negative falls. */
  speed: readonly [number, number];
  /** How far they swing to the sides, and how quickly. */
  sway: number;
  swayRate: number;
  /** Share of the usual number of motes. */
  density: number;
}

const SPRITE = 64;

/** A soft round dot, so the points read as embers rather than squares. */
const dot = () => radialDisc(SPRITE, 0.35, 0.5);

/** A character printed in white, for the points to tint. */
function glyph(symbol: string) {
  return () => {
    const { canvas, context } = createCanvas(SPRITE);
    context.fillStyle = "#fff";
    context.font = `${SPRITE * 0.72}px serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(symbol, SPRITE / 2, SPRITE / 2);
    return canvasTexture(canvas);
  };
}

function bubble() {
  const { canvas, context } = createCanvas(SPRITE);
  context.strokeStyle = "rgba(255,255,255,0.85)";
  context.lineWidth = 3;
  context.beginPath();
  context.arc(32, 32, 25, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(23, 22, 5, 0, Math.PI * 2);
  context.fill();
  return canvasTexture(canvas);
}

function feather() {
  const { canvas, context } = createCanvas(SPRITE);
  context.translate(32, 32);
  context.rotate(0.6);
  context.fillStyle = "rgba(255,255,255,0.8)";
  context.beginPath();
  context.ellipse(0, -3, 8, 25, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#fff";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, -24);
  context.lineTo(0, 30);
  context.stroke();
  return canvasTexture(canvas);
}

/** A thin upright streak: a spark on its way. */
function spark() {
  const { canvas, context } = createCanvas(SPRITE);
  const streak = context.createLinearGradient(0, 6, 0, 58);
  streak.addColorStop(0, "rgba(255,255,255,0)");
  streak.addColorStop(0.5, "#fff");
  streak.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = streak;
  context.fillRect(28, 6, 8, 52);
  return canvasTexture(canvas);
}

/** A dandelion seed: a tuft of hairs on a stalk. */
function seed() {
  const { canvas, context } = createCanvas(SPRITE);
  context.strokeStyle = "#fff";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(32, 28);
  context.lineTo(32, 58);
  for (let hair = 0; hair < 9; hair++) {
    const angle = Math.PI + (hair / 8) * Math.PI;
    context.moveTo(32, 28);
    context.lineTo(32 + Math.cos(angle) * 24, 28 + Math.sin(angle) * 22);
  }
  context.stroke();
  return canvasTexture(canvas);
}

const EMBERS: MoteLook = {
  sprites: [{ draw: dot }],
  size: 0.06,
  speed: [0.18, 0.48],
  sway: 0.06,
  swayRate: 1.3,
  density: 1,
};

export const MOTE_LOOKS = {
  embers: EMBERS,
  /** The Scribe's runes peeling off the page. */
  runes: {
    ...EMBERS,
    sprites: [{ draw: glyph("ᚠ") }, { draw: glyph("ᛟ") }, { draw: glyph("ᛉ") }],
    size: 0.1,
    speed: [0.1, 0.24],
    density: 0.6,
  },
  feathers: { ...EMBERS, sprites: [{ draw: feather }], size: 0.12, speed: [-0.24, -0.12], sway: 0.14, density: 0.4 },
  /** Sparks struck off Cronos's gears. */
  gearSparks: {
    ...EMBERS,
    sprites: [{ draw: spark, color: "#ffb44a" }],
    size: 0.09,
    speed: [-1.5, -0.8],
    sway: 0.01,
    density: 0.5,
  },
  /** Arcs of static round the hangar and the storm temple, shivering as they climb. */
  static: { ...EMBERS, sprites: [{ draw: spark }], size: 0.08, speed: [0.7, 1.5], sway: 0.05, swayRate: 17 },
  bubbles: { ...EMBERS, sprites: [{ draw: bubble }], size: 0.075, speed: [0.14, 0.36], swayRate: 2.2, density: 0.7 },
  suits: {
    ...EMBERS,
    sprites: [
      { draw: glyph("♥"), color: "#ff3355" },
      { draw: glyph("♠"), color: "#b9a6d8" },
      { draw: glyph("♦"), color: "#ff3355" },
      { draw: glyph("♣"), color: "#b9a6d8" },
    ],
    size: 0.1,
    speed: [-0.32, -0.16],
    sway: 0.1,
    density: 0.6,
  },
  seeds: {
    ...EMBERS,
    sprites: [{ draw: seed, color: "#fff3d0" }],
    size: 0.1,
    speed: [0.05, 0.14],
    sway: 0.2,
    swayRate: 0.6,
    density: 0.45,
  },
} as const satisfies Record<string, MoteLook>;

export type MoteId = keyof typeof MOTE_LOOKS;
