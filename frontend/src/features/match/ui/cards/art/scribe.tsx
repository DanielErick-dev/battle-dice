import type { ReactNode } from "react";

type ScribeCard =
  "selfFlagellation" | "bloodAndAshSeals" | "tamperedClause" | "cursedHandSpasm" | "livingGrimoire" | "sealedScroll";

/** The Flesh Scribe's own and his Sealed Scroll, drawn only if no painted card loads. */
export const scribeArt: Record<ScribeCard, ReactNode> = {
  // A quill dripping blood.
  selfFlagellation: (
    <g>
      <path d="M30 60 L66 16 L70 20 L36 62 Z" fill="#e7e5e4" />
      <path d="M36 62 Q34 68 38 70 Q42 66 36 62 Z" fill="#b91c1c" />
    </g>
  ),
  // Two identical circles, one red and one grey.
  bloodAndAshSeals: (
    <g>
      <circle cx="32" cy="40" r="14" fill="none" stroke="#e11d48" strokeWidth="3" />
      <circle cx="68" cy="40" r="14" fill="none" stroke="#a8a29e" strokeWidth="3" />
    </g>
  ),
  // A scroll with a spiral sigil.
  tamperedClause: (
    <g>
      <rect x="30" y="14" width="40" height="44" rx="3" fill="#e7e5e4" />
      <path d="M50 36 m-8 0 a8 8 0 1 0 16 0 a5 5 0 1 0 -10 0" stroke="#e11d48" strokeWidth="2" fill="none" />
    </g>
  ),
  // A hand tied with red strings.
  cursedHandSpasm: (
    <g>
      <path
        d="M40 60 L40 30 M46 60 L46 24 M52 60 L52 26 M58 60 L58 32"
        stroke="#fde68a"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M20 20 Q40 40 60 36 Q76 30 86 46" stroke="#dc2626" strokeWidth="1.5" fill="none" />
    </g>
  ),
  // An open book with an eye.
  livingGrimoire: (
    <g>
      <path d="M18 24 L50 30 L82 24 L82 60 L50 66 L18 60 Z" fill="#7c2d12" />
      <ellipse cx="50" cy="44" rx="10" ry="6" fill="#fef3c7" />
      <circle cx="50" cy="44" r="3" fill="#7f1d1d" />
    </g>
  ),
  // A rolled scroll sealed with wax.
  sealedScroll: (
    <g>
      <rect x="24" y="28" width="52" height="16" rx="8" fill="#e7e5e4" />
      <circle cx="50" cy="48" r="7" fill="#9f1239" />
    </g>
  ),
};
