import type { ReactNode } from "react";

type BjornCard = "scentOfBlood" | "doubleImpact" | "glacialPunch" | "avalanche" | "glacialHunt";

/** Bjorn's own, drawn only if the painted card fails to load. */
export const bjornArt: Record<BjornCard, ReactNode> = {
  // A blood trail across the snow.
  scentOfBlood: <path d="M10 56 Q30 40 50 50 Q70 60 90 36" stroke="#dc2626" strokeWidth="3" fill="none" />,
  // Two fists colliding.
  doubleImpact: (
    <g>
      <circle cx="38" cy="38" r="12" fill="#e0f2fe" />
      <circle cx="62" cy="38" r="12" fill="#e0f2fe" />
      <path d="M50 20 L50 56" stroke="#38bdf8" strokeWidth="2" />
    </g>
  ),
  // A row of ice spikes.
  glacialPunch: (
    <g fill="#a5f3fc" stroke="#0369a1" strokeWidth="1">
      {[20, 35, 50, 65, 80].map((x) => (
        <path key={x} d={`M${x - 5} 60 L${x} 22 L${x + 5} 60 Z`} />
      ))}
    </g>
  ),
  // A wall of snow rushing right.
  avalanche: <path d="M10 60 Q30 20 60 30 Q80 36 92 60 Z" fill="#f0f9ff" stroke="#94a3b8" strokeWidth="1.5" />,
  // A wolf's head over ice.
  glacialHunt: (
    <g>
      <path d="M30 50 L40 20 L50 34 L60 20 L70 50 L50 62 Z" fill="#e0f2fe" stroke="#0c4a6e" strokeWidth="1.5" />
      <circle cx="44" cy="40" r="2" fill="#38bdf8" />
      <circle cx="56" cy="40" r="2" fill="#38bdf8" />
    </g>
  ),
};
