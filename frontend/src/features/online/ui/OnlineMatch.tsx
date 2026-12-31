"use client";

import { WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { session } from "@/features/account/session";
import { useRequest } from "@/features/account/useRequest";
import { FORM } from "@/features/account/ui/formStyles";
import { browserStore, controllerId } from "@/features/shared/party/identity";
import { joinRoom } from "@/features/shared/party/joinRoom";
import { useGameAudio } from "@/features/match/hooks/useGameAudio";
import { useMatchAudio } from "@/features/match/hooks/useMatchAudio";
import { useRoomConnection } from "@/features/match/hooks/useRoomConnection";
import { RoomConnection } from "@/features/match/model/roomConnection";
import { LoadingCurtain } from "@/features/match/ui/hud/LoadingCurtain";
import { MatchTable } from "@/features/match/ui/screen/MatchTable";
import { usePreloadedRoster } from "@/features/match/ui/screen/usePreloadedRoster";
import { boardPresetFor } from "@/features/shared/presets/boards";
import { mapPresetFor } from "@/features/shared/presets/maps";
import type { SeatPresence } from "@/game/application/party";
import { cn } from "@/lib/utils";
import { onlineApi } from "../api";
import { rosterFromPlayers } from "../model/roster";
import { useLoad } from "../useLoad";

interface OnlineMatchProps {
  code: string;
  /** The match is over for this screen (back to the lobby, or the room closed). */
  onEnd: () => void;
}

/** A room's match on this player's own screen: the normal table, with the server on the other end. */
export function OnlineMatch({ code, onEnd }: OnlineMatchProps) {
  const [client] = useState(() =>
    joinRoom(
      code,
      { clientId: controllerId(browserStore("sessionStorage")), role: "player" },
      { token: () => session.api.freshToken() },
    ),
  );
  const [connection] = useState(() => new RoomConnection(client, { held: true }));
  const status = useRoomConnection(connection);
  const { store } = connection;
  const view = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const presence = useSyncExternalStore(
    useCallback((listener) => client.subscribePresence(listener), [client]),
    () => client.presence,
    () => null,
  );
  const loadRoom = useCallback(() => onlineApi.room(code), [code]);
  // Who hosts may change while the match runs (the host walked out).
  const { data: room } = useLoad(loadRoom, 15_000);
  const audio = useGameAudio();
  const router = useRouter();
  const { error: giveUpError, run } = useRequest();
  // The server only starts this player's time once they can see the board.
  const onReady = useCallback(() => {
    store.release();
    client.ready();
  }, [store, client]);
  useMatchAudio(store, audio.sounds);

  const castKey = view?.players.map(({ id }) => id).join(",") ?? "";
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new cast changes the roster, not every move
  const roster = useMemo(() => rosterFromPlayers(view?.players ?? []), [castKey]);
  usePreloadedRoster(roster);

  if (status.kind === "closed" || status.kind === "failed") {
    return <Ended reason={status.reason} onEnd={onEnd} />;
  }
  if (!view || !store.board || !room) {
    return (
      <main className="relative h-dvh w-full overflow-hidden bg-[#05060b] text-white select-none">
        <LoadingCurtain ready={false} />
      </main>
    );
  }
  const leave = () =>
    void run(async () => {
      await onlineApi.leave(code);
      router.push("/online");
    });
  const seat = store.pinnedSeat;
  const shared = store.pinnedSeats.length > 1;
  const rivals = presence?.seats.filter(({ playerId }) => !store.pinnedSeats.includes(playerId)) ?? [];
  const endsForAll = rivals.length === 1 || rivals.every(({ computer }) => computer);
  const giveUp = endsForAll
    ? { note: "A partida acaba aqui, com a vitória para o outro lado.", run: () => seat && store.giveUp(seat) }
    : {
        note: shared
          ? "Bots jogam no lugar de vocês até o fim, e ninguém deste computador volta mais para esta partida."
          : "Um bot joga no seu lugar até o fim, e você não volta mais para esta partida.",
        run: leave,
      };
  return (
    <MatchTable
      store={store}
      view={view}
      plainBoard={store.board}
      preset={boardPresetFor(room.board)}
      mapId={mapPresetFor(room.map).id}
      roster={roster}
      hourglass={room.hourglass}
      canPause={false}
      leaveNote="A partida continua sem você, e suas vezes passam sozinhas depois de um tempo. Seu lugar fica guardado: para voltar, entre em Jogar online."
      audio={audio}
      onRestart={room.is_host ? store.restart : null}
      giveUp={seat && rivals.length > 0 ? giveUp : null}
      onLeave={leave}
      onReady={onReady}
      onEmote={client.emote}
    >
      {giveUpError && (
        <p
          role="alert"
          className={cn(FORM.error, "absolute inset-x-0 top-16 z-30 mx-auto w-fit bg-black/80 px-4 py-2")}
        >
          {giveUpError}
        </p>
      )}
      <Dropped seats={presence?.seats ?? []} mine={store.pinnedSeats} />
      {view.winnerId !== null && !view.isAnimating && <AfterMatch code={code} isHost={room.is_host} />}
      {status.kind === "reconnecting" && <Reconnecting onRetry={connection.retryNow} />}
    </MatchTable>
  );
}

const ENDED_TEXT: Readonly<Record<string, string>> = {
  SEAT_RELEASED: "Você abriu esta partida em outra aba ou aparelho. Ela continua por lá.",
  SEAT_LOST: "Você não está mais nesta partida.",
  UNKNOWN_SEAT: "Você não está mais nesta partida.",
  RULES_CHANGED: "O jogo foi atualizado, e esta partida era das regras antigas. A sala continua: é só começar outra.",
  UNAUTHORIZED: "Sua sessão acabou. Entre de novo para voltar à partida.",
};

/** The room ended the match (back to its lobby at once) or this screen can't be in it (says why first). */
function Ended({ reason, onEnd }: { reason: string | null; onEnd: () => void }) {
  const overForAll = reason === "HOST_CLOSED" || reason === "UNKNOWN_ROOM";
  useEffect(() => {
    if (overForAll) onEnd();
  }, [overForAll, onEnd]);
  if (overForAll) return null;
  return (
    <main className="grid h-dvh place-content-center justify-items-center gap-5 bg-[#05060b] px-6 text-center text-white">
      <p role="alert" className="max-w-md text-base">
        {(reason && ENDED_TEXT[reason]) ?? "Não deu para conectar na partida. O servidor pode estar desligado."}
      </p>
      <button type="button" onClick={onEnd} className={FORM.primary}>
        {reason ? "Continuar aqui" : "Tentar de novo"}
      </button>
    </main>
  );
}

/** Players without a screen right now: their turns pass by themselves until they come back. */
function Dropped({ seats, mine }: { seats: readonly SeatPresence[]; mine: readonly string[] }) {
  const away = seats.filter(({ controllerName, playerId }) => controllerName === null && !mine.includes(playerId));
  if (away.length === 0) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex flex-wrap justify-center gap-2 px-4">
      {away.map(({ playerId, playerName }) => (
        <p
          key={playerId}
          role="status"
          className="hud-panel flex items-center gap-2 border-red-400/40 px-3 py-1.5 text-sm font-bold text-red-200"
        >
          <WifiOff className="size-4" /> {playerName} está fora
        </p>
      ))}
    </div>
  );
}

function AfterMatch({ code, isHost }: { code: string; isHost: boolean }) {
  const { busy, error, run } = useRequest();
  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {isHost ? (
        <button
          type="button"
          disabled={busy}
          // The server hangs up on everyone, which brings each screen back to the lobby.
          onClick={() => void run(() => onlineApi.backToLobby(code))}
          className={FORM.secondary}
        >
          {error ?? "Voltar à sala para trocar personagens"}
        </button>
      ) : (
        <p className="hud-panel px-4 py-2 text-sm font-semibold text-zinc-200">
          O anfitrião decide se vocês jogam de novo.
        </p>
      )}
    </div>
  );
}

function Reconnecting({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alertdialog"
      aria-label="Reconectando"
      className="pointer-events-auto fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <section className="hud-panel flex w-full max-w-sm flex-col items-center gap-3 p-6 text-center">
        <WifiOff className="size-10 text-amber-300" />
        <h2 className="text-lg font-black tracking-wider text-amber-200 uppercase">Reconectando…</h2>
        <p className="text-sm text-zinc-100">A conexão caiu. O seu lugar continua guardado.</p>
        <button type="button" onClick={onRetry} className={FORM.secondary}>
          Tentar agora
        </button>
      </section>
    </div>
  );
}
