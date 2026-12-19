/** Class names shared by the account and online forms. */
export const FORM = {
  card: "rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10",
  heading: "text-xs font-bold tracking-[0.3em] text-zinc-400 uppercase",
  label: "text-sm font-bold text-zinc-200",
  input:
    "h-12 w-full rounded-xl bg-white/[0.06] px-4 text-base text-white ring-1 ring-white/15 outline-none placeholder:text-zinc-500 focus:ring-2 focus:ring-orange-400",
  primary:
    "flex h-12 items-center justify-center gap-2 rounded-xl bg-orange-700 px-6 text-sm font-black tracking-wider text-white uppercase transition enabled:hover:bg-orange-600 enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40",
  secondary:
    "flex h-12 items-center justify-center gap-2 rounded-xl bg-white/5 px-6 text-sm font-bold tracking-wider text-zinc-200 uppercase ring-1 ring-white/15 transition enabled:hover:bg-white/10 enabled:hover:text-white disabled:cursor-not-allowed disabled:opacity-40",
  error: "rounded-xl bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200 ring-1 ring-red-400/30",
} as const;
