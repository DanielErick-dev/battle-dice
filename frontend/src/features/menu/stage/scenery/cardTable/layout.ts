export type Suit = "hearts" | "spades" | "diamonds" | "clubs";

/** Card faces in drawing order; the last is the deck's back. */
export const FACES: { rank: string; suit: Suit | "joker" }[] = [
  { rank: "A", suit: "hearts" },
  { rank: "K", suit: "spades" },
  { rank: "Q", suit: "diamonds" },
  { rank: "7", suit: "clubs" },
  { rank: "", suit: "joker" },
];

/** Her little theatre, in stage units (she stands 1.7 tall at its middle, on y = 0). */
export const DAIS = { radius: 1.32, lower: 1.52, step: 0.1 };

/** The velvet: hung from `top`, each half reaching from the middle to `side`; drawn back it leaves `gap` either side. */
export const CURTAIN = { z: -0.84, top: 2.5, foot: -0.08, side: 1.5, gap: 0.92, tie: 0.95 };

/** The wheel of fortune behind it. */
export const WHEEL = { y: 1.42, z: -1.08, radius: 0.74, wedges: 16 };
