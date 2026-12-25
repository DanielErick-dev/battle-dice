import type { ReactNode } from "react";

/** Hell's gift and the cards opened by level. */
export const rewardArt: Record<"lastHope" | "shootingStar" | "answeredPrayer" | "goldenHourglass", ReactNode> = {
  // An open hand reaching up out of the flames for a mote of light.
  lastHope: (
    <g>
      <path d="M40 0 L60 0 L68 40 L32 40 Z" fill="#fffbeb" opacity="0.35" />
      <circle cx="50" cy="16" r="10" fill="#fde68a" opacity="0.5" />
      <circle cx="50" cy="16" r="5" fill="#ffffff" />
      <path
        d="M44 70 L43 50 Q38 44 37 36 Q40 35 43 41 L42 27 Q45 25 46.5 28 L47.5 38 L49 24 Q52 22 53 25 L53 38 L56 27 Q59 26 59.5 29 L57 42 Q60 38 63 39 Q61 48 56 53 L57 70 Z"
        fill="#fed7aa"
        stroke="#7c2d12"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {[12, 28, 72, 88].map((x, i) => (
        <path
          key={x}
          d={`M${x - 9} 70 Q${x - 8} 56 ${x} ${46 + (i % 2) * 6} Q${x + 9} 58 ${x + 9} 70 Z`}
          fill={i % 2 ? "#f97316" : "#dc2626"}
          opacity="0.9"
        />
      ))}
    </g>
  ),
  // A star falling down the sky, its tail behind it.
  shootingStar: (
    <g>
      <path d="M6 4 L62 38 L56 46 Z" fill="#c7d2fe" opacity="0.45" />
      <path d="M20 4 L64 40 L60 44 Z" fill="#ffffff" opacity="0.65" />
      <polygon
        points="66,28 70,39 82,39 73,46 77,58 66,51 55,58 59,46 50,39 62,39"
        fill="#fef08a"
        stroke="#ffffff"
        strokeWidth="1.5"
      />
      {[
        [84, 12],
        [92, 28],
        [30, 52],
        [14, 40],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1.2" fill="#e0e7ff" />
      ))}
    </g>
  ),
  // Hands joined in prayer under a ray that answers them.
  answeredPrayer: (
    <g>
      <path d="M44 0 L56 0 L74 70 L26 70 Z" fill="#fffbeb" opacity="0.3" />
      <path d="M49 18 Q41 34 38 48 L34 66 L48 66 L49.4 50 Z" fill="#fde68a" stroke="#92400e" strokeWidth="1.2" />
      <path d="M51 18 Q59 34 62 48 L66 66 L52 66 L50.6 50 Z" fill="#fef3c7" stroke="#92400e" strokeWidth="1.2" />
      <ellipse cx="50" cy="11" rx="13" ry="3.6" fill="none" stroke="#ffffff" strokeWidth="2" />
    </g>
  ),
  // A golden hourglass, its sand running back up.
  goldenHourglass: (
    <g>
      <circle
        cx="50"
        cy="35"
        r="29"
        fill="none"
        stroke="#fde68a"
        strokeWidth="1.2"
        strokeDasharray="3 4"
        opacity="0.7"
      />
      <path
        d="M38 14 L62 14 Q62 28 52 35 Q62 42 62 56 L38 56 Q38 42 48 35 Q38 28 38 14 Z"
        fill="#dbeafe"
        fillOpacity="0.35"
        stroke="#fffbeb"
        strokeWidth="1.5"
      />
      <path d="M40 18 L60 18 Q59 27 50 33 Q41 27 40 18 Z" fill="#fbbf24" />
      <path d="M42 54 Q50 46 58 54 Z" fill="#f59e0b" />
      <path d="M50 33 L50 50" stroke="#fde68a" strokeWidth="1.4" />
      {[11, 55].map((y) => (
        <rect key={y} x="33" y={y} width="34" height="4.5" rx="2" fill="#f59e0b" stroke="#fef3c7" strokeWidth="0.8" />
      ))}
    </g>
  ),
};
