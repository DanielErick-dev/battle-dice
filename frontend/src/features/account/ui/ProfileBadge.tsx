"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useSession } from "../session";

/** Who is playing on this browser, leading to their profile; logged out, the way in. `compact`: only the face on a phone. */
export function ProfileBadge({ compact = false, className }: { compact?: boolean; className?: string }) {
  const state = useSession();
  const user = state.kind === "in" ? state.user : null;
  const title = user?.name ?? (state.kind === "out" ? "Entrar" : "Perfil");
  const hint = !user ? "Conta e histórico" : user.is_guest ? "Convidado · Ver perfil" : "Ver perfil";
  return (
    <Link
      href="/perfil"
      aria-label={user ? `Perfil de ${user.name}${user.is_guest ? " (convidado)" : ""}` : title}
      className={cn(
        "group flex h-11 w-fit items-center rounded-full bg-black/70 p-1 text-left ring-1 ring-white/15 backdrop-blur-sm transition hover:bg-black/50 hover:ring-amber-300/50 active:scale-[0.98]",
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-orange-700 to-violet-800 text-base font-black text-white uppercase ring-2 ring-amber-300/60 transition group-hover:ring-amber-300"
      >
        {user ? [...user.name][0] : <UserRound className="size-5" />}
      </span>
      <span className={cn("flex min-w-0 flex-col pr-4 pl-3", compact && "max-sm:hidden")}>
        <span className="max-w-40 truncate text-sm leading-tight font-bold text-white">{title}</span>
        <span className="text-xs leading-tight text-zinc-300">{hint}</span>
      </span>
    </Link>
  );
}
