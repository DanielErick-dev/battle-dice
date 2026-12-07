import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ColorDot({ color }: { color: string }) {
  return (
    <span
      className="size-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }}
    />
  );
}

/** An on/off switch with its label and a line saying what it does. */
export function Toggle({
  on,
  onChange,
  icon,
  label,
  hint,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  icon: ReactNode;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex w-fit items-center gap-3 rounded-xl px-3 py-2 text-left ring-1 ring-white/10 hover:bg-white/[0.06]"
    >
      <span className={cn("relative h-5 w-9 rounded-full transition-colors", on ? "bg-amber-400" : "bg-white/15")}>
        <span
          className={cn(
            "absolute top-0.5 size-4 rounded-full bg-white transition-all",
            on ? "left-[1.125rem]" : "left-0.5",
          )}
        />
      </span>
      <span className="flex flex-col">
        <span className="flex items-center gap-1.5 text-sm font-bold">
          {icon} {label}
        </span>
        <span className="text-xs text-zinc-400">{hint}</span>
      </span>
    </button>
  );
}
