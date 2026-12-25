import type { ReactNode } from "react";

/** The Crimson Jester's own. */
export const jesterArt: Record<"coinToss" | "markedCard" | "bluff" | "roulette" | "allIn", ReactNode> = {
  // A card with a glowing six on its back.
  markedCard: (
    <g>
      <rect x="35" y="10" width="30" height="48" rx="4" fill="#fef3c7" stroke="#b91c1c" strokeWidth="2" />
      {[42, 58].flatMap((x) =>
        [22, 34, 46].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill="#b91c1c" />),
      )}
    </g>
  ),
  // Two cards, the front one with a mask instead of a face.
  bluff: (
    <g>
      <rect x="28" y="14" width="26" height="42" rx="4" fill="#fdf4ff" transform="rotate(-12 41 35)" />
      <rect x="46" y="14" width="26" height="42" rx="4" fill="#3b0764" stroke="#e879f9" strokeWidth="2" />
      <path d="M50 30 Q59 24 68 30 Q66 46 59 48 Q52 46 50 30 Z" fill="#fdf4ff" />
      <path d="M53 34 l4 2 M65 34 l-4 2 M55 42 Q59 45 63 42" stroke="#3b0764" strokeWidth="1.6" fill="none" />
    </g>
  ),
  // The wheel and its ball.
  roulette: (
    <g>
      <circle cx="50" cy="35" r="26" fill="#18181b" stroke="#fbbf24" strokeWidth="3" />
      <circle cx="50" cy="35" r="18" fill="none" stroke="#dc2626" strokeWidth="13" strokeDasharray="9.4 9.4" />
      <circle cx="50" cy="35" r="8" fill="#fbbf24" />
      <circle cx="62" cy="17" r="3" fill="#ffffff" />
    </g>
  ),
  // A six thrown over a pile of chips.
  allIn: (
    <g>
      {[30, 42, 54, 66].map((x) => (
        <ellipse key={x} cx={x + 2} cy="58" rx="10" ry="4" fill="#fbbf24" stroke="#7f1d1d" strokeWidth="1.5" />
      ))}
      <rect
        x="35"
        y="12"
        width="30"
        height="30"
        rx="5"
        fill="#fef2f2"
        stroke="#f59e0b"
        strokeWidth="2"
        transform="rotate(10 50 27)"
      />
      {[43, 57].flatMap((x) =>
        [19, 27, 35].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.8" fill="#7f1d1d" />),
      )}
    </g>
  ),
  // A coin in the air, half gold and half crimson, over the arc it was tossed on.
  coinToss: (
    <g>
      <path d="M20 60 Q34 14 50 12 Q66 14 80 60" stroke="#fde68a" strokeWidth="1.4" strokeDasharray="2 4" fill="none" />
      <circle cx="50" cy="34" r="17" fill="#f59e0b" stroke="#fef3c7" strokeWidth="2" />
      <path d="M50 17 A17 17 0 0 1 50 51 Z" fill="#9f1239" />
      <path d="M40 38 L38 28 L43 32 L47 26 L47 38 Z" fill="#78350f" />
      <path d="M53 34 L58 26 L63 34 L58 42 Z" fill="#fecdd3" />
    </g>
  ),
};
