import { useEffect, useMemo } from "react";
import { CanvasTexture } from "three";
import { paintTexture, type CanvasLook, type Painter } from "@/features/shared/three/canvasTexture";
import { blot } from "../kit/painting";
import { FACES, WHEEL, type Suit } from "./layout";

/** A chip's rim (white edge spots) or its face (a ring of white dashes round an inlay). */
export function useChipTexture(colour: string, part: "side" | "face"): CanvasTexture {
  const texture = useMemo(() => {
    const [width, height] = part === "side" ? [256, 16] : [128, 128];
    const draw: Painter = (context) => {
      context.fillStyle = colour;
      context.fillRect(0, 0, width, height);
      const stripe = colour === "#e9e4da" ? "#b3122e" : "#f4efe6";
      context.fillStyle = stripe;
      if (part === "side") {
        for (let spot = 0; spot < 8; spot++) context.fillRect(spot * 32 + 8, 0, 14, 16);
      } else {
        context.strokeStyle = stripe;
        context.lineWidth = 12;
        for (let dash = 0; dash < 8; dash++) {
          const angle = (dash / 8) * Math.PI * 2;
          context.beginPath();
          context.arc(64, 64, 52, angle, angle + 0.35);
          context.stroke();
        }
        context.lineWidth = 2;
        context.beginPath();
        context.arc(64, 64, 34, 0, Math.PI * 2);
        context.stroke();
      }
    };
    return paintTexture({ size: width, height, draw });
  }, [colour, part]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function drawFace(rank: string, suit: Suit | "joker") {
  return (context: CanvasRenderingContext2D) => {
    context.fillStyle = "#f6f0e2";
    context.fillRect(0, 0, 128, 180);
    context.strokeStyle = "#c9b98f";
    context.lineWidth = 3;
    context.strokeRect(6, 6, 116, 168);
    if (suit === "joker") {
      context.fillStyle = "#b3122e";
      context.font = "bold 20px serif";
      context.textAlign = "center";
      "JOKER".split("").forEach((letter, index) => context.fillText(letter, 22, 32 + index * 20));
      drawStar(context, 72, 96, 34);
      return;
    }
    const red = suit === "hearts" || suit === "diamonds";
    context.fillStyle = red ? "#c0142f" : "#141114";
    context.font = "bold 26px serif";
    context.textAlign = "center";
    context.fillText(rank, 22, 36);
    drawSuit(context, suit, 22, 52, 8);
    context.save();
    context.translate(128, 180);
    context.rotate(Math.PI);
    context.fillText(rank, 22, 36);
    drawSuit(context, suit, 22, 52, 8);
    context.restore();
    drawSuit(context, suit, 64, 92, 26);
  };
}

/** Crimson, a gold border and a lattice of diamonds: the Jester's deck. */
function drawBack(context: CanvasRenderingContext2D) {
  context.fillStyle = "#7d0a1f";
  context.fillRect(0, 0, 128, 180);
  context.strokeStyle = "rgba(201,160,67,0.55)";
  context.lineWidth = 1.5;
  for (let line = -180; line < 180; line += 16) {
    context.beginPath();
    context.moveTo(line, 0);
    context.lineTo(line + 180, 180);
    context.moveTo(line + 180, 0);
    context.lineTo(line, 180);
    context.stroke();
  }
  context.strokeStyle = "#c9a043";
  context.lineWidth = 5;
  context.strokeRect(8, 8, 112, 164);
  context.fillStyle = "#14090c";
  drawSuit(context, "diamonds", 64, 90, 30);
  context.fillStyle = "#c9a043";
  drawSuit(context, "diamonds", 64, 90, 18);
}

/** One texture per FACES entry, then the back. */
export const CARD_LOOKS: CanvasLook[] = [...FACES.map(({ rank, suit }) => drawFace(rank, suit)), drawBack].map(
  (draw) => ({
    size: 128,
    height: 180,
    draw,
  }),
);

/** A suit centred on (x, y), `size` its half-height, in the current fill. */
function drawSuit(context: CanvasRenderingContext2D, suit: Suit, x: number, y: number, size: number) {
  context.beginPath();
  if (suit === "diamonds") {
    context.moveTo(x, y - size);
    context.lineTo(x + size * 0.72, y);
    context.lineTo(x, y + size);
    context.lineTo(x - size * 0.72, y);
  } else if (suit === "hearts" || suit === "spades") {
    // A heart, flipped upside down for a spade.
    const flip = suit === "spades" ? -1 : 1;
    context.moveTo(x, y + size * flip);
    context.bezierCurveTo(
      x - size * 1.4,
      y - size * 0.1 * flip,
      x - size * 0.6,
      y - size * 1.1 * flip,
      x,
      y - size * 0.45 * flip,
    );
    context.bezierCurveTo(
      x + size * 0.6,
      y - size * 1.1 * flip,
      x + size * 1.4,
      y - size * 0.1 * flip,
      x,
      y + size * flip,
    );
  } else {
    for (const [dx, dy] of [
      [0, -0.45],
      [-0.5, 0.15],
      [0.5, 0.15],
    ] as const) {
      context.moveTo(x + dx * size + size * 0.45, y + dy * size);
      context.arc(x + dx * size, y + dy * size, size * 0.45, 0, Math.PI * 2);
    }
  }
  context.fill();
  if (suit === "spades" || suit === "clubs") {
    context.beginPath();
    context.moveTo(x, y + size * 0.1);
    context.lineTo(x + size * 0.4, y + size * 1.35);
    context.lineTo(x - size * 0.4, y + size * 1.35);
    context.fill();
  }
}

function drawStar(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  context.beginPath();
  for (let point = 0; point < 10; point++) {
    const angle = -Math.PI / 2 + (point / 10) * Math.PI * 2;
    const reach = point % 2 ? radius * 0.42 : radius;
    context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  context.fill();
}

const PIP_LAYOUT: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

/** Ivory faces with 1 to 6 pips, in BoxGeometry's face order so opposite faces add up to 7. */
export const DIE_LOOKS: CanvasLook[] = [1, 6, 2, 5, 3, 4].map((pips) => ({
  size: 64,
  draw: (context) => {
    context.fillStyle = "#f2ead8";
    context.fillRect(0, 0, 64, 64);
    context.fillStyle = pips === 1 ? "#c0142f" : "#1a1416";
    for (const [px, py] of PIP_LAYOUT[pips] ?? []) {
      context.beginPath();
      context.arc(32 + px * 18, 32 + py * 18, pips === 1 ? 9 : 6, 0, Math.PI * 2);
      context.fill();
    }
  },
}));

/** The dais: crimson and black lacquer in a harlequin's lozenges, clouded and scratched. */
export const HARLEQUIN: CanvasLook = {
  size: 1024,
  seed: 17,
  draw: (context, size, random) => {
    context.fillStyle = "#0b0608";
    context.fillRect(0, 0, size, size);
    const [wide, tall] = [size / 12, size / 8];
    for (let row = -1; row <= 17; row++)
      for (let column = -1; column <= 13; column++) {
        if ((row + column) % 2) continue;
        const [x, y] = [column * wide, row * tall];
        const tone = 0.8 + random() * 0.35;
        context.fillStyle = `rgb(${Math.round(104 * tone)},${Math.round(7 * tone)},${Math.round(22 * tone)})`;
        context.beginPath();
        for (const [dx, dy] of [
          [0, -tall],
          [wide, 0],
          [0, tall],
          [-wide, 0],
        ] as const)
          context.lineTo(x + dx, y + dy);
        context.fill();
      }
    for (let cloud = 0; cloud < 70; cloud++)
      blot(
        context,
        random() * size,
        random() * size,
        size * (0.03 + random() * 0.12),
        random() < 0.6 ? "rgba(0,0,0,0.22)" : "rgba(255,150,120,0.05)",
      );
    for (let scratch = 0; scratch < 240; scratch++) {
      const [x, y, turn] = [random() * size, random() * size, random() * Math.PI];
      const length = 8 + random() * 60;
      context.strokeStyle = random() < 0.5 ? "rgba(0,0,0,0.35)" : "rgba(255,220,190,0.1)";
      context.lineWidth = 0.6 + random();
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + Math.cos(turn) * length, y + Math.sin(turn) * length);
      context.stroke();
    }
  },
};

const SUITS: Suit[] = ["hearts", "spades", "diamonds", "clubs"];

/** The mask of the dais's gold: a star of eight points in the middle and the four suits marching round the rim. */
export const SUIT_INLAY: CanvasLook = {
  size: 1024,
  linear: true,
  draw: (context, size) => {
    const half = size / 2;
    context.fillStyle = "#000";
    context.fillRect(0, 0, size, size);
    context.translate(half, half);
    context.fillStyle = context.strokeStyle = "#fff";
    for (const [radius, width] of [
      [0.97, 9],
      [0.8, 5],
      [0.77, 2],
      [0.42, 5],
    ] as const) {
      context.lineWidth = width;
      context.beginPath();
      context.arc(0, 0, half * radius, 0, Math.PI * 2);
      context.stroke();
    }
    for (let place = 0; place < 24; place++) {
      context.save();
      context.rotate((place / 24) * Math.PI * 2);
      drawSuit(context, SUITS[place % 4]!, 0, -half * 0.885, half * 0.05);
      context.restore();
    }
    context.lineWidth = 4;
    for (const [points, reach, waist] of [
      [16, 0.4, 0.2],
      [8, 0.33, 0.11],
    ] as const) {
      context.beginPath();
      for (let point = 0; point <= points * 2; point++) {
        const angle = (point / points) * Math.PI;
        const out = half * (point % 2 ? waist : reach);
        context.lineTo(Math.sin(angle) * out, -Math.cos(angle) * out);
      }
      context.stroke();
    }
    for (let place = 0; place < 8; place++) {
      context.save();
      context.rotate(((place + 0.5) / 8) * Math.PI * 2);
      context.lineWidth = 4;
      context.beginPath();
      for (const [x, y] of [
        [0, -0.74],
        [0.09, -0.59],
        [0, -0.45],
        [-0.09, -0.59],
        [0, -0.74],
      ] as const)
        context.lineTo(x * half, y * half);
      context.stroke();
      drawSuit(context, SUITS[place % 4]!, 0, -half * 0.59, half * 0.045);
      context.restore();
    }
  },
};

/** The wheel of fortune's face: old paint in wedges, a suit in each, and a jester's star in the hub. */
export const WHEEL_FACE: CanvasLook = {
  size: 1024,
  seed: 23,
  draw: (context, size, random) => {
    const half = size / 2;
    context.save();
    context.translate(half, half);
    const wedge = (Math.PI * 2) / WHEEL.wedges;
    const paints = ["#8c0d20", "#141012", "#c08a2e", "#141012"];
    for (let index = 0; index < WHEEL.wedges; index++) {
      context.save();
      context.rotate((index + 0.5) * wedge);
      context.fillStyle = paints[index % 4]!;
      context.beginPath();
      context.moveTo(0, 0);
      context.arc(0, 0, half, -Math.PI / 2 - wedge / 2, -Math.PI / 2 + wedge / 2);
      context.fill();
      context.strokeStyle = "#d9a94a";
      context.lineWidth = 5;
      context.stroke();
      context.fillStyle = index % 4 === 2 ? "#2a0a0c" : "#e8c987";
      drawSuit(context, SUITS[index % 4]!, 0, -half * 0.72, half * 0.085);
      context.beginPath();
      context.arc(0, -half * 0.5, half * 0.022, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    context.fillStyle = "#3a0610";
    context.beginPath();
    context.arc(0, 0, half * 0.37, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#d9a94a";
    drawStar(context, 0, 0, half * 0.34);
    context.restore();
    // Years of hands and smoke.
    for (let stain = 0; stain < 90; stain++)
      blot(context, random() * size, random() * size, size * (0.02 + random() * 0.1), "rgba(20,8,2,0.16)");
    for (let chip = 0; chip < 260; chip++) {
      context.fillStyle = random() < 0.7 ? "rgba(16,6,4,0.55)" : "rgba(255,225,170,0.2)";
      context.fillRect(random() * size, random() * size, 1 + random() * 5, 1 + random() * 2.5);
    }
  },
};
