"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AccountGate } from "@/features/account/ui/AccountGate";
import { FORM } from "@/features/account/ui/formStyles";
import { useGameAudio } from "@/features/match/hooks/useGameAudio";
import { useMatchAudio } from "@/features/match/hooks/useMatchAudio";
import { startReplay, type Replay } from "@/features/match/model/replay";
import { LoadingCurtain } from "@/features/match/ui/hud/LoadingCurtain";
import { MatchTable } from "@/features/match/ui/screen/MatchTable";
import { usePreloadedRoster } from "@/features/match/ui/screen/usePreloadedRoster";
import { MenuPage } from "@/features/shared/ui/MenuShell";
import { boardPresetFor } from "@/features/shared/presets/boards";
import { mapPresetFor } from "@/features/shared/presets/maps";
import type { MatchRecording } from "@/game/application/replayGameClient";
import { onlineApi, type PlayedMatch } from "../api";
import { replaysTheSame } from "../model/playable";
import { rosterFromPlayers } from "../model/roster";
import { useLoad } from "../useLoad";

/** /replay?partida=<id>: one of the player's online matches, watched again. */
export function ReplayScreen({ matchId }: { matchId: string }) {
  const [watching, setWatching] = useState<{ match: PlayedMatch; recording: MatchRecording } | null>(null);
  if (watching) return <ReplayMatch {...watching} />;
  return (
    <MenuPage title="Replay">
      <AccountGate>{() => <FindMatch matchId={matchId} onFound={setWatching} />}</AccountGate>
    </MenuPage>
  );
}

interface FindMatchProps {
  matchId: string;
  onFound: (found: { match: PlayedMatch; recording: MatchRecording }) => void;
}

function FindMatch({ matchId, onFound }: FindMatchProps) {
  const load = useCallback(() => onlineApi.replay(matchId), [matchId]);
  const { data, error } = useLoad(load);
  const playable = useMemo(() => data !== null && replaysTheSame(data.recording, data.match.winner_id), [data]);
  useEffect(() => {
    if (data && playable) onFound(data);
  }, [data, playable, onFound]);
  if (!error && (!data || playable)) return <p className="text-sm text-zinc-400">Buscando a partida…</p>;
  return (
    <>
      <p role="alert" className={FORM.error}>
        {error ?? "As regras do jogo mudaram desde essa partida, então ela não pode mais ser assistida."}
      </p>
      <Link href="/perfil" className={`${FORM.primary} w-fit hover:bg-orange-600`}>
        Voltar ao perfil
      </Link>
    </>
  );
}

function ReplayMatch({ match, recording }: { match: PlayedMatch; recording: MatchRecording }) {
  const [replay, setReplay] = useState<Replay | null>(null);
  useEffect(() => {
    const started = startReplay(recording, { held: true });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the replay owns timers, so it starts and stops here
    setReplay(started);
    return started.stop;
  }, [recording]);
  return replay ? <ReplayTable key={match.id} match={match} recording={recording} replay={replay} /> : <Curtain />;
}

function Curtain() {
  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#05060b] text-white select-none">
      <LoadingCurtain ready={false} />
    </main>
  );
}

interface ReplayTableProps {
  match: PlayedMatch;
  recording: MatchRecording;
  replay: Replay;
}

function ReplayTable({ match, recording, replay: { store } }: ReplayTableProps) {
  const view = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const roster = useMemo(() => rosterFromPlayers(recording.opening.players), [recording]);
  const audio = useGameAudio();
  useMatchAudio(store, audio.sounds);
  usePreloadedRoster(roster);
  if (!view || !store.board) return <Curtain />;
  return (
    <MatchTable
      store={store}
      view={view}
      plainBoard={store.board}
      preset={boardPresetFor(match.board)}
      mapId={mapPresetFor(match.map).id}
      roster={roster}
      hourglass={false}
      leaveNote={null}
      audio={audio}
      onReady={store.release}
    >
      <Link
        href="/perfil"
        className="pointer-events-auto absolute top-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-black/70 px-4 py-2 text-xs font-bold tracking-wider text-white uppercase ring-1 ring-white/15 hover:bg-black/90"
      >
        <span className="size-2 animate-pulse rounded-full bg-red-500" /> Replay · sair
      </Link>
    </MatchTable>
  );
}
