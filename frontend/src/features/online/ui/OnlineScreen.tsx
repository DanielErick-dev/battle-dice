"use client";

import { Globe, Lock, LogIn, Plus, RotateCcw, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AccountGate } from "@/features/account/ui/AccountGate";
import { FORM } from "@/features/account/ui/formStyles";
import type { Account } from "@/features/account/session";
import { useRequest } from "@/features/account/useRequest";
import { parseCharacterList } from "@/features/characters";
import { MenuPage } from "@/features/menu/ui/MenuShell";
import { Toggle } from "@/features/menu/ui/SetupControls";
import { preferences, usePreference } from "@/features/settings/preferences";
import { parseRoomCode } from "@/features/shared/party/roomCode";
import { boardPresetFor } from "@/features/shared/presets/boards";
import { mapPresetFor } from "@/features/shared/presets/maps";
import { openSeats, useLevel } from "@/features/unlocks/unlocks";
import { cn } from "@/lib/utils";
import { onlineApi } from "../api";
import { useLoad } from "../useLoad";

export const roomHref = (code: string) => `/sala?codigo=${encodeURIComponent(code)}`;

/** Online: go back to a match, open a room, type a friend's code or pick a public room. */
export function OnlineScreen() {
  return (
    <MenuPage title="Jogar online" subtitle="Cada um na sua tela. Crie uma sala ou entre na de alguém.">
      <AccountGate>{(user) => <Rooms user={user} />}</AccountGate>
    </MenuPage>
  );
}

function Rooms({ user }: { user: Account }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-zinc-300">
        Jogando como <span className="font-bold text-white">{user.name}</span>
        {user.is_guest && " (convidado)"} ·{" "}
        <Link href="/perfil" className="font-bold text-amber-300/90 hover:text-amber-200">
          perfil e histórico
        </Link>
      </p>
      <MyRoom />
      <div className="grid gap-6 md:grid-cols-2">
        <CreateRoom />
        <JoinByCode />
      </div>
      <PublicRooms />
    </div>
  );
}

/** The room this player is still in, wherever they left it. */
function MyRoom() {
  const { data: room, reload } = useLoad(onlineApi.myRoom);
  const { busy, error, run } = useRequest();
  const [confirming, setConfirming] = useState(false);
  if (!room) return null;
  const playing = room.status === "playing";
  return (
    <section
      aria-label="Sua sala"
      className="flex flex-wrap items-center gap-4 rounded-2xl bg-orange-500/10 p-5 ring-1 ring-orange-400/50"
    >
      <p className="flex-1 text-base font-bold">
        {playing ? "Você tem uma partida em andamento" : "Você está numa sala"}{" "}
        <span className="font-mono tracking-widest text-amber-200">{room.code}</span>
        {confirming && playing && (
          <span className="mt-1 block text-sm font-normal text-zinc-300">
            Ao abandonar, o computador termina no seu lugar e não dá para voltar.
          </span>
        )}
      </p>
      <Link href={roomHref(room.code)} className={cn(FORM.primary, "hover:bg-orange-600")}>
        <RotateCcw className="size-4" /> Voltar
      </Link>
      <button
        type="button"
        disabled={busy}
        className={FORM.secondary}
        onClick={() => {
          if (playing && !confirming) return setConfirming(true);
          void run(() => onlineApi.leave(room.code)).then(() => reload());
        }}
      >
        {!playing ? "Sair" : confirming ? "Abandonar mesmo" : "Abandonar"}
      </button>
      {error && (
        <p role="alert" className={cn(FORM.error, "w-full")}>
          {error}
        </p>
      )}
    </section>
  );
}

function CreateRoom() {
  const router = useRouter();
  const board = usePreference(preferences.board);
  const map = usePreference(preferences.map);
  const [character] = openSeats(parseCharacterList(usePreference(preferences.players)), useLevel());
  const [isPublic, setPublic] = useState(false);
  const { busy, error, run } = useRequest();
  const create = () =>
    run(async () => {
      const room = await onlineApi.create({ board, map, character, is_public: isPublic });
      router.push(roomHref(room.code));
    });
  return (
    <section aria-labelledby="create-title" className={cn(FORM.card, "flex flex-col gap-4")}>
      <h2 id="create-title" className={FORM.heading}>
        Criar sala
      </h2>
      <p className="text-sm text-zinc-300">O modo, o mapa, os personagens e os bots são escolhidos dentro da sala.</p>
      <Toggle
        on={isPublic}
        onChange={setPublic}
        icon={isPublic ? <Globe className="size-3.5 text-amber-300" /> : <Lock className="size-3.5 text-amber-300" />}
        label="Sala pública"
        hint={isPublic ? "Aparece na lista para qualquer um entrar." : "Só entra quem tiver o código."}
      />
      {error && (
        <p role="alert" className={FORM.error}>
          {error}
        </p>
      )}
      <button type="button" onClick={create} disabled={busy} className={cn(FORM.primary, "mt-auto")}>
        <Plus className="size-4" /> {busy ? "Criando…" : "Criar sala"}
      </button>
    </section>
  );
}

function JoinByCode() {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const code = parseRoomCode(typed.replace(/[\s-]/g, ""));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code) router.push(roomHref(code));
  };
  return (
    <section aria-labelledby="join-title" className={cn(FORM.card, "flex flex-col gap-4")}>
      <h2 id="join-title" className={FORM.heading}>
        Entrar com código
      </h2>
      <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm text-zinc-300">Peça as 4 letras para quem criou a sala.</span>
          <input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            maxLength={8}
            placeholder="ABCD"
            autoCapitalize="characters"
            autoComplete="off"
            className={cn(FORM.input, "text-center font-mono text-xl tracking-[0.4em] uppercase")}
          />
        </label>
        <button type="submit" disabled={!code} className={cn(FORM.primary, "mt-auto")}>
          <LogIn className="size-4" /> Entrar
        </button>
      </form>
    </section>
  );
}

const LIST_EVERY_MS = 5000;

function PublicRooms() {
  const { data: rooms, error } = useLoad(onlineApi.openRooms, LIST_EVERY_MS);
  return (
    <section aria-labelledby="public-title" className="flex flex-col gap-3">
      <h2 id="public-title" className={FORM.heading}>
        Salas públicas
      </h2>
      {error && (
        <p role="alert" className={FORM.error}>
          {error}
        </p>
      )}
      {rooms?.length === 0 && <p className="text-sm text-zinc-400">Nenhuma sala aberta agora. Que tal criar uma?</p>}
      <ul className="flex flex-col gap-2">
        {rooms?.map((room) => (
          <li key={room.code}>
            <Link
              href={roomHref(room.code)}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/10 transition hover:bg-white/[0.08]"
            >
              <span className="text-base font-bold">Sala de {room.host_name}</span>
              <span className="text-sm text-zinc-400">
                {boardPresetFor(room.board).name} · {mapPresetFor(room.map).name}
              </span>
              <span className="ml-auto flex items-center gap-1.5 text-sm font-bold text-amber-200">
                <Users className="size-4" /> {room.characters.length}/{room.max_players}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
