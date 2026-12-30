import type { PlayerId } from "@/game/domain/core/ids";
import { canActivateAbility, canPlayCard, canRoll } from "./queries";
import type { MatchView } from "./view";

/** What this screen may do right now; every control that sends a command reads it (see model/README.md). */
export interface ViewerControls {
  /** Whose hand and secrets the screen shows: a pinned seat, whoever's turn it is in hot-seat, null for a spectator. */
  viewerId: PlayerId | null;
  /** The turn is the viewer's (always, in hot-seat): their clock runs and they may pause. */
  ownsTurn: boolean;
  /** Rolling, fusing, burning energy and setting the Void's things down. */
  canRoll: boolean;
  canPlayCard: boolean;
  canActivateAbility: boolean;
  /** Each pending prompt, true when it's waiting and the viewer is the one to answer it. */
  answers: { discard: boolean; ward: boolean; grace: boolean; raid: boolean; bluff: boolean; omen: boolean };
  /** Someone else the screen waits on (their prompt first, then their turn); null when it's up to the viewer. */
  waitingFor: PlayerId | null;
}

/** The player a pending prompt waits on, if any. */
function promptOwner(view: MatchView): PlayerId | null {
  return (
    view.pendingDiscard?.playerId ??
    view.pendingWard?.playerId ??
    view.pendingGrace?.playerId ??
    view.pendingBluff?.playerId ??
    view.pendingOmen?.playerId ??
    view.pendingRaid?.owner ??
    null
  );
}

/** Whoever of `seats` the match waits on, else the next of them to play, whose hand is worth reading meanwhile. */
function shownSeat(view: MatchView, seats: readonly PlayerId[]): PlayerId {
  if (seats.length === 0) return view.activePlayerId;
  const owner = promptOwner(view);
  if (owner !== null && seats.includes(owner)) return owner;
  const turn = view.players.findIndex(({ id }) => id === view.activePlayerId);
  const upcoming = [...view.players.slice(Math.max(0, turn)), ...view.players.slice(0, Math.max(0, turn))];
  return upcoming.find(({ id }) => seats.includes(id))?.id ?? seats[0]!;
}

/** The same screen while it only looks at someone's hand: nothing there can be played. */
export function handsOff(controls: ViewerControls): ViewerControls {
  return { ...controls, ownsTurn: false, canRoll: false, canPlayCard: false, canActivateAbility: false };
}

/**
 * `seats` are the pinned ones, or none in hot-seat, where the screen always speaks for whoever's turn it is.
 * A `spectator` (the party TV) has no seat either, but speaks for no one: it only watches.
 */
export function viewerControls(
  view: MatchView,
  seats: readonly PlayerId[],
  spectator = false,
  bots: readonly PlayerId[] = [],
): ViewerControls {
  // The computer's seats speak for themselves (see model/bots.ts): the screen only watches them.
  const speaksFor = (id: PlayerId | undefined) =>
    !spectator && id !== undefined && !bots.includes(id) && (seats.length === 0 || seats.includes(id));
  const ownsTurn = speaksFor(view.activePlayerId);
  const owner = promptOwner(view);
  const waitingOn = owner ?? view.activePlayerId;
  return {
    viewerId: spectator || (seats.length === 0 && bots.includes(view.activePlayerId)) ? null : shownSeat(view, seats),
    ownsTurn,
    canRoll: ownsTurn && canRoll(view),
    canPlayCard: ownsTurn && canPlayCard(view),
    canActivateAbility: ownsTurn && canActivateAbility(view),
    answers: {
      discard: speaksFor(view.pendingDiscard?.playerId),
      ward: speaksFor(view.pendingWard?.playerId),
      grace: speaksFor(view.pendingGrace?.playerId),
      raid: speaksFor(view.pendingRaid?.owner),
      bluff: speaksFor(view.pendingBluff?.playerId),
      omen: speaksFor(view.pendingOmen?.playerId),
    },
    waitingFor: view.winnerId === null && !speaksFor(waitingOn) ? waitingOn : null,
  };
}
