import { HIDDEN, hideCards, hiddenCard } from "./hidden";
import type { VoidItem } from "../characters/zarek/types";
import { spiesOn } from "../characters/alva/systems";
import { CARD_CATALOG } from "../cards/catalog";
import { NO_ENCHANTRESS } from "../characters/enchantress/types";
import { isUnseen } from "../characters/warden/shadow";
import type { GameEvent } from "./events";
import type { CardInstance, GameState, PendingDiscard, Player, PlayerId } from "./state";

/** Who a projection is for: a seat, or null for a spectator, who sees no secret at all. */
export type ViewerId = PlayerId | null;

/** Nobody may predict dice, shuffles or where hidden traps move next. */
const SEALED_RNG = { seed: 0, counter: 0 } as const;

/**
 * What `viewerId` may know of the match: same shape as GameState so the screen runs on it, secrets swapped
 * for HIDDEN or face-down cards. Only for sending; the rules must keep running on the full state.
 */
export function projectState(state: GameState, viewerId: ViewerId): GameState {
  return {
    ...state,
    players: state.players.map((player) => projectPlayer(state, veiled(state, player, viewerId), viewerId)),
    decks: Object.fromEntries(Object.entries(state.decks).map(([id, cards]) => [id, id === viewerId ? cards : []])),
    pendingDiscard: state.pendingDiscard && projectPendingDiscard(state.pendingDiscard, viewerId),
    // Arrow Rain's pins reveal the hidden traps under them (see characters/archer/).
    hiddenTraps: state.hiddenTraps.filter((tile) => state.pinnedTraps.includes(tile)),
    seals: state.seals.map((seal) => (seal.owner === viewerId ? seal : { ...seal, kind: HIDDEN })),
    // The Warden's shadow traps are his alone to see until they strike.
    specters: state.specters.filter((specter) => specter.owner === viewerId),
    // Tenzai's Breeze Heist is a trap only he knows is armed.
    elementals: {
      ...state.elementals,
      breezes: state.elementals.breezes.filter((breeze) => breeze.owner === viewerId),
    },
    rng: SEALED_RNG,
  };
}

/** An unseen Warden is, to everyone else, where his decoy stands, or at the start and drawn nowhere (see maskView). */
function veiled(state: GameState, player: Player, viewerId: ViewerId): Player {
  if (player.id === viewerId || !isUnseen(player)) return player;
  const { clone } = player.warden;
  // Behind a decoy he's targetable through it, so the decoy shows as a plain Warden (no shadow) to keep the aim legal.
  if (clone !== null) return { ...player, position: clone, warden: { ...player.warden, clone: null, shadow: 0 } };
  return { ...player, position: state.board.startTile };
}

function projectPlayer(state: GameState, player: Player, viewerId: ViewerId): Player {
  const own = player.id === viewerId;
  const viewer = state.players.find((candidate) => candidate.id === viewerId);
  return {
    ...player,
    // Unidade Alva's spyware streams the hand it sits in.
    // Nobody, not even its holder, knows which Sealed Scroll is the true one.
    hand: (own || spiesOn(viewer, player) ? player.hand : hideCards(player.hand)).map(veilScroll),
    // Not even the owner knows the order of their own deck.
    deck: hideCards(player.deck),
    abilityCharge: !own && player.ability === "silentVerdict" ? 0 : player.abilityCharge,
    // The Love Shield lies face down: only she knows it's there.
    enchantress: own ? player.enchantress : NO_ENCHANTRESS,
    zarek: own ? player.zarek : { ...player.zarek, hold: player.zarek.hold.map(hideSeal) },
    // The target knows a prophecy hangs over them; only its writer knows the clauses.
    prophecy:
      player.prophecy && player.prophecy.owner !== viewerId
        ? { ...player.prophecy, clauses: player.prophecy.clauses.map(() => HIDDEN) }
        : player.prophecy,
  };
}

function projectPendingDiscard(pending: PendingDiscard, viewerId: ViewerId): PendingDiscard {
  return {
    ...pending,
    drawn: pending.playerId === viewerId ? pending.drawn : hiddenCard(0),
    queued: pending.queued.map((entry, index) =>
      entry.playerId === viewerId ? entry : { ...entry, card: hiddenCard(index + 1) },
    ),
  };
}

/** A scroll's truth is the Scribe's secret even from the hand holding it: both are shown as genuine. */
function veilScroll(card: CardInstance): CardInstance {
  return card.scroll ? { ...card, scroll: { owner: card.scroll.owner, genuine: true } } : card;
}

function hideSeal(item: VoidItem): VoidItem {
  return item.kind === "seal" ? { ...item, seal: HIDDEN } : item;
}

/** Walks that would give an unseen Warden away. */
/** True when `event` would place one of `hidden` on the board: it names them and carries a tile, path or tiles. */
export function placesHidden(event: GameEvent, hidden: ReadonlySet<PlayerId>): boolean {
  // His decoy's walk and its bursting happen where everyone already sees it.
  if (hidden.size === 0 || event.type === "cloneWalked" || event.type === "cloneShattered") return false;
  const fields = event as Record<string, unknown>;
  const placed = "tile" in fields || "path" in fields || "tiles" in fields || "to" in fields;
  if (!placed) return false;
  const named = [
    fields.playerId,
    fields.targetId,
    ...[fields.pulled, fields.victims].flatMap((list) => (Array.isArray(list) ? list : [])),
  ];
  return named.some((id) => typeof id === "string" && hidden.has(id));
}

/** One command's events as `viewerId` sees them, minus secrets and whatever places a still-unseen Warden (`state`). */
export function projectEvents(events: readonly GameEvent[], viewerId: ViewerId, state?: GameState): GameEvent[] {
  const unseen = new Set(
    (state?.players ?? []).filter((player) => player.id !== viewerId && isUnseen(player)).map((player) => player.id),
  );
  return events.filter((event) => !placesHidden(event, unseen)).flatMap((event) => projectEvent(event, viewerId));
}

function projectEvent(event: GameEvent, viewerId: ViewerId): GameEvent[] {
  switch (event.type) {
    case "cardDrawn":
    case "discardRequired":
      return [event.playerId === viewerId ? event : { ...event, card: hiddenCard(0) }];
    case "cardDiscarded":
      // The discarded card lands face up on the pile; the hand left behind doesn't, and its scrolls stay veiled.
      return [{ ...event, hand: event.playerId === viewerId ? event.hand.map(veilScroll) : hideCards(event.hand) }];
    case "cardsStolen":
      return [
        viewerId === event.playerId || viewerId === event.from
          ? { ...event, cards: event.cards.map(veilScroll), discarded: event.discarded.map(veilScroll) }
          : { ...event, cards: hideCards(event.cards), discarded: hideCards(event.discarded) },
      ];
    case "cardPlayed":
      // A secret card (the Love Shield) shows only as a card played face down.
      return [
        CARD_CATALOG[event.card.cardId].secret && event.playerId !== viewerId
          ? { ...event, card: hiddenCard(0) }
          : event,
      ];
    case "breezeArmed":
    case "breezeFaded":
    case "spectersSummoned":
    case "loveShieldSet":
      return event.playerId === viewerId ? [event] : [];
    case "prophecyJudged":
      return [
        event.owner === viewerId
          ? event
          : { ...event, clauses: event.clauses.map(() => HIDDEN), met: event.met.map(() => HIDDEN) },
      ];
    case "abilityReady":
      return event.ability === "silentVerdict" && event.playerId !== viewerId ? [] : [event];
    case "voidSwallowed":
    case "voidCast":
    case "voidSeized":
    case "voidEchoed":
      return [event.playerId === viewerId ? event : { ...event, item: hideSeal(event.item) }];
    default:
      return [event];
  }
}
