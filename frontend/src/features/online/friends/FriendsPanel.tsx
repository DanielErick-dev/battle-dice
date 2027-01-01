"use client";

import { Check, Swords, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import type { Account } from "@/features/account/session";
import { FORM } from "@/features/account/ui/formStyles";
import { useRequest } from "@/features/account/useRequest";
import { CHARACTERS, parseCharacterList } from "@/features/characters";
import { cn } from "@/lib/utils";
import { onlineApi } from "../api";
import { openRoom, roomHref } from "../openRoom";
import { useLoad } from "../useLoad";
import { friendsApi, FRIENDS_POLL_MS, type Friend, type Person } from "./api";
import { PresenceDot } from "./PresenceDot";

const ROW = "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/10";
const SMALL =
  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold tracking-wider text-zinc-200 uppercase ring-1 ring-white/15 hover:bg-white/10 disabled:opacity-40";

/** Friends: calls to a room, requests, who is around, and asking for one by their @. */
export function FriendsPanel({ user }: { user: Account }) {
  return (
    <section aria-labelledby="friends-title" className="flex flex-col gap-3">
      <h2 id="friends-title" className={FORM.heading}>
        Amigos
      </h2>
      {user.is_guest ? (
        <p className="text-sm text-zinc-300">
          <Link href="/perfil" className="font-bold text-amber-300/90 hover:text-amber-200">
            Crie uma conta no perfil
          </Link>{" "}
          para adicionar amigos. As partidas que você já jogou vêm junto.
        </p>
      ) : (
        <MyFriends username={user.username} />
      )}
    </section>
  );
}

function MyFriends({ username }: { username: string | null }) {
  const { data, error: lost, reload } = useLoad(friendsApi.all, FRIENDS_POLL_MS);
  const { busy, error, run } = useRequest();
  const router = useRouter();
  /** Calls them to the room this player already waits in, or to a new one, and goes there. */
  const play = (friend: Friend) =>
    void run(async () => {
      const mine = await onlineApi.myRoom();
      const { code } = mine?.status === "lobby" ? mine : await openRoom();
      await friendsApi.invite(code, friend.id);
      router.push(roomHref(code));
    });
  const act = (request: () => Promise<void>) => run(request).then((done) => reload().then(() => done));
  return (
    <>
      {data?.invites.map(({ code, from_name: from }) => (
        <div key={code} role="status" className={cn(ROW, "bg-orange-500/10 ring-orange-400/50")}>
          <span className="flex-1 text-sm font-bold">
            {from} chamou você para a sala <span className="font-mono tracking-widest text-amber-200">{code}</span>
          </span>
          <Link href={roomHref(code)} className={cn(SMALL, "bg-orange-700")}>
            Entrar
          </Link>
          <button type="button" disabled={busy} onClick={() => act(() => friendsApi.dismiss(code))} className={SMALL}>
            Agora não
          </button>
        </div>
      ))}
      <AskForm busy={busy} onAsk={(typed) => act(() => friendsApi.ask(typed))} />
      {(error ?? lost) && (
        <p role="alert" className={FORM.error}>
          {error ?? lost}
        </p>
      )}
      {!username && (
        <p className="text-sm text-zinc-300">
          Você ainda não tem um @:{" "}
          <Link href="/perfil" className="font-bold text-amber-300/90 hover:text-amber-200">
            escolha o seu no perfil
          </Link>{" "}
          para os outros te acharem.
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {data?.received.map((person) => (
          <PersonRow key={person.id} person={person} note="quer ser seu amigo">
            <button
              type="button"
              disabled={busy}
              onClick={() => act(() => friendsApi.accept(person.id))}
              className={SMALL}
            >
              <Check className="size-3.5" /> Aceitar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => act(() => friendsApi.remove(person.id))}
              className={SMALL}
            >
              Recusar
            </button>
          </PersonRow>
        ))}
        {data?.friends.map((friend) => (
          <FriendRow
            key={friend.id}
            friend={friend}
            busy={busy}
            onPlay={() => play(friend)}
            onRemove={() => act(() => friendsApi.remove(friend.id))}
          />
        ))}
        {data?.sent.map((person) => (
          <PersonRow key={person.id} person={person} note="ainda não respondeu">
            <button
              type="button"
              disabled={busy}
              onClick={() => act(() => friendsApi.remove(person.id))}
              className={SMALL}
            >
              Cancelar
            </button>
          </PersonRow>
        ))}
      </ul>
      {data?.friends.length === 0 && data.received.length === 0 && (
        <p className="text-sm text-zinc-400">Nenhum amigo ainda. Peça o @ de alguém.</p>
      )}
    </>
  );
}

function AskForm({ busy, onAsk }: { busy: boolean; onAsk: (username: string) => Promise<boolean> }) {
  const [typed, setTyped] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onAsk(typed.trim()).then((sent) => sent && setTyped(""));
  };
  return (
    <form onSubmit={submit} className="flex flex-wrap gap-3">
      <input
        aria-label="@ do amigo"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        required
        pattern="@?[A-Za-z0-9_]{3,20}"
        title="De 3 a 20 letras sem acento, números ou _"
        placeholder="@ do amigo"
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        className={cn(FORM.input, "min-w-48 flex-1")}
      />
      <button type="submit" disabled={busy || !typed.trim()} className={FORM.secondary}>
        <UserPlus className="size-4" /> Adicionar
      </button>
    </form>
  );
}

function PersonRow({ person, note, children }: { person: Person; note: string; children: ReactNode }) {
  return (
    <li className={ROW}>
      <PersonName person={person} />
      <span className="flex-1 text-xs text-zinc-400">{note}</span>
      {children}
    </li>
  );
}

function PersonName({ person }: { person: Person }) {
  return (
    <span className="text-sm font-bold">
      {person.name}
      {person.username && <span className="ml-2 font-normal text-zinc-400">@{person.username}</span>}
    </span>
  );
}

interface FriendRowProps {
  friend: Friend;
  busy: boolean;
  onPlay: () => void;
  onRemove: () => void;
}

function FriendRow({ friend, busy, onPlay, onRemove }: FriendRowProps) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  return (
    <li className={ROW}>
      <PersonName person={friend} />
      <span className="flex-1">
        <PresenceDot presence={friend.presence} />
      </span>
      {friend.presence === "online" && (
        <button type="button" disabled={busy} onClick={onPlay} className={cn(SMALL, "bg-orange-700")}>
          <Swords className="size-3.5" /> Jogar
        </button>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={SMALL}>
        Perfil
      </button>
      <button
        type="button"
        disabled={busy}
        aria-label={confirming ? undefined : `Desfazer amizade com ${friend.name}`}
        onClick={() => (confirming ? onRemove() : setConfirming(true))}
        onBlur={() => setConfirming(false)}
        className={SMALL}
      >
        {confirming ? "Desfazer mesmo?" : <X className="size-3.5" />}
      </button>
      {open && <FriendCard id={friend.id} />}
    </li>
  );
}

const MONTH = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });

function FriendCard({ id }: { id: string }) {
  const load = useCallback(() => friendsApi.profile(id), [id]);
  const { data, error } = useLoad(load);
  if (!data) return <p className="w-full text-sm text-zinc-400">{error ?? "Abrindo o perfil…"}</p>;
  const { played, won, characters } = data.stats;
  const favourite = characters[0] && CHARACTERS[parseCharacterList(characters[0].character)[0]].name;
  return (
    <p className="w-full text-sm text-zinc-300">
      {won} {won === 1 ? "vitória" : "vitórias"} em {played} {played === 1 ? "partida" : "partidas"}
      {favourite && ` · joga mais de ${favourite}`} · no jogo desde {MONTH.format(new Date(data.since))}
    </p>
  );
}
