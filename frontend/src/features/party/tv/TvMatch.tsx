"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { joinRoom } from "@/features/shared/party/joinRoom";
import type { RosterEntry } from "@/features/characters";
import type { GameAudio } from "@/features/match/hooks/useGameAudio";
import { useMatchAudio } from "@/features/match/hooks/useMatchAudio";
import { driveBots } from "@/features/match/model/bots";
import { useRoomConnection } from "@/features/match/hooks/useRoomConnection";
import { RoomConnection } from "@/features/match/model/roomConnection";
import type { MatchView } from "@/features/match/model/matchView";
import { MatchTable } from "@/features/match/ui/screen/MatchTable";
import { LoadingCurtain } from "@/features/match/ui/hud/LoadingCurtain";
import type { BoardPreset } from "@/features/shared/presets/boards";
import type { MapId } from "@/features/shared/presets/maps";
import type { TvHost, TvSeat } from "./partyRoom";

/** The TV's own clientId: one TV per room, so it never needs to be unique. */
const TV_CLIENT_ID = "tv";

interface TvMatchProps {
  host: TvHost;
  code: string;
  seats: readonly TvSeat[];
  preset: BoardPreset;
  mapId: MapId;
  roster: readonly RosterEntry[];
  audio: GameAudio;
}

/** The board as the table sees it: a spectator store on the room, no controls; restart goes straight to the host. */
export function TvMatch({ host, code, seats, preset, mapId, roster, audio }: TvMatchProps) {
  const [connection] = useState(
    () =>
      new RoomConnection(joinRoom(code, { clientId: TV_CLIENT_ID, role: "spectator", name: "TV" }), {
        spectator: true,
        held: true,
      }),
  );
  useRoomConnection(connection);
  const { store } = connection;
  const [sceneReady, setSceneReady] = useState(false);
  const onSceneReady = useCallback(() => {
    setSceneReady(true);
    store.release();
  }, [store]);
  // When this tab runs the match it plays the computer's seats itself, once the board is on screen.
  useEffect(() => {
    const local = host.drive;
    if (!sceneReady || !local) return;
    return driveBots(
      store,
      () => local.state,
      (command) => local.sendAsComputer(command),
      local.computerSeats,
    );
  }, [store, host, sceneReady]);
  const view = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useMatchAudio(store, audio.sounds);

  if (!view || !store.board) {
    return (
      <main className="relative h-dvh w-full overflow-hidden bg-[#05060b] text-white select-none">
        <LoadingCurtain ready={false} />
      </main>
    );
  }
  return (
    <MatchTable
      store={store}
      view={view}
      plainBoard={store.board}
      preset={preset}
      mapId={mapId}
      roster={roster}
      hourglass={false}
      leaveNote={
        host.drive
          ? "A partida roda nesta tela: se você sair, ela acaba para todo mundo."
          : "Os celulares continuam na sala, mas ficam sem o tabuleiro."
      }
      audio={audio}
      onRestart={host.restart}
      onReady={onSceneReady}
    >
      <TurnBanner view={view} seats={seats} />
      <PresenceNotes seats={seats} />
    </MatchTable>
  );
}

/** Whose turn it is, by the name on their phone, so the room knows who should be looking down. */
function TurnBanner({ view, seats }: { view: MatchView; seats: readonly TvSeat[] }) {
  const seat = seats.find(({ playerId }) => playerId === view.activePlayerId);
  if (!seat || view.winnerId !== null) return null;
  const controller = seat.controllerName ?? seat.lastController;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex justify-center px-4 sm:top-6">
      <p className="hud-panel px-5 py-2 text-center text-lg font-black tracking-wide">
        Vez de <span className="text-orange-400">{controller ?? seat.playerName}</span>
        {controller && <span className="ml-2 text-sm font-semibold text-zinc-400">({seat.playerName})</span>}
      </p>
    </div>
  );
}

/** Seats without a phone right now: dropped mid-match (reconnecting restores them) or never taken. */
function PresenceNotes({ seats }: { seats: readonly TvSeat[] }) {
  const empty = seats.filter(({ controllerName }) => controllerName === null);
  if (empty.length === 0) return null;
  return (
    <div className="pointer-events-none absolute top-20 right-4 z-30 flex flex-col items-end gap-2 sm:top-24 sm:right-6">
      {empty.map((seat) => (
        <p
          key={seat.playerId}
          role="status"
          className="hud-panel border-red-400/40 px-4 py-2 text-base font-bold text-red-200"
        >
          {seat.lastController ? `${seat.lastController} desconectou` : `${seat.playerName} está sem celular`}
          <span className="block text-xs font-semibold text-zinc-400">
            {seat.lastController ? `${seat.playerName} · esperando voltar` : "abra o controle para jogar"}
          </span>
        </p>
      ))}
    </div>
  );
}
