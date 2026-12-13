import { useId, type ReactNode } from "react";
import { hashString, hexToUnit, mulberry32 } from "./sceneMath";

interface ArcaneSceneProps {
  /** Seeds the smoke and motes, so each card keeps its own look. */
  seed: string;
  from: string;
  to: string;
  children: ReactNode;
}

const RUNE_STROKES = [
  "M-1.5 -2 L1.5 2 M1.5 -2 L-1.5 2",
  "M0 -2 V2 M-1.5 -1 L1.5 -1",
  "M-1.5 2 L0 -2 L1.5 2",
  "M-1.5 -2 H1.5 L-1.5 2 H1.5",
];

/** A drawn card's emblem set in a painted-looking spell scene: smoke, light rays, a rune circle, motes and a vignette. */
export function ArcaneScene({ seed, from, to, children }: ArcaneSceneProps) {
  // React ids carry characters that break url(#…) references.
  const id = `arc${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const random = mulberry32(hashString(seed));
  const [r, g, b] = hexToUnit(from);
  const motes = Array.from({ length: 12 }, () => ({
    x: 6 + random() * 88,
    y: 6 + random() * 56,
    r: 0.3 + random() * 0.7,
  }));
  const runeTurn = random() * 45;

  return (
    <g>
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="42%" r="75%">
          <stop offset="0" stopColor={from} stopOpacity="0.55" />
          <stop offset="0.55" stopColor={to} />
          <stop offset="1" stopColor="#050308" />
        </radialGradient>
        <filter id={`${id}-smoke`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03 0.07" numOctaves="3" seed={hashString(seed) % 997} />
          <feColorMatrix type="matrix" values={`0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 1.6 0 0 0 -0.62`} />
        </filter>
        <linearGradient id={`${id}-ray`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbeb" stopOpacity="0.32" />
          <stop offset="1" stopColor="#fffbeb" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-vignette`} cx="50%" cy="45%" r="70%">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.8" />
        </radialGradient>
        <filter id={`${id}-emblem`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="halo" />
          <feFlood floodColor={from} floodOpacity="0.95" />
          <feComposite in2="halo" operator="in" result="glow" />
          <feMorphology in="SourceAlpha" operator="dilate" radius="0.6" result="thick" />
          <feFlood floodColor="#0b0610" floodOpacity="0.85" />
          <feComposite in2="thick" operator="in" result="ink" />
          <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="volume" />
          <feDiffuseLighting in="volume" surfaceScale="5" diffuseConstant="1.25" lightingColor="#ffffff" result="shade">
            <feDistantLight azimuth="235" elevation="48" />
          </feDiffuseLighting>
          <feComposite
            in="SourceGraphic"
            in2="shade"
            operator="arithmetic"
            k1="1.05"
            k2="0"
            k3="0"
            k4="0"
            result="painted"
          />
          <feGaussianBlur in="SourceAlpha" stdDeviation="0.9" result="bump" />
          <feSpecularLighting
            in="bump"
            surfaceScale="2.5"
            specularConstant="0.8"
            specularExponent="16"
            lightingColor="#fff7e0"
            result="shine"
          >
            <fePointLight x="30" y="-30" z="70" />
          </feSpecularLighting>
          <feComposite in="shine" in2="SourceAlpha" operator="in" result="shineIn" />
          <feComposite in="painted" in2="shineIn" operator="arithmetic" k1="0" k2="1" k3="0.5" k4="0" result="lit" />
          <feComposite in="lit" in2="SourceAlpha" operator="in" result="litIn" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="ink" />
            <feMergeNode in="litIn" />
          </feMerge>
        </filter>
      </defs>

      <rect width="100" height="70" fill={`url(#${id}-bg)`} />
      <rect width="100" height="70" filter={`url(#${id}-smoke)`} opacity="0.75" />
      <g fill={`url(#${id}-ray)`}>
        <polygon points="44,-2 50,-2 34,70 18,70" />
        <polygon points="52,-2 56,-2 62,70 50,70" />
        <polygon points="58,-2 62,-2 86,70 74,70" />
      </g>
      <ellipse cx="50" cy="63" rx="34" ry="5" fill="#000" opacity="0.45" />
      <ellipse cx="50" cy="62" rx="22" ry="2.6" fill={from} opacity="0.35" />

      <g transform={`rotate(${runeTurn} 50 35)`} fill="none" stroke={from} strokeOpacity="0.55">
        <circle cx="50" cy="35" r="30" strokeWidth="0.6" />
        <circle cx="50" cy="35" r="27" strokeWidth="0.4" strokeDasharray="1 2.2" />
        {Array.from({ length: 8 }, (_, i) => {
          const angle = (i / 8) * Math.PI * 2;
          const x = 50 + Math.cos(angle) * 28.5;
          const y = 35 + Math.sin(angle) * 28.5;
          return (
            <path
              key={i}
              d={RUNE_STROKES[i % RUNE_STROKES.length]}
              transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(0.7)`}
              strokeWidth="0.7"
              strokeOpacity="0.8"
            />
          );
        })}
      </g>

      <g filter={`url(#${id}-emblem)`} transform="translate(8 5) scale(0.84)">
        {children}
      </g>

      <g fill="#fffbeb">
        {motes.map((mote, i) => (
          <circle key={i} cx={mote.x.toFixed(2)} cy={mote.y.toFixed(2)} r={mote.r.toFixed(2)} opacity="0.55" />
        ))}
      </g>
      <rect width="100" height="70" fill={`url(#${id}-vignette)`} />
    </g>
  );
}
