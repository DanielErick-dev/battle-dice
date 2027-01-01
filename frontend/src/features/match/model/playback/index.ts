/** Turns each GameEvent into the steps the store plays in order; HANDLERS' type demands one per event (see README.md). */
import { currentPlayer } from "@/game/domain/handlers/shared";
import type { GameEvent } from "@/game/domain/core/events";
import type { GameState, PlayerId } from "@/game/domain/types";
import { riftsOf } from "@/game/domain/characters/zarek/rifts";
import type { PlaybackTimings } from "@/features/shared/config";
import { sealViews, specterViews, type MatchView } from "../matchView";
import { turnSteps } from "./turn";
import { tilesSteps } from "./tiles";
import { cardsSteps } from "./cards";
import { alliesSteps } from "./allies";
import { hellDebtSteps } from "./hellDebt";
import { abilitiesSteps } from "./abilities";
import { bjornSteps } from "./bjorn";
import { causeOf, kageSteps, withJutsu } from "./kage";
import { fairySteps } from "./fairy";
import { seraphielSteps } from "./seraphiel";
import { wardenSteps } from "./warden";
import { auricSteps } from "./auric";
import { seraphCardsSteps } from "./seraphCards";
import { scribeSteps } from "./scribe";
import { arrowRainSteps } from "./arrowRain";
import { cardGambleSteps } from "./cardGamble";
import { voidSteps } from "./void";
import { verdictSteps } from "./verdict";
import { akaneSteps } from "./akane";
import { viniciusSteps } from "./vinicius";
import { tenzaiSteps } from "./tenzai";
import { alchemistSteps } from "./alchemist";
import { alvaSteps } from "./alva";
import { enchantressSteps } from "./enchantress";
import { morwenSteps } from "./morwen";
import { necromancerSteps } from "./necromancer";
import { withHeldFrame } from "./heldFrame";
import { playedTogether } from "./together";
import type { PlaybackStep, StepHandlers } from "./types";

export type { PlaybackStep } from "./types";

const HANDLERS: StepHandlers<GameEvent["type"]> = {
  ...turnSteps,
  ...tilesSteps,
  ...cardsSteps,
  ...alliesSteps,
  ...hellDebtSteps,
  ...abilitiesSteps,
  ...bjornSteps,
  ...kageSteps,
  ...fairySteps,
  ...seraphielSteps,
  ...wardenSteps,
  ...auricSteps,
  ...seraphCardsSteps,
  ...scribeSteps,
  ...arrowRainSteps,
  ...cardGambleSteps,
  ...voidSteps,
  ...verdictSteps,
  ...akaneSteps,
  ...viniciusSteps,
  ...tenzaiSteps,
  ...alchemistSteps,
  ...alvaSteps,
  ...enchantressSteps,
  ...morwenSteps,
  ...necromancerSteps,
};

export function eventToSteps(event: GameEvent, timings: PlaybackTimings): PlaybackStep[] {
  const handler = HANDLERS[event.type] as (event: GameEvent, timings: PlaybackTimings) => PlaybackStep[];
  return handler(event, timings);
}

/** Battle log entries kept on the view; older ones drop off. */
export const LOG_LIMIT = 300;

/** Every step of an update, the sync last; each event is logged as its first step plays (see logged). */
export function updateSteps(events: readonly GameEvent[], state: GameState, timings: PlaybackTimings): PlaybackStep[] {
  const steps: PlaybackStep[] = [];
  let unlogged: GameEvent[] = [];
  let watched: PlayerId | null = null;
  let dancing = false;
  for (let index = 0; index < events.length; index++) {
    const event = events[index];
    if (!event) continue;
    unlogged.push(event);
    if (event.type === "crimsonBallDanced") dancing = true;
    if (event.type === "crimsonBallEnded") dancing = false;
    // Danced back, each is seen in turn instead of all at once.
    const together = dancing ? null : playedTogether(events, index, timings);
    if (together) {
      unlogged.push(...events.slice(index + 1, index + together.count));
      index += together.count - 1;
    }
    const played = together
      ? together.steps
      : withJutsu(
          event,
          causeOf(events, index),
          withHeldFrame(event, eventToSteps(event, pacedFor(event, events[index - 1], timings)), timings),
          timings,
        );
    if (event.type === "playerMoved" && watched !== null && event.playerId !== watched)
      played.unshift(lookAt(event.playerId, timings));
    // The camera stays on the one danced back: the tile they stopped on acts next.
    if (event.type === "playerPushed" && dancing) played.pop();
    watched = watchedAfter(event, watched);
    const [first, ...rest] = played;
    if (!first) continue;
    steps.push(logged(unlogged, first), ...rest);
    unlogged = [];
  }
  steps.push(logged(unlogged, syncStep(state)));
  return steps;
}

/** Whoever the camera is on once `event` has played, as far as the events tell. */
function watchedAfter(event: GameEvent, watched: PlayerId | null): PlayerId | null {
  switch (event.type) {
    case "cardPlayed":
    case "abilityUsed":
    case "diceRolled":
    case "turnChanged":
    case "playerMoved":
    case "crimsonBallDanced":
    case "crimsonBallEnded":
      return event.playerId;
    default:
      return watched;
  }
}

/** A beat for the camera to reach someone moved on another's turn, before they set off. */
function lookAt(playerId: PlayerId, timings: PlaybackTimings): PlaybackStep {
  return { apply: (view) => ({ ...view, movingPlayerId: playerId }), durationMs: timings.pushFocusMs };
}

/** The turn handed on straight after a plain walk waits less: the figure braking to a stop was the beat on it. */
export function pacedFor(event: GameEvent, previous: GameEvent | undefined, timings: PlaybackTimings): PlaybackTimings {
  if (event.type !== "turnChanged" || previous?.type !== "playerMoved" || previous.dash) return timings;
  return { ...timings, turnHandoffMs: Math.min(timings.turnHandoffMs, timings.settledHandoffMs) };
}

/** `step`, writing `events` into the battle log first: the log never runs ahead of the board, nor slows it. */
export function logged(events: readonly GameEvent[], step: PlaybackStep): PlaybackStep {
  if (events.length === 0) return step;
  return { ...step, apply: (view) => step.apply(events.reduce(logEvent, view)) };
}

function logEvent(view: MatchView, event: GameEvent): MatchView {
  if (event.type === "gameRestarted") return { ...view, log: [] };
  return { ...view, log: [...view.log, { id: (view.log.at(-1)?.id ?? 0) + 1, event }].slice(-LOG_LIMIT) };
}

/** Morwen's shape lasts as far as she goes and the eclipse as long as its armour; the rest finishes on its own. */
function settledFx({ fx }: MatchView, { players }: GameState): MatchView["fx"] {
  const { shift, eclipse } = fx;
  const over = eclipse && !players.some(({ id, spectralArmour }) => id === eclipse.playerId && spectralArmour > 0);
  return shift || over ? { ...fx, shift: null, eclipse: over ? null : eclipse } : fx;
}

/** Final step of every update: snaps the view onto the authoritative state; `fx` is left to finish playing. */
function syncStep(state: GameState): PlaybackStep {
  return {
    apply: (view) => ({
      ...view,
      players: state.players,
      activePlayerId: currentPlayer(state).id,
      winnerId: state.winnerId,
      movingPlayerId: null,
      poweredPlayerId: null,
      pendingDiscard: state.pendingDiscard,
      cardsPlayedThisTurn: state.cardsPlayedThisTurn,
      cardGivenThisTurn: state.cardGivenThisTurn,
      bonusTurn: state.bonusTurn,
      abilityInUse: state.abilityInUse,
      pendingWard: state.pendingWard,
      pendingGrace: state.pendingGrace,
      destroyedTraps: state.destroyedTraps,
      pinnedTraps: state.pinnedTraps,
      seals: sealViews(state),
      specters: specterViews(state),
      enchantedTiles: state.enchantedTiles,
      blackFlames: state.blackFlames,
      scarletFlames: state.scarletFlames,
      winter: state.winter,
      rifts: riftsOf(state.board),
      voidScars: state.voidScars,
      floodedTiles: state.floodedTiles,
      crystals: state.crystals,
      hellGates: state.hellGates,
      pendingRaid: state.pendingRaid,
      pendingBluff: state.pendingBluff,
      beasts: state.beasts,
      souls: state.souls,
      dead: state.dead,
      pendingOmen: state.pendingOmen,
      inversion: state.inversion,
      elementals: state.elementals,
      walkEnd: null,
      fx: settledFx(view, state),
    }),
    durationMs: 0,
  };
}
