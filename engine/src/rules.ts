import {
  CHARACTER_IDS,
  CHARACTERS,
  MAX_LOCAL_PLAYERS,
  isCharacterId,
  rosterOf,
  type CharacterDefinition,
  type CharacterId,
} from "@/features/characters";
import { updateSteps } from "@/features/match/model/playback";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { BOARD_PRESETS } from "@/features/shared/presets/boards";
import { MAP_PRESETS } from "@/features/shared/presets/maps";
import { promptedPlayer } from "@/game/domain/core/prompt";
import { botMove } from "@/game/domain/bots/simpleBot";
import type { GameCommand } from "@/game/domain/core/commands";
import { applyCommand, createGame, currentPlayer } from "@/game/domain/core/engine";
import { GameRuleError, type GameErrorCode } from "@/game/domain/core/errors";
import { RULES_VERSION } from "@/game/domain/core/rulesVersion";
import type { GameEvent } from "@/game/domain/core/events";
import type { PlayerId } from "@/game/domain/core/ids";
import { sideOf, validTeams } from "@/game/domain/core/teams";
import { projectEvents, projectState, type Viewers } from "@/game/domain/core/projection";
import { emptyStats, tallyStats, type MatchStats } from "@/game/domain/stats/matchStats";
import type { GameState } from "@/game/domain/types";

/** The request names something that doesn't exist (board, character): the caller's fault, answered with a 400. */
export class BadRequest extends Error {}

/** What the server needs to know about a state without understanding the rules. */
export interface Status {
  finished: boolean;
  winnerId: PlayerId | null;
  /** The winner, with their team when they have one. */
  winnerIds: PlayerId[];
  /** Who the match is waiting on: whoever owes an answer to a prompt, else whoever's turn it is. */
  waitingFor: PlayerId | null;
}

export interface View {
  viewer: Viewers;
  state: GameState;
  events: GameEvent[];
}

export function catalog() {
  return {
    boards: BOARD_PRESETS.map(({ id }) => id),
    maps: MAP_PRESETS.map(({ id }) => id),
    characters: Object.entries(CHARACTERS).flatMap(([id, { playable }]) => (playable ? [id] : [])),
    /** The level that opens each locked character; the others are open from the start. */
    unlockLevels: Object.fromEntries(
      CHARACTER_IDS.flatMap((id) => {
        const { unlockLevel }: CharacterDefinition = CHARACTERS[id];
        return unlockLevel === undefined ? [] : [[id, unlockLevel]];
      }),
    ),
    maxPlayers: MAX_LOCAL_PLAYERS,
  };
}

export function statusOf(state: GameState): Status {
  const finished = state.status === "finished";
  const prompted = promptedPlayer(state);
  return {
    finished,
    winnerId: state.winnerId,
    winnerIds: state.winnerId === null ? [] : sideOf(state.players, state.winnerId).map(({ id }) => id),
    waitingFor: finished ? null : (prompted ?? currentPlayer(state).id),
  };
}

export interface NewMatch {
  board: string;
  characters: readonly string[];
  /** Shown at the table instead of the character's name; null keeps it. */
  names?: readonly (string | null)[];
  /** Each player's team, or null for someone playing alone. */
  teams?: readonly (number | null)[];
  /** Each player's level in the Organizador, which opens cards for their deck; null opens them all. */
  levels?: readonly (number | null)[];
  /** The outfit each player wears; null for the original. */
  looks?: readonly (string | null)[];
  seed: number;
  chargedAbilities?: boolean;
}

export function newMatch({
  board,
  characters,
  names = [],
  teams = [],
  levels = [],
  looks = [],
  seed,
  chargedAbilities = false,
}: NewMatch) {
  const preset = BOARD_PRESETS.find(({ id }) => id === board);
  if (!preset) throw new BadRequest(`Unknown board ${board}`);
  const playable = characters.filter((id): id is CharacterId => isCharacterId(id) && CHARACTERS[id].playable);
  if (playable.length !== characters.length) throw new BadRequest("Unknown character");
  if (characters.length === 0 || characters.length > MAX_LOCAL_PLAYERS) throw new BadRequest("Wrong player count");
  const sides = playable.map((_, index) => teams[index] ?? null);
  if (!validTeams(sides)) throw new BadRequest("Uneven teams");
  const roster = rosterOf(playable).map((entry, index) => ({
    ...entry,
    name: names[index] ?? entry.name,
    team: sides[index],
    level: levels[index],
    look: looks[index],
  }));
  const state = createGame(preset.definition, roster, { seed, chargedAbilities });
  return {
    rules: RULES_VERSION,
    state,
    stats: emptyStats(state.players),
    status: statusOf(state),
    players: roster.map(({ id, name, character }) => ({ id, name, character })),
  };
}

export function viewsFor(state: GameState, events: readonly GameEvent[], viewers: readonly Viewers[]): View[] {
  return viewers.map((viewer) => ({
    viewer,
    state: projectState(state, viewer),
    events: projectEvents(events, viewer, state),
  }));
}

export interface ApplyRequest {
  state: GameState;
  stats: MatchStats;
  command: GameCommand;
  viewers: readonly Viewers[];
}

export type Applied =
  | { ok: false; code: GameErrorCode }
  | {
      ok: true;
      state: GameState;
      events: readonly GameEvent[];
      stats: MatchStats;
      status: Status;
      /** How long the screens take to play it out: the server holds bots and deadlines until then. */
      animationMs: number;
      views: View[];
    };

export function apply({ state, stats, command, viewers }: ApplyRequest): Applied {
  let next;
  try {
    next = applyCommand(state, command);
  } catch (error) {
    if (error instanceof GameRuleError) return { ok: false, code: error.code };
    throw error;
  }
  const steps = updateSteps(next.events, next.state, DEFAULT_TIMINGS);
  return {
    ok: true,
    state: next.state,
    events: next.events,
    stats: tallyStats(stats, next.events),
    status: statusOf(next.state),
    animationMs: steps.reduce((total, { durationMs }) => total + durationMs, 0),
    views: viewsFor(next.state, next.events, viewers),
  };
}

/** The move the computer makes for whoever the match waits on; null once it's over. */
export function botCommand(state: GameState): GameCommand | null {
  const { waitingFor } = statusOf(state);
  return waitingFor === null ? null : botMove(state, waitingFor);
}

/** What happens to a player who ran out of time: a prompt is answered for them, a turn is lost. */
export function timeoutCommand(state: GameState): GameCommand | null {
  const { waitingFor } = statusOf(state);
  if (waitingFor === null) return null;
  const omen = state.pendingDiscard ? null : state.pendingOmen;
  // Neither the Voodoo Doll nor the energy a burning frog costs is ever spent for someone who ran out of time.
  if (omen?.playerId === waitingFor && (omen.kind === "doll" || omen.kind === "douse"))
    return { type: "answerOmen", playerId: waitingFor };
  return promptedPlayer(state) !== null ? botMove(state, waitingFor) : { type: "forfeitTurn", playerId: waitingFor };
}
