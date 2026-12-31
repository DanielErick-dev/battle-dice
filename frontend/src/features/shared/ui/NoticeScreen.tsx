import Link from "next/link";
import type { ReactNode } from "react";
import { MenuBackdrop } from "@/features/shared/ui/MenuShell";

/** A full-screen message over the menu's night sky, with its way out (error, missing page, no WebGL). */
export function NoticeScreen({
  title,
  children,
  actions,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <main className="relative grid min-h-dvh w-full place-items-center overflow-hidden bg-[#05060b] px-6 text-white">
      <MenuBackdrop />
      <div className="relative flex max-w-md flex-col items-center gap-5 text-center">
        <h1 className="text-2xl font-black tracking-[0.15em] uppercase sm:text-3xl">{title}</h1>
        <div className="text-sm leading-relaxed text-zinc-300">{children}</div>
        <div className="flex flex-wrap justify-center gap-3">
          {actions}
          <Link
            href="/"
            className="rounded-xl bg-white/5 px-5 py-2.5 text-sm font-bold tracking-wide uppercase ring-1 ring-white/10 transition-colors hover:bg-white/10"
          >
            Voltar ao menu
          </Link>
        </div>
      </div>
    </main>
  );
}
