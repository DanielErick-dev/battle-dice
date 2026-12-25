import type { CSSProperties } from "react";
import type { RouletteColour } from "@/game/domain/characters/jester/types";
import { cn } from "@/lib/utils";

const POCKETS = 16;
const POCKET_DEG = 360 / POCKETS;
/** Red and black by turns, starting at the top. */
const RING = Array.from({ length: POCKETS }, (_, index) => {
  const colour = index % 2 === 0 ? "#b91c1c" : "#18181b";
  return `${colour} ${index * POCKET_DEG}deg ${(index + 1) * POCKET_DEG}deg`;
}).join(", ");

/** The Jester's roulette: the ball runs against the wheel and settles on the colour that came up. */
export function RouletteWheel({ colour, won, landed }: { colour: RouletteColour; won: boolean; landed: boolean }) {
  const red = won === (colour === "red");
  // The middle of the first pocket of that colour, once the wheel has come full circle.
  const pocket = `${(red ? 0 : POCKET_DEG) + POCKET_DEG / 2}deg`;
  return (
    <div
      className="relative mb-4 size-44 rounded-full bg-gradient-to-br from-amber-200 via-amber-600 to-amber-950 p-2.5 shadow-[0_0_45px_rgba(251,191,36,0.55)]"
      style={{ "--pocket": pocket } as CSSProperties}
      aria-hidden
    >
      <div
        className={cn("relative size-full rounded-full ring-2 ring-amber-300", !landed && "animate-roulette-wheel")}
        style={{ backgroundImage: `conic-gradient(${RING})` }}
      >
        <div className="absolute inset-[26%] rounded-full bg-gradient-to-br from-amber-100 via-amber-500 to-amber-900 ring-2 ring-amber-200/80" />
        <div className="absolute inset-x-[47%] inset-y-[14%] rounded-full bg-amber-200/70" />
        <div className="absolute inset-x-[14%] inset-y-[47%] rounded-full bg-amber-200/70" />
      </div>
      <div
        className={cn("absolute inset-5", !landed && "animate-roulette-ball")}
        style={landed ? { transform: "rotate(var(--pocket))" } : undefined}
      >
        <div className="mx-auto size-3.5 rounded-full bg-white shadow-[0_0_12px_white]" />
      </div>
    </div>
  );
}
