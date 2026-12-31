import { HIDDEN, hideCards, hiddenCard } from "./hidden";
import type { VoidItem } from "../characters/zarek/types";
import { spiesOn } from "../characters/alva/systems";
import { CARD_CATALOG, type CardId } from "../cards/catalog";
import { NO_ENCHANTRESS } from "../characters/enchantress/types";
import { isUnseen } from "../characters/warden/shadow";
import type { Beast, Dragged } from "../characters/morwen/types";
import { sharesSecrets } from "./teams";
import type { GameEvent } from "./events";
import type { CardInstance, GameState, Held, PendingDiscard, Player, PlayerId } from "./state";

/** Who a projection is for: a seat, or null for a spectator, who sees no secret at all. */
export type ViewerId = PlayerId | null;

/** One viewer, or every seat played on the same screen, which sees what each of them does. */
export type Viewers = ViewerId | readonly PlayerId[];

function eyesOf(viewers: Viewers): readonly PlayerId[] {
  if (viewers === null) return [];
  return typeof viewers === "string" ? [viewers] : viewers;
}

/** Nobody may predict dice, shuffles or where hidden traps move next. */
const SEALED_RNG = { seed: 0, counter: 0 } as const;

/**
 * What `viewers` may know of the match: same shape as GameState so the screen runs on it, secrets swapped
 * for HIDDEN or face-down cards. Only for sending; the rules must keep running on the full state.
 */
export function projectState(state: GameState, viewers: Viewers): GameState {
  const eyes = eyesOf(viewers);
  const shared = (owner: PlayerId) => eyes.some((id) => sharesSecrets(state.players, id, owner));
  const unseen = new Set(state.players.filter((player) => isUnseen(player) && !shared(player.id)).map(({ id }) => id));
  return {
    ...state,
    beasts: veilWebs(state.beasts, unseen),
    players: state.players.map((player) => projectPlayer(state, veiled(state, player, shared(player.id)), eyes)),
    decks: Object.fromEntries(Object.entries(state.decks).map(([id, cards]) => [id, eyes.includes(id) ? cards : []])),
    pendingWard: withoutHeld(state.pendingWard),
    pendingGrace: withoutHeld(state.pendingGrace),
    pendingBluff: withoutHeld(state.pendingBluff),
    pendingOmen: withoutHeld(state.pendingOmen),
    pendingDiscard: state.pendingDiscard && projectPendingDiscard(state.pendingDiscard, eyes),
    // Arrow Rain's pins reveal the hidden traps under them (see characters/archer/).
    hiddenTraps: state.hiddenTraps.filter((tile) => state.pinnedTraps.includes(tile)),
    seals: state.seals.map((seal) => (shared(seal.owner) ? seal : { ...seal, kind: HIDDEN })),
    // The Warden's shadow traps are his side's alone to see until they strike.
    specters: state.specters.filter((specter) => shared(specter.owner)),
    // Tenzai's Breeze Heist is a trap only his side knows is armed.
    elementals: {
      ...state.elementals,
      breezes: state.elementals.breezes.filter((breeze) => shared(breeze.owner)),
    },
    rng: SEALED_RNG,
  };
}

/** The cards waiting behind a prompt are nobody's to see until they are asked about. */
function withoutHeld<P extends Held>(pending: P | null): P | null {
  if (!pending?.overflow) return pending;
  const shown = { ...pending };
  delete shown.overflow;
  return shown;
}

/** An unseen Warden is, to his rivals, where his decoy stands, or at the start and drawn nowhere (see maskView). */
function veiled(state: GameState, player: Player, shared: boolean): Player {
  if (!isUnseen(player) || shared) return player;
  const { clone } = player.warden;
  // Behind a decoy he's targetable through it, so the decoy shows as a plain Warden (no shadow) to keep the aim legal.
  if (clone !== null)
    return { ...player, position: clone, realmEntry: null, warden: { ...player.warden, clone: null, shadow: 0 } };
  return { ...player, position: state.board.startTile, realmEntry: null };
}

function projectPlayer(state: GameState, player: Player, eyes: readonly PlayerId[]): Player {
  const own = eyes.includes(player.id);
  const sees = (owner: PlayerId) => eyes.some((id) => sharesSecrets(state.players, id, owner));
  const shared = sees(player.id);
  const spied = state.players.some((viewer) => eyes.includes(viewer.id) && spiesOn(viewer, player));
  return {
    ...player,
    // Unidade Alva's spyware streams the hand it sits in.
    // Nobody, not even its holder, knows which Sealed Scroll is the true one.
    hand: (own || spied ? player.hand : hideCards(player.hand)).map(veilCard),
    // Not even the owner knows the order of their own deck.
    deck: hideCards(player.deck),
    discard: own ? player.discard : player.discard.map(hideSecret),
    // How close an ability is, only its side knows.
    abilityCharge: shared ? player.abilityCharge : 0,
    // The Love Shield lies face down: only her side knows it's there.
    enchantress: shared ? player.enchantress : NO_ENCHANTRESS,
    zarek: shared ? player.zarek : { ...player.zarek, hold: player.zarek.hold.map(hideSeal) },
    // The target knows a prophecy hangs over them; only its writer's side knows the clauses.
    prophecy:
      player.prophecy && !sees(player.prophecy.owner)
        ? { ...player.prophecy, clauses: player.prophecy.clauses.map(() => HIDDEN) }
        : player.prophecy,
  };
}

/** A secret card someone else played lies face down on their pile too, keeping its uid (the graveyard lists it). */
function hideSecret(card: CardInstance): CardInstance {
  return CARD_CATALOG[card.cardId].secret ? { ...hiddenCard(0), uid: card.uid } : dropBluffs(card);
}

function projectPendingDiscard(pending: PendingDiscard, eyes: readonly PlayerId[]): PendingDiscard {
  return {
    ...pending,
    drawn: eyes.includes(pending.playerId) ? veilCard(pending.drawn) : hiddenCard(0),
    queued: pending.queued.map((entry, index) =>
      eyes.includes(entry.playerId) ? dropBluffs(entry) : { ...entry, card: hiddenCard(index + 1) },
    ),
  };
}

/** A scroll's truth is the Scribe's secret even from the hand holding it: both are shown as genuine. */
function veilCard(card: CardInstance): CardInstance {
  const seen = dropBluffs(card);
  return seen.scroll ? { ...seen, scroll: { owner: seen.scroll.owner, genuine: true } } : seen;
}

/** Nobody is told which cards the Jester bluffed, least of all whoever holds them; untouched when there are none. */
function dropBluffs<T>(value: T): T {
  return carriesBluff(value) ? withoutBluffs(value) : value;
}

function withoutBluffs<T>(value: T): T {
  if (Array.isArray(value)) return value.map(withoutBluffs) as T;
  if (typeof value !== "object" || value === null) return value;
  const copy: Record<string, unknown> = {};
  for (const [key, held] of Object.entries(value)) if (key !== "bluffedBy") copy[key] = withoutBluffs(held);
  return copy as T;
}

function carriesBluff(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  if ("bluffedBy" in value) return true;
  for (const key in value) if (carriesBluff((value as Record<string, unknown>)[key])) return true;
  return false;
}

function hideSeal(item: VoidItem): VoidItem {
  return item.kind === "seal" ? { ...item, seal: HIDDEN } : item;
}

/** A web tells where everyone in it stands: an unseen Warden is left out of it. */
export function veilWebs(beasts: readonly Beast[], hidden: ReadonlySet<PlayerId>): readonly Beast[] {
  if (hidden.size === 0) return beasts;
  return beasts.map((beast) => {
    if (beast.kind !== "spider" || !beast.targets.some((id) => hidden.has(id))) return beast;
    return {
      ...beast,
      targets: beast.targets.filter((id) => !hidden.has(id)),
      spots: Object.fromEntries(Object.entries(beast.spots).filter(([id]) => !hidden.has(id))),
      cub: beast.cub && hidden.has(beast.cub.target) ? null : beast.cub,
    };
  });
}

/** The others' pull still shows; his own is dropped. */
function veilDragged(event: GameEvent, hidden: ReadonlySet<PlayerId>): GameEvent {
  if (!("dragged" in event) || !event.dragged.some(({ playerId }: Dragged) => hidden.has(playerId))) return event;
  return { ...event, dragged: event.dragged.filter(({ playerId }: Dragged) => !hidden.has(playerId)) };
}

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

/** One command's events as `viewers` see them, minus secrets and whatever places a still-unseen Warden (`state`). */
export function projectEvents(events: readonly GameEvent[], viewers: Viewers, state?: GameState): GameEvent[] {
  const eyes = eyesOf(viewers);
  const shared = (owner: PlayerId) => eyes.some((id) => owner === id || sharesSecrets(state?.players ?? [], id, owner));
  const unseen = new Set(
    (state?.players ?? []).filter((player) => isUnseen(player) && !shared(player.id)).map((player) => player.id),
  );
  return events
    .filter((event) => !placesHidden(event, unseen))
    .flatMap((event) => projectEvent(dropBluffs(veilDragged(event, unseen)), eyes, shared));
}

/** Names no card meant to stay secret (see CardDefinition.secret). */
export function veilName<T extends { cardId?: string | null }>(event: T): T {
  const secret = event.cardId ? CARD_CATALOG[event.cardId as CardId]?.secret : false;
  return secret ? { ...event, cardId: hiddenCard(0).cardId } : event;
}

/** `shared` says whose secrets the viewers are in on: their own and their team's. */
function projectEvent(event: GameEvent, eyes: readonly PlayerId[], shared: (owner: PlayerId) => boolean): GameEvent[] {
  switch (event.type) {
    case "cardDrawn":
    case "discardRequired":
      return [eyes.includes(event.playerId) ? event : { ...event, card: hiddenCard(0) }];
    case "cardGiven":
      return [
        eyes.includes(event.playerId) || eyes.includes(event.targetId)
          ? { ...event, card: veilCard(event.card) }
          : { ...event, card: hiddenCard(0) },
      ];
    case "cardDiscarded":
      // The discarded card lands face up on the pile; the hand left behind doesn't, and its scrolls stay veiled.
      return [{ ...event, hand: eyes.includes(event.playerId) ? event.hand.map(veilCard) : hideCards(event.hand) }];
    case "cardsStolen":
      return [
        eyes.includes(event.playerId) || eyes.includes(event.from)
          ? { ...event, cards: event.cards.map(veilCard), discarded: event.discarded.map(veilCard) }
          : { ...event, cards: hideCards(event.cards), discarded: hideCards(event.discarded) },
      ];
    case "cardPlayed":
      // A secret card (the Love Shield, the Bluff) shows only as a card played face down.
      return [
        CARD_CATALOG[event.card.cardId].secret && !shared(event.playerId)
          ? { ...event, card: hiddenCard(0), targetId: null }
          : event,
      ];
    case "cardBlocked":
    case "loveRefused":
    case "bluffCalled":
      return [shared(event.playerId) ? event : veilName(event)];
    case "loveShieldStruck":
    case "verdictPassed":
      return [shared(event.attackerId) ? event : veilName(event)];
    case "handSpasm":
      return [shared(event.targetId) ? event : veilName(event)];
    case "breezeArmed":
    case "breezeFaded":
    case "spectersSummoned":
    case "loveShieldSet":
    case "bluffPlanted":
      return shared(event.playerId) ? [event] : [];
    case "prophecyJudged":
      return [
        shared(event.owner)
          ? event
          : { ...event, clauses: event.clauses.map(() => HIDDEN), met: event.met.map(() => HIDDEN) },
      ];
    case "abilityReady":
      return shared(event.playerId) ? [event] : [];
    case "voidSwallowed":
    case "voidCast":
    case "voidSeized":
    case "voidEchoed":
      return [shared(event.playerId) ? event : { ...event, item: hideSeal(event.item) }];
    default:
      return [event];
  }
}
