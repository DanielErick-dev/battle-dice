import { FastForward } from "lucide-react";

/** Over the dice panel while an ability plays out at its own pace: fast-forwards the rest of it. */
export function SkipButton({ onSkip }: { onSkip: () => void }) {
  return (
    <button
      type="button"
      onClick={onSkip}
      title="Acelera o resto desta animação"
      className="animate-in fade-in slide-in-from-bottom-2 absolute -top-12 right-0 flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[11px] font-bold tracking-wider text-zinc-200 uppercase ring-1 ring-white/15 duration-300 hover:bg-black/85 hover:text-white"
    >
      <FastForward className="size-3.5" /> Pular
    </button>
  );
}
