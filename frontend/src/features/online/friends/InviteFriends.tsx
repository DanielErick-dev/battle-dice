"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { useSession } from "@/features/account/session";
import { FORM } from "@/features/account/ui/formStyles";
import { useRequest } from "@/features/account/useRequest";
import { useLoad } from "../useLoad";
import { friendsApi, FRIENDS_POLL_MS } from "./api";
import { PresenceDot } from "./PresenceDot";

/** In the lobby: the friends who are around and not in the room yet, one click from being called. */
export function InviteFriends({ code, seated }: { code: string; seated: readonly (string | null)[] }) {
  const state = useSession();
  if (state.kind !== "in" || state.user.is_guest) return null;
  return <AroundNow code={code} seated={seated} />;
}

function AroundNow({ code, seated }: { code: string; seated: readonly (string | null)[] }) {
  const { data } = useLoad(friendsApi.all, FRIENDS_POLL_MS);
  const [called, setCalled] = useState<readonly string[]>([]);
  const { busy, error, run } = useRequest();
  const around = data?.friends.filter(({ id, presence }) => presence !== "offline" && !seated.includes(id)) ?? [];
  if (around.length === 0) return null;
  const invite = (id: string) =>
    void run(() => friendsApi.invite(code, id)).then((sent) => sent && setCalled((before) => [...before, id]));
  return (
    <div role="group" aria-label="Chamar amigos" className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-zinc-400">Amigos por aqui:</span>
      {around.map(({ id, name, presence }) => (
        <button
          key={id}
          type="button"
          disabled={busy || called.includes(id)}
          onClick={() => invite(id)}
          className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-bold ring-1 ring-white/15 hover:bg-white/10 disabled:opacity-60"
        >
          <Send className="size-3.5 text-amber-300" />{" "}
          {called.includes(id) ? `Convite enviado a ${name}` : `Chamar ${name}`}
          <PresenceDot presence={presence} />
        </button>
      ))}
      {error && (
        <p role="alert" className={FORM.error}>
          {error}
        </p>
      )}
    </div>
  );
}
