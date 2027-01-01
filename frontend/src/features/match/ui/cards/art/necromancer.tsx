const SOUL = "#2dd4bf";
const BONE = "#e7dfc4";
const ROT = "#a3b83a";

const skull = (x: number, y: number, size: number) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-8 2 Q-9 -9 0 -9 Q9 -9 8 2 L5 4 L5 9 L-5 9 L-5 4 Z" fill={BONE} stroke="#1c1917" strokeWidth="0.8" />
    <circle cx="-3.4" cy="0" r="2.3" fill="#0a0f0d" />
    <circle cx="3.4" cy="0" r="2.3" fill="#0a0f0d" />
    <circle cx="-3.4" cy="0" r="0.9" fill={SOUL} />
    <circle cx="3.4" cy="0" r="0.9" fill={SOUL} />
  </g>
);

/** A hand of bone reaching up from (x, y). */
const hand = (x: number, y: number, size: number, lean = 0) => (
  <g transform={`translate(${x} ${y}) rotate(${lean}) scale(${size})`} stroke={BONE} strokeLinecap="round" fill="none">
    <path d="M-2 0 L-2 -16 M2 0 L2 -16" strokeWidth="2.4" />
    {[-7, -3.5, 0, 3.5].map((dx, index) => (
      <path key={dx} d={`M${dx * 0.5} -17 L${dx} ${-25 - (index % 2) * 2} L${dx * 0.6 + 2} -31`} strokeWidth="1.8" />
    ))}
    <path d="M4 -17 L10 -21 L9 -26" strokeWidth="1.8" />
  </g>
);

/** The Necromancer's dead, his Plague and the night they all wake in. */
export const necromancerArt = {
  // A skull breathing out a rolling green cloud.
  plagueBreath: (
    <g>
      {[
        [56, 34, 15],
        [72, 44, 13],
        [84, 30, 11],
        [66, 22, 9],
      ].map(([x = 0, y = 0, r = 0]) => (
        <circle key={x} cx={x} cy={y} r={r} fill={ROT} opacity="0.32" />
      ))}
      <path d="M36 42 Q52 30 66 40 T94 34" fill="none" stroke={ROT} strokeWidth="2" opacity="0.8" />
      {skull(24, 36, 1.8)}
    </g>
  ),
  // One body falling to bones while the other gets up, the soul crossing between them.
  bodySwap: (
    <g>
      {skull(22, 52, 0.9)}
      <path d="M8 62 L30 60 M12 56 L34 64" stroke={BONE} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 42 Q50 4 76 24" fill="none" stroke={SOUL} strokeWidth="3" strokeDasharray="7 3" opacity="0.9" />
      {skull(78, 30, 1)}
      <path d="M78 40 L78 54 M68 44 L88 44 M70 49 L86 49 M78 54 L72 66 M78 54 L84 66" stroke={BONE} strokeWidth="2.2" />
    </g>
  ),
  // Hands bursting out of the ground round someone's legs.
  graveHands: (
    <g>
      <path d="M4 58 Q28 50 50 56 T96 56 L96 70 L4 70 Z" fill="#1c1917" />
      <path d="M44 12 L40 56 M56 12 L60 56" stroke="#0f2e2a" strokeWidth="9" strokeLinecap="round" />
      {hand(26, 62, 1, 14)}
      {hand(74, 62, 1, -14)}
      {hand(50, 66, 0.8)}
      <path d="M14 62 L24 58 L32 64 M66 64 L78 58 L88 62" fill="none" stroke={SOUL} strokeWidth="1.4" />
    </g>
  ),
  // The horned giant, arms to the ground, with him on its shoulder.
  boneColossus: (
    <g>
      <path
        d="M26 64 L22 34 Q34 18 50 20 Q66 18 78 34 L74 64"
        fill="none"
        stroke={BONE}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M38 30 L62 30 M36 37 L64 37 M39 44 L61 44" stroke={BONE} strokeWidth="3" />
      <path d="M44 48 L40 66 M56 48 L60 66" stroke={BONE} strokeWidth="6" strokeLinecap="round" />
      {skull(50, 20, 1.3)}
      <path
        d="M39 14 Q26 10 28 24 M61 14 Q74 10 72 24"
        fill="none"
        stroke="#a8a29e"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M74 6 L69 20 L81 20 Z" fill="#0f766e" stroke={SOUL} strokeWidth="0.8" />
    </g>
  ),
  // A rank of the dead running under a sick moon.
  nightOfTheDead: (
    <g>
      <circle cx="50" cy="24" r="17" fill="#99f6e4" opacity="0.5" />
      <circle cx="50" cy="24" r="12" fill="#ccfbf1" opacity="0.7" />
      <path d="M0 60 Q25 52 50 58 T100 56 L100 70 L0 70 Z" fill="#042f2e" />
      {[16, 38, 62, 84].map((x, index) => (
        <g key={x}>
          {skull(x, 38 + (index % 2) * 5, 0.8)}
          <path
            d={`M${x} ${46 + (index % 2) * 5} L${x - 2} 56 L${x - 9} 66 M${x - 2} 56 L${x + 7} 64 M${x} 49 L${x + 10} 45`}
            fill="none"
            stroke={BONE}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  ),
};
