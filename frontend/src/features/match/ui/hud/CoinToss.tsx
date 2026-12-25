import type { ReactNode } from "react";
import { Club, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

/** The Jester's coin: spinning in the air onto the side it lands on, then lying there. */
export function CoinToss({ heads, landed }: { heads: boolean; landed: boolean }) {
  return (
    <div className="mb-4 size-28 perspective-midrange" aria-hidden>
      <div
        className={cn(
          "relative size-full transform-3d",
          !landed && (heads ? "animate-coin-heads" : "animate-coin-tails"),
        )}
        style={landed ? { transform: heads ? "rotateY(0deg)" : "rotateY(180deg)" } : undefined}
      >
        <Side className="from-amber-200 via-amber-400 to-amber-700 text-amber-900 ring-amber-100">
          <Crown className="size-14" strokeWidth={2.5} />
        </Side>
        <Side className="rotate-y-180 from-rose-400 via-rose-700 to-rose-950 text-rose-100 ring-rose-300">
          <Club className="size-14" strokeWidth={2.5} />
        </Side>
      </div>
    </div>
  );
}

function Side({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div
      className={`absolute inset-0 grid place-items-center rounded-full bg-gradient-to-br shadow-[0_0_35px_rgba(251,191,36,0.6)] ring-4 ring-inset backface-hidden ${className}`}
    >
      {children}
    </div>
  );
}
