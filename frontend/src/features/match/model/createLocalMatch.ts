import { DEFAULT_TIMINGS, quickTimings } from "@/features/shared/config";
import { LocalGameClient } from "@/game/application/localGameClient";
import type { MatchRecording } from "@/game/application/replayGameClient";
import { createGame } from "@/game/domain/core/engine";
import type { PlayerId } from "@/game/domain/core/ids";
import type { BoardDefinition } from "@/game/domain/board/board";
import type { GameState } from "@/game/domain/types";
import type { RosterEntry } from "@/features/characters";
import { MatchStore } from "./matchStore";
import { driveBots } from "./bots";

export interface LocalMatchOptions {
  /** Test mode: every ability starts charged. */
  chargedAbilities?: boolean;
  /** Dev only: pins the screen to this player, as an online seat would (see model/README.md). */
  seat?: PlayerId | null;
  /** Seats (0-based) the computer plays. */
  bots?: readonly number[];
  /** Shorter waits between the match's beats (see quickTimings). */
  fast?: boolean;
  /** A saved match to pick up where it stopped, instead of dealing a new one. */
  resume?: MatchRecording | null;
}

export interface LocalMatch {
  store: MatchStore;
  /** Starts the computer players on their seats (LocalMatchOptions.bots); returns a stop. */
  startBots: () => () => void;
  /** The match so far, for watching it again (see model/replay.ts). */
  recording: () => MatchRecording;
  /** Someone has won (by the rules, before the screen has played it out). */
  finished: () => boolean;
  /** The match as the rules see it now. */
  state: () => GameState;
}

/** A saved match played back to where it stopped; null if a rule change since makes one of its commands illegal. */
function resumed(recording: MatchRecording, seat: PlayerId | null): LocalGameClient | null {
  try {
    return LocalGameClient.resume(recording, undefined, seat);
  } catch {
    return null;
  }
}

/** Composition root for an offline match. A room match will swap in a network GameClient. */
export function createLocalMatch(
  board: BoardDefinition,
  roster: readonly RosterEntry[],
  { chargedAbilities = false, seat = null, bots = [], fast = false, resume = null }: LocalMatchOptions = {},
): LocalMatch {
  // Offline the browser hosts the match, so it picks the seed; online the server will.
  const seed = Math.floor(Math.random() * 2 ** 32);
  const fresh = () => new LocalGameClient(createGame(board, roster, { seed, chargedAbilities }), undefined, seat);
  const client = resume ? (resumed(resume, seat) ?? fresh()) : fresh();
  const store = new MatchStore(client, fast ? quickTimings(DEFAULT_TIMINGS) : DEFAULT_TIMINGS);
  const botIds = bots.flatMap((index) => roster[index]?.id ?? []);
  store.computerSeats = botIds;
  return {
    store,
    recording: () => client.recording,
    state: () => client.current,
    finished: () => client.current.status === "finished",
    startBots: () =>
      driveBots(
        store,
        () => client.current,
        (command) => client.send(command),
        botIds,
      ),
  };
}
