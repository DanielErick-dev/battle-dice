import type { ReactNode } from "react";

/** A card still shut by level: dimmed under golden chains, with the level that opens it on the padlock. */
export function LockedCard({ opensAt, children }: { opensAt: number | null; children: ReactNode }) {
  if (opensAt === null) return children;
  return (
    <div className="relative isolate overflow-hidden rounded-xl">
      <div className="brightness-[0.42] saturate-[0.35] transition duration-300 group-hover:brightness-[0.6] group-hover:saturate-[0.6]">
        {children}
      </div>
      <Chains />
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="flex w-[58%] flex-col items-center">
          <span
            aria-hidden
            className="absolute aspect-square w-[70%] animate-pulse rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.55),transparent_68%)] motion-reduce:animate-none"
          />
          <Padlock />
          <span className="relative -mt-[6%] rounded-full bg-gradient-to-b from-amber-200 to-amber-500 px-3 py-1 text-[11px] leading-none font-black tracking-wider whitespace-nowrap text-zinc-950 uppercase shadow-lg ring-1 shadow-black/70 ring-amber-100">
            Nível {opensAt}
          </span>
        </div>
      </div>
    </div>
  );
}

const LINKS = Array.from({ length: 15 }, (_, i) => i * 13);

/** Two runs of links crossing behind the padlock. */
function Chains() {
  return (
    <svg
      viewBox="0 0 100 140"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]"
      aria-hidden
    >
      {[
        [0, 0, 54.5],
        [100, 0, 125.5],
      ].map(([x, y, angle]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${angle})`} fill="none">
          {LINKS.map((at, i) =>
            i % 2 === 0 ? (
              <rect key={at} x={at - 2} y="-3.4" width="15" height="6.8" rx="3.4" stroke="#fbbf24" strokeWidth="2" />
            ) : (
              <path key={at} d={`M${at - 1} 0 h13`} stroke="#b45309" strokeWidth="2.6" strokeLinecap="round" />
            ),
          )}
        </g>
      ))}
    </svg>
  );
}

function Padlock() {
  return (
    <svg viewBox="0 0 64 74" className="relative w-[62%] drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]" aria-hidden>
      <defs>
        <linearGradient id="lock-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fef3c7" />
          <stop offset="0.35" stopColor="#fbbf24" />
          <stop offset="0.7" stopColor="#b45309" />
          <stop offset="1" stopColor="#fcd34d" />
        </linearGradient>
        <linearGradient id="lock-shackle" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f8fafc" />
          <stop offset="0.5" stopColor="#94a3b8" />
          <stop offset="1" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      <path
        d="M17 34 V21 a15 15 0 0 1 30 0 V34"
        fill="none"
        stroke="url(#lock-shackle)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <rect x="6" y="30" width="52" height="40" rx="9" fill="url(#lock-body)" stroke="#78350f" strokeWidth="1.5" />
      <rect x="10" y="34" width="44" height="32" rx="6" fill="none" stroke="#fffbeb" strokeOpacity="0.6" />
      <circle cx="32" cy="46" r="5.5" fill="#1c0a03" />
      <path d="M30 47 L28 59 H36 L34 47 Z" fill="#1c0a03" />
    </svg>
  );
}
