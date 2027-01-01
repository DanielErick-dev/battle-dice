"use client";

import type { BoardDefinition } from "@/game/domain/board/board";
import type { RosterEntry } from "@/features/characters";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { GameState } from "@/game/domain/types";
import { createLocalMatch, type LocalMatchOptions } from "../model/createLocalMatch";
import type { MatchStore } from "../model/matchStore";
import type { MatchView } from "../model/matchView";
import { startReplay, type Replay } from "../model/replay";
import { preferences } from "@/features/settings/preferences";
import type { MatchRecording } from "@/game/application/replayGameClient";

interface UseMatchResult {
  /** The live match, or the replay while one is showing. */
  store: MatchStore;
  /** Null while the client is connecting. */
  view: MatchView | null;
  replaying: boolean;
  /** Watches the match so far again from the start. */
  watchReplay: () => void;
  /** Back to the live match. */
  leaveReplay: () => void;
  /** The board has loaded on screen: only then do the computer players start moving. */
  onSceneReady: () => void;
}

/** Called after each accepted command with the match so far; `finished` once someone has won. */
export type Autosave = (recording: MatchRecording, finished: boolean) => void;

/** One store per mount: remount (e.g. with a `key`) to start another match. */
export function useMatch(
  board: BoardDefinition,
  roster: readonly RosterEntry[],
  options?: LocalMatchOptions,
  autosave?: Autosave,
  /** Told once how a match played here ended; never about one that was over already, nor a replay. */
  onFinished?: (state: GameState) => void,
): UseMatchResult {
  const [match] = useState(() => createLocalMatch(board, roster, { fast: preferences.fastPace.get(), ...options }));
  useEffect(() => {
    if (!autosave) return;
    let saved = match.recording().commands.length;
    // The view changes many times per command while it plays out: save once per accepted command.
    return match.store.subscribe(() => {
      const recording = match.recording();
      if (recording.commands.length === saved) return;
      saved = recording.commands.length;
      autosave(recording, match.finished());
    });
  }, [match, autosave]);
  const told = useRef(false);
  useEffect(() => {
    if (!onFinished) return;
    return match.store.subscribe(() => {
      // A rematch deals again and may end again: one end per deal.
      if (!match.finished()) told.current = false;
      else if (!told.current) {
        told.current = true;
        onFinished(match.state());
      }
    });
  }, [match, onFinished]);
  const [replay, setReplay] = useState<Replay | null>(null);

  useEffect(() => {
    // A failed connect leaves the view null (still loading); the retry screen comes with the online client.
    match.store.open().catch(() => {});
    return match.store.close;
  }, [match]);
  useEffect(() => () => replay?.stop(), [replay]);
  const [sceneReady, setSceneReady] = useState(false);
  useEffect(() => (sceneReady ? match.startBots() : undefined), [match, sceneReady]);
  const onSceneReady = useCallback(() => setSceneReady(true), []);

  const store = replay?.store ?? match.store;
  const view = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const watchReplay = useCallback(() => setReplay(startReplay(match.recording())), [match]);
  const leaveReplay = useCallback(() => setReplay(null), []);
  return { store, view, replaying: replay !== null, watchReplay, leaveReplay, onSceneReady };
}
