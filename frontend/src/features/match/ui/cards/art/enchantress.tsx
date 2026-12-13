import type { ReactNode } from "react";

type EnchantressCard = "enchantedKiss" | "forcedWaltz" | "borrowedHeart" | "loveShield" | "grandBall";

const ROSE = "#fb7185";
const THREAD = "#fecdd3";

/** A small red rose: petals around a bud, on a short stem. */
function Rose({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 6 Q-1 14 1 20" stroke="#166534" strokeWidth="1.6" fill="none" />
      <path d="M1 14 Q6 11 8 14 Q5 16 1 15" fill="#15803d" />
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="0" cy="-4" rx="4" ry="6" fill="#be123c" transform={`rotate(${angle})`} />
      ))}
      <circle r="3.5" fill="#e11d48" />
      <path d="M-2 -1 Q0 -3 2 -1" stroke="#fda4af" strokeWidth="0.8" fill="none" />
    </g>
  );
}

/** The Crimson Enchantress's own. */
export const enchantressArt: Record<EnchantressCard, ReactNode> = {
  // Painted lips blowing a kiss that trails into a rose.
  enchantedKiss: (
    <g>
      <path
        d="M18 36 Q28 26 36 32 Q44 26 54 36 Q44 48 36 44 Q28 48 18 36 Z"
        fill="#e11d48"
        stroke="#fecdd3"
        strokeWidth="1.2"
      />
      <path d="M20 36 Q36 40 52 36" stroke="#881337" strokeWidth="1.2" fill="none" />
      <path d="M56 34 Q66 26 72 32" stroke={THREAD} strokeWidth="1.2" strokeDasharray="2 3" fill="none" />
      <Rose x={78} y={30} />
    </g>
  ),
  // Two puppets on threads swapping places across a dance floor.
  forcedWaltz: (
    <g>
      <path d="M30 6 L30 30 M70 6 L70 30" stroke={THREAD} strokeWidth="1" />
      {[30, 70].map((x) => (
        <g key={x} fill="#fda4af">
          <circle cx={x} cy="34" r="5" />
          <path d={`M${x - 6} 58 L${x} 40 L${x + 6} 58 Z`} />
        </g>
      ))}
      <path d="M36 50 Q50 40 64 50" stroke={ROSE} strokeWidth="2" fill="none" />
      <path d="M64 58 Q50 66 36 58" stroke={ROSE} strokeWidth="2" fill="none" />
      <path d="M60 46 l5 4 l-6 2 M40 62 l-5 -4 l6 -2" stroke={ROSE} strokeWidth="2" fill="none" />
    </g>
  ),
  // A heart on a string, its glow flowing into her open hand.
  borrowedHeart: (
    <g>
      <path
        d="M50 26 Q42 14 34 22 Q28 30 50 48 Q72 30 66 22 Q58 14 50 26 Z"
        fill="#e11d48"
        stroke="#fecdd3"
        strokeWidth="1.2"
      />
      <path d="M50 6 L50 20" stroke={THREAD} strokeWidth="1" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={50 - 6 + i * 6} cy={54 + i * 2} r="1.6" fill="#fde68a" opacity={0.9 - i * 0.2} />
      ))}
      <path d="M30 66 Q38 58 50 60 Q62 58 70 66" stroke="#fda4af" strokeWidth="2" fill="none" />
    </g>
  ),
  // A card lying face down, a rose-thorn shield faintly showing through.
  loveShield: (
    <g>
      <rect x="34" y="12" width="32" height="46" rx="3" fill="#1f0510" stroke={ROSE} strokeWidth="1.5" />
      <path
        d="M50 20 L62 26 Q62 42 50 50 Q38 42 38 26 Z"
        fill="none"
        stroke="#fb7185"
        strokeWidth="1.5"
        opacity="0.7"
      />
      <path d="M44 32 Q50 26 56 32 Q50 42 44 32 Z" fill="#be123c" opacity="0.8" />
      {[18, 82].map((x) => (
        <path
          key={x}
          d={`M${x} 60 Q${x + (x < 50 ? 6 : -6)} 40 ${x} 20`}
          stroke="#166534"
          strokeWidth="1.5"
          fill="none"
        />
      ))}
    </g>
  ),
  // A chandelier of roses over a floor of puppets on threads.
  grandBall: (
    <g>
      <path d="M20 14 Q50 26 80 14" stroke="#fde68a" strokeWidth="1.5" fill="none" />
      {[24, 38, 50, 62, 76].map((x, i) => (
        <g key={x}>
          <path d={`M${x} ${16 + (i % 2) * 4} L${x} 40`} stroke={THREAD} strokeWidth="0.8" />
          <circle cx={x} cy="44" r="3" fill="#fda4af" />
          <path d={`M${x - 4} 58 L${x} 47 L${x + 4} 58 Z`} fill="#fda4af" />
        </g>
      ))}
      <Rose x={50} y={10} scale={0.8} />
    </g>
  ),
};
