"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useState } from "react";
import { AccountGate } from "@/features/account/ui/AccountGate";
import { FORM } from "@/features/account/ui/formStyles";
import { useRequest } from "@/features/account/useRequest";
import { parseCharacterList } from "@/features/characters";
import { MenuPage } from "@/features/shared/ui/MenuShell";
import { wornLook } from "@/features/wardrobe/wardrobe";
import { preferences, usePreference } from "@/features/settings/preferences";
import { openSeats, useLevel } from "@/features/unlocks/unlocks";
import { onlineApi, type Room } from "../api";
import { useLoad } from "../useLoad";
import { RoomLobby } from "./RoomLobby";

const OnlineMatch = dynamic(() => import("./OnlineMatch").then((module) => module.OnlineMatch), { ssr: false });

/** /sala?codigo=ABCD: the lobby, then the match, then the lobby again. */
export function RoomScreen({ code }: { code: string | null }) {
  if (!code) {
    return (
      <MenuPage title="Sala" subtitle="Esse código não é de uma sala.">
        <BackToRooms />
      </MenuPage>
    );
  }
  return <RoomAt code={code} />;
}

function BackToRooms() {
  return (
    <Link href="/online" className={`${FORM.primary} w-fit hover:bg-orange-600`}>
      Ver as salas
    </Link>
  );
}

function RoomAt({ code }: { code: string }) {
  /** In the match the page is all board; the login check only frames the screens before it. */
  const [playing, setPlaying] = useState(false);
  const leaveMatch = useCallback(() => setPlaying(false), []);
  if (playing) return <OnlineMatch code={code} onEnd={leaveMatch} />;
  return (
    <MenuPage title={`Sala ${code}`} subtitle="Escolha o personagem e marque que está pronto." wide>
      <AccountGate>{() => <Lobby code={code} onPlaying={() => setPlaying(true)} />}</AccountGate>
    </MenuPage>
  );
}

/** How often the lobby asks for news; it also tells the server this player is still here. */
const POLL_MS = 1500;

function Lobby({ code, onPlaying }: { code: string; onPlaying: () => void }) {
  const load = useCallback(() => onlineApi.room(code), [code]);
  const { data: polled, error: lost, reload } = useLoad(load, POLL_MS);
  const { busy, error, run } = useRequest();
  const [character] = openSeats(parseCharacterList(usePreference(preferences.players)), useLevel());
  /** Every change goes through here, so the screen shows the answer without waiting for the next poll. */
  const change = (request: () => Promise<Room | void>) => void run(request).then(() => reload());

  if (!polled) {
    return lost ? (
      <>
        <p role="alert" className={FORM.error}>
          {lost}
        </p>
        <BackToRooms />
      </>
    ) : (
      <p className="text-sm text-zinc-400">Procurando a sala…</p>
    );
  }
  if (!polled.is_member) {
    const open = polled.status === "lobby" && polled.kind === "online";
    return (
      <section className={`${FORM.card} flex max-w-md flex-col gap-4`}>
        <p className="text-base">
          {open
            ? `Na sala: ${polled.seats.map(({ name }) => name ?? "bot").join(", ")}.`
            : "A partida desta sala já começou."}
        </p>
        {(error ?? lost) && (
          <p role="alert" className={FORM.error}>
            {error ?? lost}
          </p>
        )}
        {open ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => change(() => onlineApi.join(code, character, wornLook(character)))}
            className={FORM.primary}
          >
            Entrar na sala
          </button>
        ) : (
          <BackToRooms />
        )}
      </section>
    );
  }
  return <RoomLobby room={polled} busy={busy} error={error ?? lost} onChange={change} onPlaying={onPlaying} />;
}
