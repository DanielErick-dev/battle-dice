const BLOOD = "#ef4444";
const BONE = "#fecaca";

/** Morwen's beasts, her shapes and the moon. */
export const morwenArt = {
  // Two fingers at the lips and the sound running out into the dark, where eyes open.
  whistle: (
    <g>
      <path d="M8 62 Q18 34 30 34 Q40 36 38 46 L30 50 L32 62 Z" fill="#1c0a0a" stroke={BLOOD} strokeWidth="1" />
      {[0, 1, 2].map((ring) => (
        <path
          key={ring}
          d={`M${44 + ring * 8} ${36 - ring * 4} Q${50 + ring * 9} 44 ${44 + ring * 8} ${52 + ring * 4}`}
          fill="none"
          stroke={BONE}
          strokeWidth="1.6"
          opacity={0.9 - ring * 0.25}
        />
      ))}
      {[
        [76, 20],
        [84, 42],
        [74, 58],
      ].map(([x = 0, y = 0]) => (
        <g key={y} fill={BLOOD}>
          <ellipse cx={x} cy={y} rx="2.2" ry="1.1" />
          <ellipse cx={x + 7} cy={y} rx="2.2" ry="1.1" />
        </g>
      ))}
    </g>
  ),
  // One wolf's head tearing out of another's.
  preyScent: (
    <g>
      <path d="M12 60 L20 26 L28 36 L40 24 L44 42 L60 50 L46 60 Z" fill="#292524" stroke="#0c0a09" />
      <path d="M36 62 L44 22 L54 34 L66 18 L70 38 L90 48 L72 58 Z" fill="#450a0a" stroke={BLOOD} strokeWidth="1" />
      <circle cx="62" cy="38" r="2.4" fill={BLOOD} />
      <circle cx="35" cy="42" r="1.8" fill={BLOOD} />
      <path d="M72 52 L75 57 L78 51 L81 55 L84 50" fill="none" stroke={BONE} strokeWidth="1.4" />
    </g>
  ),
  // Her silhouette growing ears, legs and claws of three beasts.
  metamorphosis: (
    <g>
      <path d="M50 12 L43 22 L40 58 L60 58 L57 22 Z" fill="#1c0a0a" stroke={BLOOD} strokeWidth="1" />
      <path d="M43 20 L38 8 L48 15 M57 20 L62 8 L52 15" fill="#1c0a0a" stroke={BLOOD} strokeWidth="1" />
      {[-1, 1].map((side) =>
        [28, 36, 44].map((y, index) => (
          <path
            key={`${side}${y}`}
            d={`M${50 + side * 8} ${y} L${50 + side * (24 + index * 3)} ${y - 10 + index * 4} L${50 + side * (34 + index * 2)} ${y + 14}`}
            fill="none"
            stroke="#7f1d1d"
            strokeWidth="2.2"
          />
        )),
      )}
      <circle cx="47" cy="24" r="1.5" fill={BLOOD} />
      <circle cx="53" cy="24" r="1.5" fill={BLOOD} />
    </g>
  ),
  // Eggs in a nest of thread, one hatching red eyes.
  brood: (
    <g>
      <path d="M14 52 Q50 74 86 52 Q50 62 14 52 Z" fill="#292524" stroke={BONE} strokeWidth="0.8" />
      {[30, 50, 70].map((x, index) => (
        <g key={x}>
          <ellipse cx={x} cy={44 - (index % 2) * 5} rx="10" ry="14" fill="#7f1d1d" stroke={BONE} strokeWidth="0.8" />
          <circle cx={x - 3} cy={42 - (index % 2) * 5} r="1.6" fill={BLOOD} />
          <circle cx={x + 3} cy={42 - (index % 2) * 5} r="1.6" fill={BLOOD} />
        </g>
      ))}
    </g>
  ),
  // The red moon over a howling ridge.
  crimsonMoon: (
    <g>
      <circle cx="50" cy="28" r="20" fill="#dc2626" />
      <circle cx="44" cy="24" r="4" fill="#991b1b" opacity="0.7" />
      <circle cx="57" cy="34" r="5.5" fill="#991b1b" opacity="0.6" />
      <path d="M0 70 L0 58 L24 50 L36 54 L42 40 L46 46 L52 38 L50 52 L66 56 L100 48 L100 70 Z" fill="#0c0a09" />
    </g>
  ),
};
