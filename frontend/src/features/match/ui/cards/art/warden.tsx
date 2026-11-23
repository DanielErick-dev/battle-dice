import type { ReactNode } from "react";

type WardenCard = "silentStep" | "ghostTrap" | "hollowClone" | "hollowMirror" | "facelessEclipse";

/** The Shadow Warden's own, drawn only if the painted card fails to load. */
export const wardenArt: Record<WardenCard, ReactNode> = {
  // A hooded figure fading into purple smoke.
  silentStep: (
    <g>
      <path d="M40 60 L46 24 Q50 16 54 24 L60 60 Z" fill="#1e1b2e" />
      <path d="M58 30 Q74 36 70 50 Q82 44 86 56" stroke="#a78bfa" strokeWidth="2" fill="none" opacity="0.6" />
    </g>
  ),
  // Two purple claw marks on the floor.
  ghostTrap: (
    <g>
      <ellipse cx="34" cy="48" rx="12" ry="5" fill="none" stroke="#a78bfa" strokeWidth="2" />
      <ellipse cx="66" cy="48" rx="12" ry="5" fill="none" stroke="#a78bfa" strokeWidth="2" />
      <path d="M30 46 L34 36 L38 46 M62 46 L66 36 L70 46" stroke="#c4b5fd" strokeWidth="1.5" fill="none" />
    </g>
  ),
  // A solid figure beside a hollow one.
  hollowClone: (
    <g>
      <path d="M28 60 L34 26 Q38 18 42 26 L48 60 Z" fill="#1e1b2e" />
      <path
        d="M54 60 L60 26 Q64 18 68 26 L74 60 Z"
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />
    </g>
  ),
  // A dark mirror with a ghostly reflection.
  hollowMirror: (
    <g>
      <ellipse cx="50" cy="36" rx="16" ry="24" fill="#0f0a1f" stroke="#7c3aed" strokeWidth="2" />
      <path d="M44 54 L48 28 Q50 22 52 28 L56 54 Z" fill="#a5b4fc" opacity="0.5" />
    </g>
  ),
  // A red eclipse over grasping shadows.
  facelessEclipse: (
    <g>
      <circle cx="50" cy="26" r="14" fill="#7f1d1d" />
      <circle cx="54" cy="24" r="12" fill="#020617" />
      <path d="M20 64 Q30 44 36 60 M64 60 Q70 44 80 64" stroke="#6d28d9" strokeWidth="3" fill="none" />
    </g>
  ),
};
