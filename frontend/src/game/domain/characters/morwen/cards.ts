import { GameRuleError, type GameErrorCode } from "../../core/errors";
import { isUntouchable } from "../../core/playerStatus";
import { playerIn, type Draft } from "../../core/draft";
import { breakLoose } from "../../board/harm";
import { walkPath } from "../../board/paths";
import { resolveLanding } from "../../board/landing";
import { advance, distanceBetween } from "../../board/march";
import type { Board, TileId } from "../../board/types";
import type { CardId } from "../../cards/catalog";
import type { GameState, Player, PlayerId } from "../../core/state";
import { beastsOf, huntable, isOwnTurn, onMainPath, patchMorwen, progressOf } from "./beasts";
import { freeLilies, lilyTiles, placeFrogs, pondsOf, swallow, tongueTargets } from "./frog";
import { spiderlingTarget, tieSpiderling, tugWebs, yank } from "./spider";
import { bite, callWolf, retargetWolves } from "./wolf";
import { BEASTS, type Beast, type BeastKind } from "./types";

/** Whistle: how far the spider pulls. */
export const WHISTLE_YANK = 3;
/** Metamorphosis: how far the she-wolf scents a rival, and how far she runs with none in reach. */
export const SHE_WOLF_REACH = 20;
export const SHE_WOLF_RUN = 10;
export const CLING_REACH = 10;
export const CLING_ROUNDS = 2;
export const MOON_ROUNDS = 2;

type Table = Pick<GameState, "board" | "players" | "beasts" | "blackFlames" | "scarletFlames">;

/** Each of her beasts the Whistle can stir now, with whom a frog could reach. */
export function whistleOptions(
  { board, players, beasts }: Pick<Table, "board" | "players" | "beasts">,
  playerId: PlayerId,
) {
  return beasts
    .filter((beast) => beast.owner === playerId)
    .map((beast) => ({ beast, targets: beast.kind === "frog" ? tongueTargets(board, players, beast) : [] }))
    .filter(({ beast, targets }) => {
      if (beast.kind === "wolf") return huntable(board, players, playerId).length > 0;
      return beast.kind === "spider" || targets.length > 0;
    });
}

/** The kinds of her beasts on the board that have no young yet and could have one. */
export function broodKinds(table: Table, playerId: PlayerId): BeastKind[] {
  const { board, players, beasts } = table;
  return BEASTS.filter((kind) => {
    const pack: readonly Beast[] = beastsOf(beasts, playerId, kind);
    if (pack.length === 0) return false;
    if (kind === "spider") return webFor(table, playerId) !== null;
    const young = pack.some((beast) => beast.kind !== "spider" && beast.form === "cub");
    if (young) return false;
    return kind === "wolf" ? huntable(board, players, playerId).length > 0 : freeLilies(table).length > 0;
  });
}

function webFor({ board, players, beasts }: Pick<Table, "board" | "players" | "beasts">, playerId: PlayerId) {
  for (const spider of beastsOf(beasts, playerId, "spider")) {
    const targetId = spider.cub ? null : spiderlingTarget(board, players, spider);
    if (targetId) return { spider, targetId };
  }
  return null;
}

/** The rival just ahead the she-spider can cling to. */
export function clingHost(board: Board, players: readonly Player[], playerId: PlayerId): Player | null {
  const her = players.find((player) => player.id === playerId);
  if (!her || !onMainPath(board, her)) return null;
  const host = huntable(board, players, playerId)
    .filter((player) => progressOf(board, player) > progressOf(board, her))
    .at(-1);
  if (!host || isUntouchable(host) || host.warden.clone !== null) return null;
  return distanceBetween(board, her, host) <= CLING_REACH ? host : null;
}

export function nextLily(board: Board, player: Player): TileId | null {
  if (!onMainPath(board, player)) return null;
  return lilyTiles(board).find((tile) => tile > progressOf(board, player)) ?? null;
}

/** The shapes she could take now; the she-wolf can always run. */
export function shapes({ board, players }: Pick<Table, "board" | "players">, playerId: PlayerId): BeastKind[] {
  const her = players.find((player) => player.id === playerId);
  if (!her || !onMainPath(board, her)) return [];
  return BEASTS.filter((form) => {
    if (form === "frog") return nextLily(board, her) !== null;
    return form === "wolf" || clingHost(board, players, playerId) !== null;
  });
}

export function morwenBlocker(table: Table, player: Player, cardId: CardId): GameErrorCode | null {
  const grownWolf = beastsOf(table.beasts, player.id, "wolf").some(({ form }) => form === "grown");
  const twin = beastsOf(table.beasts, player.id, "wolf").some(({ form }) => form === "twin");
  switch (cardId) {
    case "whistle":
      return whistleOptions(table, player.id).length > 0 ? null : "NO_BEAST";
    case "preyScent":
      if (!grownWolf) return "NO_WOLF";
      if (twin) return "TWIN_ALREADY_OUT";
      return huntable(table.board, table.players, player.id).length > 0 ? null : "NO_PREY";
    case "metamorphosis":
      return shapes(table, player.id).length > 0 ? null : "BEASTS_STAY_OUT";
    case "brood":
      return broodKinds(table, player.id).length > 0 ? null : "NO_BEAST";
    default:
      return null;
  }
}

const tableOf = (draft: Draft): Table => ({ ...pondsOf(draft), players: draft.players });

/** One of her beasts acts out of turn, without spending any of its rounds. */
export function whistle(draft: Draft, playerId: PlayerId, beastId?: string, targetId?: PlayerId): void {
  retargetWolves(draft);
  const options = whistleOptions(tableOf(draft), playerId);
  // Forced on her by someone else (the Cursed Hand), nobody picked: the first that can.
  const option = isOwnTurn(draft, playerId) ? options.find(({ beast }) => beast.id === beastId) : options[0];
  if (!option) throw new GameRuleError("INVALID_BEAST");
  const { beast, targets } = option;
  const victim = isOwnTurn(draft, playerId) ? targets.find(({ id }) => id === targetId) : targets[0];
  if (beast.kind === "frog" && !victim) throw new GameRuleError("INVALID_TARGET");
  draft.events.push({ type: "beastWhistled", playerId, beastId: beast.id, beast: beast.kind });
  if (beast.kind === "wolf") bite(draft, beast, false);
  else if (beast.kind === "spider") yank(draft, beast, WHISTLE_YANK);
  else if (victim) {
    breakLoose(draft, victim.id);
    swallow(draft, victim.id, beast, walkPath(draft.state.board, victim.position, reachOf(draft, victim, beast.tile)));
  }
}

function reachOf(draft: Draft, victim: Player, tile: TileId): number {
  return walkPath(draft.state.board, victim.position, draft.state.board.tiles.length).indexOf(tile) + 1;
}

/** Prey Scent: a second wolf steps out of the first. */
export function scentPrey(draft: Draft, playerId: PlayerId): void {
  retargetWolves(draft);
  const wolf = beastsOf(draft.beasts, playerId, "wolf").find(({ form }) => form === "grown");
  if (wolf) callWolf(draft, playerId, "twin", wolf);
}

/** The Brood: one of the young per kind of beast she has out. */
export function brood(draft: Draft, playerId: PlayerId): void {
  for (const kind of broodKinds(tableOf(draft), playerId)) {
    if (kind === "wolf") callWolf(draft, playerId, "cub");
    else if (kind === "spider") {
      const web = webFor(tableOf(draft), playerId);
      if (web) tieSpiderling(draft, web.spider, web.targetId);
    } else hatchTadpole(draft, playerId);
  }
}

/** On the first free lily ahead of the leader, where someone is about to pass; else the last free one. */
function hatchTadpole(draft: Draft, playerId: PlayerId): void {
  const { board } = draft.state;
  const free = freeLilies(pondsOf(draft));
  const [leader] = huntable(board, draft.players, playerId);
  const tile = free.find((lily) => leader && lily > progressOf(board, leader)) ?? free.at(-1);
  if (tile !== undefined) placeFrogs(draft, playerId, [tile], "cub");
}

/** She takes a beast's shape instead of rolling, and is herself again where she stops. */
export function metamorphose(draft: Draft, playerId: PlayerId, form: BeastKind | undefined): void {
  const able = shapes(tableOf(draft), playerId);
  const own = isOwnTurn(draft, playerId);
  const shape = own ? form : able[0];
  if (!shape || !able.includes(shape)) {
    if (!own) return;
    throw new GameRuleError("INVALID_FORM");
  }
  if (own) draft.turnSpent = true;
  draft.events.push({ type: "morwenShifted", playerId, form: shape });
  if (shape === "wolf") advance(draft, playerId, sheWolfRun(draft, playerId));
  else if (shape === "frog") leap(draft, playerId);
  else cling(draft, playerId);
}

/** Up to right behind the first rival ahead with room to run to; SHE_WOLF_RUN with nobody within reach. */
function sheWolfRun(draft: Draft, playerId: PlayerId): number {
  const { board } = draft.state;
  const her = playerIn(draft, playerId);
  const way = walkPath(board, her.position, SHE_WOLF_REACH, her.realmEntry);
  const rivals = new Set(huntable(board, draft.players, playerId).map(({ position }) => position));
  const steps = way.findIndex((tile, index) => index > 0 && rivals.has(tile));
  return steps > 0 ? steps : SHE_WOLF_RUN;
}

function leap(draft: Draft, playerId: PlayerId): void {
  const { position } = playerIn(draft, playerId);
  const to = nextLily(draft.state.board, playerIn(draft, playerId));
  if (to === null) return;
  draft.events.push({ type: "morwenLeapt", playerId, from: position, to });
  resolveLanding(draft, playerId, to);
}

function cling(draft: Draft, playerId: PlayerId): void {
  const host = clingHost(draft.state.board, draft.players, playerId);
  if (!host) return;
  patchMorwen(draft, playerId, { cling: { target: host.id, rounds: CLING_ROUNDS } });
  draft.events.push({ type: "morwenClung", playerId, targetId: host.id, rounds: CLING_ROUNDS });
  const before = playerIn(draft, playerId).position;
  tugWebs(draft);
  const { position } = playerIn(draft, playerId);
  if (position !== before) resolveLanding(draft, playerId, position);
}

export function raiseMoon(draft: Draft, playerId: PlayerId): void {
  patchMorwen(draft, playerId, { moon: MOON_ROUNDS });
  draft.events.push({ type: "crimsonMoonRose", playerId, rounds: MOON_ROUNDS });
}
