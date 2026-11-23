import type { ReactNode } from "react";

type SeraphielCard =
  | "swiftPrayer"
  | "graceFlight"
  | "firmamentPortal"
  | "holyPillar"
  | "seraphJudgment"
  | "darkRite"
  | "celestialDesecration"
  | "abyssRift"
  | "ashAura"
  | "apocalypseFall";

const wings = (color: string) => <path d="M50 40 Q30 20 12 26 Q28 34 50 44 Q72 34 88 26 Q70 20 50 40 Z" fill={color} />;

/** Seraphiel's two decks, drawn only if the painted card fails to load. */
export const seraphielArt: Record<SeraphielCard, ReactNode> = {
  swiftPrayer: (
    <g>
      {wings("#fef9c3")}
      <circle cx="50" cy="50" r="6" fill="#fde047" />
    </g>
  ),
  graceFlight: wings("#fde68a"),
  firmamentPortal: <ellipse cx="50" cy="38" rx="18" ry="26" fill="none" stroke="#fde047" strokeWidth="3" />,
  holyPillar: <rect x="44" y="8" width="12" height="56" fill="#fef3c7" opacity="0.9" />,
  seraphJudgment: (
    <g>
      {wings("#fde047")}
      <path d="M40 58 L45 50 L50 56 L55 50 L60 58 Z" fill="#facc15" />
    </g>
  ),
  darkRite: <circle cx="50" cy="40" r="16" fill="none" stroke="#dc2626" strokeWidth="2" />,
  celestialDesecration: <rect x="38" y="20" width="24" height="34" fill="#fbbf24" stroke="#7f1d1d" strokeWidth="3" />,
  abyssRift: <path d="M30 60 L46 30 L54 40 L70 20" stroke="#ef4444" strokeWidth="4" fill="none" />,
  ashAura: <circle cx="50" cy="40" r="22" fill="#57534e" opacity="0.7" />,
  apocalypseFall: (
    <g>
      {wings("#1c1917")}
      <circle cx="50" cy="56" r="8" fill="#dc2626" />
    </g>
  ),
};
