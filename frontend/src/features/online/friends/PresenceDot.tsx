import { cn } from "@/lib/utils";
import type { Presence } from "./api";

const LOOK: Readonly<{ [presence in Presence]: { label: string; dot: string } }> = {
  online: { label: "online", dot: "bg-emerald-400" },
  playing: { label: "jogando", dot: "bg-amber-300" },
  offline: { label: "offline", dot: "bg-zinc-600" },
};

export function PresenceDot({ presence }: { presence: Presence }) {
  const { label, dot } = LOOK[presence];
  return (
    <span className="flex items-center gap-1.5 text-xs text-zinc-300">
      <span aria-hidden className={cn("size-2 rounded-full", dot)} /> {label}
    </span>
  );
}
