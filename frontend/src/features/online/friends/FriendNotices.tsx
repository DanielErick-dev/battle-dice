"use client";

import { Check, Swords, UserPlus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useSession } from "@/features/account/session";
import { useRequest } from "@/features/account/useRequest";
import { roomHref } from "../openRoom";
import { useLoad } from "../useLoad";
import { friendsApi } from "./api";

/** Screens without the friends panel, where a call would go unseen; a match or a room isn't interrupted. */
const QUIET_SCREENS = ["/", "/jogar", "/personagens", "/cartas", "/configuracoes"];

/** Slower than the panel's: still well inside the time a player counts as online. */
const NOTICE_POLL_MS = 15_000;

const ACTION =
  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold tracking-wider uppercase ring-1 ring-white/15 hover:bg-white/10 disabled:opacity-40";

/** Calls to a room and friendship requests, over any menu screen; being here also shows the player as online. */
export function FriendNotices() {
  const screen = usePathname();
  const state = useSession();
  if (!QUIET_SCREENS.includes(screen) || state.kind !== "in" || state.user.is_guest) return null;
  return <Notices key={state.user.id} />;
}

function Notices() {
  const { data, reload } = useLoad(friendsApi.all, NOTICE_POLL_MS);
  const { busy, run } = useRequest();
  /** Requests put off: they wait in the friends panel. */
  const [later, setLater] = useState<readonly string[]>([]);
  const act = (request: () => Promise<void>) => void run(request).then(() => reload());
  const received = data?.received.filter(({ id }) => !later.includes(id)) ?? [];
  if (!data || data.invites.length + received.length === 0) return null;
  return (
    <div
      role="status"
      aria-label="Avisos de amigos"
      className="fixed inset-x-0 top-4 z-50 mx-auto flex w-[calc(100%-2rem)] max-w-md flex-col gap-2"
    >
      {data.invites.map(({ code, from_name: from }) => (
        <Notice
          key={code}
          icon={<Swords className="size-4 text-orange-300" />}
          text={
            <>
              {from} chamou você para jogar <span className="font-mono tracking-widest text-amber-200">{code}</span>
            </>
          }
        >
          <Link href={roomHref(code)} className={`${ACTION} bg-orange-700`}>
            Entrar
          </Link>
          <button type="button" disabled={busy} onClick={() => act(() => friendsApi.dismiss(code))} className={ACTION}>
            Agora não
          </button>
        </Notice>
      ))}
      {received.map(({ id, name }) => (
        <Notice key={id} icon={<UserPlus className="size-4 text-emerald-300" />} text={`${name} quer ser seu amigo`}>
          <button type="button" disabled={busy} onClick={() => act(() => friendsApi.accept(id))} className={ACTION}>
            <Check className="size-3.5" /> Aceitar
          </button>
          <button type="button" onClick={() => setLater((before) => [...before, id])} className={ACTION}>
            Depois
          </button>
        </Notice>
      ))}
    </div>
  );
}

function Notice({ icon, text, children }: { icon: ReactNode; text: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#0d0b1e]/95 px-4 py-3 text-white shadow-2xl ring-1 ring-orange-400/50 backdrop-blur">
      {icon}
      <span className="min-w-40 flex-1 text-sm font-bold">{text}</span>
      {children}
    </div>
  );
}
