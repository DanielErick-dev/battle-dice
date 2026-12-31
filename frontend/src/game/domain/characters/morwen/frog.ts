import { isRival } from "../../core/teams";
import { GameRuleError } from "../../core/errors";
import { isUntouchable } from "../../core/playerStatus";
import { moveTo, playerIn, updatePlayer, type Draft } from "../../core/draft";
import { pushPath } from "../../board/paths";
import { resolveLanding } from "../../board/landing";
import { advance } from "../../board/march";
import type { Board, TileId } from "../../board/types";
import type { Player, PlayerId } from "../../core/state";
import { askOmen, beastsOf, dismiss, huntable, isOwnTurn, newBeastId, patchBeast, refusesFood } from "./beasts";
import type { Beast, Frog } from "./types";

export const MAX_FROGS = 2;
export const FROG_ROUNDS = 3;
/** Tiles a swallowed player is spat back. */
export const FROG_SPIT = 10;
export const TADPOLE_SPIT = 5;
export const TADPOLE_ROUNDS = 2;
/** What someone already swallowed pays to walk past. */
export const FROG_FOOD = 3;
/** How far back the Whistle's tongue reaches. */
export const TONGUE_REACH = 5;

const LILY_STEP = 20;
const SHORT_BOARD_LILY_STEP = 5;
const SHORT_BOARD = 60;

/** The fixed tiles where a frog can sit: every 20 (every 5 on the training board). */
export function lilyTiles(board: Board): TileId[] {
  const step = board.finishTile < SHORT_BOARD ? SHORT_BOARD_LILY_STEP : LILY_STEP;
  return Array.from({ length: Math.ceil(board.finishTile / step) - 1 }, (_, index) => (index + 1) * step);
}

export function freeLilies(board: Board, beasts: readonly Beast[]): TileId[] {
  const taken = beasts.flatMap((beast) => (beast.kind === "frog" ? [beast.tile] : []));
  return lilyTiles(board).filter((tile) => !taken.includes(tile));
}

function grownFrogs(beasts: readonly Beast[], owner: PlayerId): Frog[] {
  return beastsOf(beasts, owner, "frog").filter((frog) => frog.form === "grown");
}

/** How many her ability may place now. */
export function frogRoom(beasts: readonly Beast[], owner: PlayerId): number {
  return MAX_FROGS - grownFrogs(beasts, owner).length;
}

export function callFrogs(draft: Draft, owner: PlayerId, tiles: readonly TileId[] = []): void {
  const room = frogRoom(draft.beasts, owner);
  if (room <= 0) throw new GameRuleError("FROGS_FULL");
  const free = freeLilies(draft.state.board, draft.beasts);
  const fits = tiles.length > 0 && tiles.length <= room && new Set(tiles).size === tiles.length;
  if (!fits || tiles.some((tile) => !free.includes(tile))) throw new GameRuleError("INVALID_LILY");
  placeFrogs(draft, owner, tiles, "grown");
}

export function placeFrogs(draft: Draft, owner: PlayerId, tiles: readonly TileId[], form: Frog["form"]): void {
  const roundsLeft = form === "grown" ? FROG_ROUNDS : TADPOLE_ROUNDS;
  const frogs = tiles.map((tile): Frog => {
    return { id: newBeastId(draft), kind: "frog", owner, form, tile, roundsLeft, eaten: [] };
  });
  draft.beasts = [...draft.beasts, ...frogs];
  draft.events.push({
    type: "frogsSummoned",
    playerId: owner,
    frogs: frogs.map(({ id, tile }) => ({ beastId: id, tile, cub: form === "cub" })),
  });
}

/** A forward walk cut short in the first rival frog's mouth; `rest` is what was left of it. */
export function cutAtFrog(
  draft: Draft,
  playerId: PlayerId,
  path: readonly TileId[],
): { path: TileId[]; frog: Frog | null; rest: number } {
  const whole = { path: [...path], frog: null, rest: 0 };
  if (isUntouchable(playerIn(draft, playerId))) return whole;
  const frogs = draft.beasts.filter(
    (beast): beast is Frog => beast.kind === "frog" && isRival(draft.players, playerId, beast.owner),
  );
  const index = path.findIndex((tile) => frogs.some((frog) => frog.tile === tile));
  const frog = frogs.find((candidate) => candidate.tile === path[index]);
  return frog ? { path: path.slice(0, index + 1), frog, rest: path.length - index - 1 } : whole;
}

/** Walked into its mouth: swallowed, unless it already had them once and they can pay. */
export function meetFrog(draft: Draft, playerId: PlayerId, frog: Frog, rest: number): void {
  moveTo(draft, playerId, frog.tile);
  const canPay =
    frog.eaten.includes(playerId) && !refusesFood(draft.players, frog) && playerIn(draft, playerId).energy >= FROG_FOOD;
  if (!canPay) swallow(draft, playerId, frog);
  // Walked there on someone else's turn there is nobody to ask: they pay.
  else if (isOwnTurn(draft, playerId))
    askOmen(draft, { kind: "toll", playerId, beastId: frog.id, rest, cost: FROG_FOOD });
  else payToll(draft, playerId, frog, rest);
}

export function payToll(draft: Draft, playerId: PlayerId, frog: Frog, rest: number): void {
  updatePlayer(draft, playerId, (player) => ({ energy: player.energy - FROG_FOOD }));
  const { owner, id: beastId } = frog;
  draft.events.push({ type: "beastFed", playerId, owner, beastId, beast: "frog", energy: FROG_FOOD });
  if (rest > 0) advance(draft, playerId, rest);
  else resolveLanding(draft, playerId, frog.tile);
}

export function swallow(draft: Draft, playerId: PlayerId, frog: Frog, path?: readonly TileId[]): void {
  updatePlayer(draft, playerId, (player) => ({
    position: frog.tile,
    skipTurns: player.skipTurns + 1,
    swallowed: { beastId: frog.id, back: frog.form === "cub" ? TADPOLE_SPIT : FROG_SPIT },
  }));
  if (!frog.eaten.includes(playerId)) patchBeast(draft, frog, { eaten: [...frog.eaten, playerId] });
  const { owner, id: beastId, tile } = frog;
  draft.events.push({ type: "frogSwallowed", playerId, owner, beastId, tile, ...(path && { path }) });
}

/** Out again and thrown back, as their turn starts or the frog leaves; the tile they fall on does nothing. */
export function spitOut(draft: Draft, playerId: PlayerId): void {
  const { swallowed, position, realmEntry } = playerIn(draft, playerId);
  if (!swallowed) return;
  const path = pushPath(draft.state.board, position, swallowed.back, realmEntry);
  updatePlayer(draft, playerId, () => ({ swallowed: null, position: path.at(-1) ?? position }));
  const owner = draft.beasts.find((beast) => beast.id === swallowed.beastId)?.owner ?? playerId;
  draft.events.push({ type: "frogSpat", playerId, owner, beastId: swallowed.beastId, path });
}

export function sendFrogOff(draft: Draft, frog: Frog): void {
  for (const player of draft.players) if (player.swallowed?.beastId === frog.id) spitOut(draft, player.id);
  dismiss(draft, frog);
}

/** Her turn starts: frogs out of time leave; when her two run out together she picks the one that stays. */
export function tickFrogs(draft: Draft, owner: PlayerId): void {
  for (const frog of beastsOf(draft.beasts, owner, "frog"))
    patchBeast(draft, frog, { roundsLeft: frog.roundsLeft - 1 });
  const done = beastsOf(draft.beasts, owner, "frog").filter((frog) => frog.roundsLeft <= 0);
  const grown = done.filter((frog) => frog.form === "grown");
  if (grown.length === MAX_FROGS) {
    askOmen(draft, { kind: "farewell", playerId: owner, beastIds: grown.map(({ id }) => id) });
  }
  for (const frog of done) if (grown.length < MAX_FROGS || frog.form === "cub") sendFrogOff(draft, frog);
}

/** The frog she picked goes; the other sits on for another FROG_ROUNDS. */
export function bidFarewell(draft: Draft, beastIds: readonly string[], beastId: string | undefined): void {
  if (beastId === undefined || !beastIds.includes(beastId)) throw new GameRuleError("INVALID_BEAST");
  for (const frog of draft.beasts.filter((beast): beast is Frog => beast.kind === "frog")) {
    if (frog.id === beastId) sendFrogOff(draft, frog);
    else if (beastIds.includes(frog.id)) patchBeast(draft, frog, { roundsLeft: FROG_ROUNDS });
  }
}

/** Rivals its tongue can reach: up to TONGUE_REACH tiles behind it. */
export function tongueTargets(board: Board, players: readonly Player[], frog: Frog): Player[] {
  const behind = new Set(pushPath(board, frog.tile, TONGUE_REACH));
  return huntable(board, players, frog.owner).filter(
    (player) => behind.has(player.position) && !isUntouchable(player) && player.warden.clone === null,
  );
}
