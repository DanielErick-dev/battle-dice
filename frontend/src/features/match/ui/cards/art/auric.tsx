import type { ReactNode } from "react";

type AuricCard = "purifyingUndertow" | "reverseCurrent" | "currentTunnel" | "seaDragonDive" | "sunkenDeluge";

/** Auric's own, drawn only if the painted card fails to load. */
export const auricArt: Record<AuricCard, ReactNode> = {
  // A golden wave over three tiles.
  purifyingUndertow: (
    <g>
      <path d="M14 50 Q30 26 50 44 Q66 58 86 34" stroke="#fbbf24" strokeWidth="4" fill="none" />
      <path d="M20 60 H80" stroke="#22d3ee" strokeWidth="3" />
    </g>
  ),
  // A current curling back on itself.
  reverseCurrent: (
    <g>
      <path d="M80 30 Q40 20 30 40 Q24 56 50 54" stroke="#22d3ee" strokeWidth="4" fill="none" />
      <path d="M50 54 L44 48 M50 54 L44 60" stroke="#22d3ee" strokeWidth="3" />
    </g>
  ),
  // Two whirlpools joined under the water.
  currentTunnel: (
    <g>
      <circle cx="24" cy="44" r="10" fill="none" stroke="#67e8f9" strokeWidth="3" />
      <circle cx="76" cy="44" r="10" fill="none" stroke="#fbbf24" strokeWidth="3" />
      <path d="M34 50 Q50 64 66 50" stroke="#06b6d4" strokeWidth="2" strokeDasharray="3 3" fill="none" />
    </g>
  ),
  // A sea dragon arching out of the waves.
  seaDragonDive: (
    <g>
      <path d="M20 60 Q34 14 56 30 Q70 40 78 22" stroke="#2dd4bf" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M10 62 Q30 54 50 62 Q70 70 90 60" stroke="#e0f2fe" strokeWidth="2" fill="none" />
    </g>
  ),
  // A golden trident over a flood.
  sunkenDeluge: (
    <g>
      <path d="M50 12 V60 M40 18 V28 Q50 34 60 28 V18" stroke="#fde68a" strokeWidth="3" fill="none" />
      <path d="M10 56 Q30 46 50 56 Q70 66 90 54" stroke="#22d3ee" strokeWidth="4" fill="none" />
    </g>
  ),
};
