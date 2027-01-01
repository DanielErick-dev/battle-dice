"use client";

import { Send, UserPlus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useSession } from "@/features/account/session";
import { FORM } from "@/features/account/ui/formStyles";
import { useRequest } from "@/features/account/useRequest";
import type { RoomSeat } from "../api";
import { useLoad } from "../useLoad";
import { friendsApi, FRIENDS_POLL_MS } from "./api";
import { PresenceDot } from "./PresenceDot";

interface InviteFriendsProps {
  code: string;
  seats: readonly RoomSeat[];
  /** No seat left: nobody else can be called. */
  full: boolean;
}

/** In the lobby: the friends who are around, one click from being called, and whoever at the table isn't a friend yet. */
export function InviteFriends(props: InviteFriendsProps) {
  const state = useSession();
  if (state.kind !== "in" || state.user.is_guest) return null;
  return <AroundNow {...props} />;
}

function AroundNow({ code, seats, full }: InviteFriendsProps) {
  const { data, reload } = useLoad(friendsApi.all, FRIENDS_POLL_MS);
  const [called, setCalled] = useState<readonly string[]>([]);
  const { busy, error, run } = useRequest();
  if (!data) return null;
  const seated = seats.map((seat) => seat.user_id);
  const around = full ? [] : data.friends.filter(({ id, presence }) => presence !== "offline" && !seated.includes(id));
  const known = [...data.friends, ...data.sent].map(({ id }) => id);
  const strangers = seats.filter((seat) => seat.has_account && !seat.is_me && !known.includes(seat.user_id ?? ""));
  const nobodyAround = !full && around.length === 0 && data.friends.some(({ id }) => !seated.includes(id));
  const invite = (id: string) =>
    void run(() => friendsApi.invite(code, id)).then((sent) => sent && setCalled((before) => [...before, id]));
  const befriend = (id: string) => void run(() => friendsApi.askInRoom(code, id)).then(() => reload());
  return (
    <>
      {around.length > 0 && (
        <Group label="Chamar amigos" title="Amigos por aqui:">
          {around.map(({ id, name, presence }) => (
            <button
              key={id}
              type="button"
              disabled={busy || called.includes(id)}
              onClick={() => invite(id)}
              className={CHIP}
            >
              <Send className="size-3.5 text-amber-300" />{" "}
              {called.includes(id) ? `Convite enviado a ${name}` : `Chamar ${name}`}
              <PresenceDot presence={presence} />
            </button>
          ))}
        </Group>
      )}
      {nobodyAround && (
        <p className="text-sm text-zinc-400">Nenhum amigo online agora. Mande o link da sala para chamar alguém.</p>
      )}
      {strangers.length > 0 && (
        <Group label="Adicionar aos amigos" title="Nesta mesa:">
          {strangers.map(({ id, user_id, name }) => (
            <button
              key={id}
              type="button"
              disabled={busy}
              onClick={() => user_id && befriend(user_id)}
              className={CHIP}
            >
              <UserPlus className="size-3.5 text-emerald-300" />{" "}
              {data.received.some((person) => person.id === user_id)
                ? `Aceitar amizade de ${name}`
                : `Adicionar ${name}`}
            </button>
          ))}
        </Group>
      )}
      {error && (
        <p role="alert" className={FORM.error}>
          {error}
        </p>
      )}
    </>
  );
}

const CHIP =
  "flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-bold ring-1 ring-white/15 hover:bg-white/10 disabled:opacity-60";

function Group({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-zinc-400">{title}</span>
      {children}
    </div>
  );
}
