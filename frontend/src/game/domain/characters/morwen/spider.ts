import { aimAbility } from "../../abilities/aim";
import { GameRuleError } from "../../core/errors";
import { isUntouchable } from "../../core/playerStatus";
import { moveTo, playerIn, type Draft } from "../../core/draft";
import { pushPath, walkPath } from "../../board/paths";
import { aimedAtClone } from "../warden/shadow";
import { distanceBetween } from "../../board/march";
import type { Board } from "../../board/types";
import type { Player, PlayerId } from "../../core/state";
import { dismiss, huntable, newBeastId, onMainPath, patchBeast, patchMorwen, progressOf } from "./beasts";
import type { Beast, Dragged, Spider } from "./types";

/** How close two rivals must be to be tied, and the most the web lets them drift apart. */
export const WEB_REACH = 10;
export const WEB_SLACK = 3;
export const WEB_ROUNDS = 3;
/** After WEB_CALM rounds with nobody going back, it pulls everyone WEB_YANK back, once. */
export const WEB_CALM = 2;
export const WEB_YANK = 5;
/** Alone in the web: tiles off each of their rolls. */
export const WEB_DRAG = 1;
export const SPIDERLING_ROUNDS = 2;

function isSpider(beast: Beast): beast is Spider {
  return beast.kind === "spider";
}

export function websOn(beasts: readonly Beast[], playerId: PlayerId): Spider[] {
  return beasts.filter(isSpider).filter((spider) => spider.targets.includes(playerId));
}

/** Tiles off the roll of someone caught on their own. */
export function webDrag(beasts: readonly Beast[], playerId: PlayerId): number {
  return websOn(beasts, playerId).filter((spider) => spider.targets.length === 1).length * WEB_DRAG;
}

/** Every pair of rivals close enough to be tied together. */
export function webPairs(board: Board, players: readonly Player[], owner: PlayerId): [Player, Player][] {
  const prey = huntable(board, players, owner);
  return prey.flatMap((first, index) =>
    prey
      .slice(index + 1)
      .filter((second) => distanceBetween(board, first, second) <= WEB_REACH)
      .map((second): [Player, Player] => [first, second]),
  );
}

/** A single rival can only be picked when no two of them are close enough. */
export function callSpider(draft: Draft, owner: PlayerId, targetIds: readonly PlayerId[] | undefined): void {
  const { board } = draft.state;
  const pairs = webPairs(board, draft.players, owner);
  const wanted = [...new Set(targetIds ?? [])];
  const pair = pairs.some((tied) => tied.every(({ id }) => wanted.includes(id)));
  const single = pairs.length === 0 && huntable(board, draft.players, owner).some(({ id }) => id === wanted[0]);
  if (wanted.length !== (pairs.length > 0 ? 2 : 1) || !(pair || single)) throw new GameRuleError("INVALID_TARGET");

  // Whoever is protected slips out: the web closes on the other one alone, or is lost.
  const caught: PlayerId[] = [];
  let weaver = owner;
  let judged = false;
  // One cast is one attack to Themis; with her in the web, it's the one aimed at her.
  const isJudge = (id: PlayerId) => playerIn(draft, id).ability === "silentVerdict";
  for (const id of wanted.sort((a, b) => Number(isJudge(b)) - Number(isJudge(a)))) {
    if (aimedAtClone(draft, owner, id)) continue;
    const aim = aimAbility(draft, owner, playerIn(draft, id), "beastCall", { judged });
    judged = true;
    if (!aim) continue;
    // Turned by Themis, the web is hers and closes on Morwen.
    if (aim.turned) {
      weaver = aim.by;
      caught.splice(0, caught.length, aim.at);
      break;
    }
    if (!caught.includes(aim.at)) caught.push(aim.at);
  }
  if (caught.length > 0) weave(draft, weaver, caught);
}

function weave(draft: Draft, owner: PlayerId, targets: readonly PlayerId[]): void {
  const dragged = gather(draft, targets);
  const spider: Spider = {
    id: newBeastId(draft),
    kind: "spider",
    owner,
    targets,
    roundsLeft: WEB_ROUNDS,
    calm: 0,
    stirred: false,
    yanked: false,
    spots: spotsOf(draft, targets),
    cub: null,
  };
  draft.beasts = [...draft.beasts, spider];
  draft.events.push({ type: "spiderSummoned", playerId: owner, beastId: spider.id, targetIds: targets, dragged });
}

/** Everyone further than the slack ahead of the rearmost comes down to it. */
function gather(draft: Draft, targets: readonly PlayerId[]): Dragged[] {
  const { board } = draft.state;
  const [rear, ...others] = targets
    .map((id) => playerIn(draft, id))
    .sort((a, b) => progressOf(board, a) - progressOf(board, b));
  if (!rear) return [];
  return others.flatMap((player) => drag(draft, player, distanceBetween(board, rear, player) - WEB_SLACK, "back"));
}

function drag(draft: Draft, player: Player, tiles: number, way: "back" | "ahead"): Dragged[] {
  if (tiles <= 0 || isUntouchable(player)) return [];
  const step = way === "back" ? pushPath : walkPath;
  const path = step(draft.state.board, player.position, tiles, player.realmEntry);
  if (path.length === 0) return [];
  moveTo(draft, player.id, path.at(-1) ?? player.position);
  return [{ playerId: player.id, path }];
}

function spotsOf(draft: Draft, targets: readonly PlayerId[]): Spider["spots"] {
  return Object.fromEntries(targets.map((id) => [id, playerIn(draft, id).position]));
}

/** After any move: whoever moved drags the rest of their web, and a clinging Morwen is towed. */
export function tugWebs(draft: Draft): void {
  // Webs sharing someone tug each other: a few passes settle them.
  for (let pass = 0; pass <= draft.players.length; pass++) {
    const moved = draft.beasts.filter(isSpider).map((spider) => tug(draft, spider));
    if (!moved.includes(true)) break;
  }
  towMorwen(draft);
}

function tug(draft: Draft, spider: Spider): boolean {
  const { board } = draft.state;
  const caught = spider.targets.map((id) => playerIn(draft, id));
  // Taken to heaven or hell, they tear the thread and the spider is gone.
  if (caught.some((player) => !onMainPath(board, player))) {
    dismiss(draft, spider, { snapped: true });
    return false;
  }
  const shift = (player: Player) =>
    progressOf(board, player) - progressOf(board, { ...player, position: spider.spots[player.id] ?? player.position });
  const [mover] = [...caught].sort(
    (a, b) => Math.abs(shift(b)) - Math.abs(shift(a)) || progressOf(board, b) - progressOf(board, a),
  );
  if (!mover) return false;
  const stirred = spider.stirred || caught.some((player) => draft.wentBack?.has(player.id));
  if (shift(mover) === 0) {
    if (stirred !== spider.stirred) patchBeast(draft, spider, { stirred });
    return false;
  }
  let dragged = false;
  for (const other of caught.filter((player) => player.id !== mover.id)) {
    const way = progressOf(board, other) < progressOf(board, mover) ? "ahead" : "back";
    for (const { playerId, path } of drag(draft, other, distanceBetween(board, mover, other) - WEB_SLACK, way)) {
      dragged = true;
      draft.events.push({
        type: "webTugged",
        playerId,
        by: mover.id,
        owner: spider.owner,
        beastId: spider.id,
        path,
      });
    }
  }
  patchBeast(draft, spider, { stirred, spots: spotsOf(draft, spider.targets) });
  return dragged;
}

/** Everyone in the web pulled back `tiles` together. */
export function yank(draft: Draft, spider: Spider, tiles: number): void {
  const dragged = spider.targets.flatMap((id) => drag(draft, playerIn(draft, id), tiles, "back"));
  draft.events.push({ type: "webYanked", owner: spider.owner, beastId: spider.id, tiles, dragged });
  patchBeast(draft, spider, { calm: 0, spots: spotsOf(draft, spider.targets) });
}

/** Its owner's turn starts: a round gone by. */
export function tickSpider(draft: Draft, spider: Spider): void {
  const stirred = spider.stirred || spider.targets.some((id) => draft.wentBack?.has(id));
  const calm = stirred ? 0 : spider.calm + 1;
  let next = patchBeast(draft, spider, { roundsLeft: spider.roundsLeft - 1, calm, stirred: false });
  if (next.targets.length > 1 && !next.yanked && next.calm >= WEB_CALM) {
    next = patchBeast(draft, next, { yanked: true });
    yank(draft, next, WEB_YANK);
    next = draft.beasts.find((beast): beast is Spider => beast.id === spider.id && isSpider(beast)) ?? next;
  }
  if (next.roundsLeft <= 0) {
    dismiss(draft, next);
    return;
  }
  if (!next.cub) return;
  if (next.cub.roundsLeft > 1) {
    patchBeast(draft, next, { cub: { ...next.cub, roundsLeft: next.cub.roundsLeft - 1 } });
    return;
  }
  const { target } = next.cub;
  const targets = next.targets.filter((id) => id !== target);
  patchBeast(draft, next, { cub: null, targets, spots: spotsOf(draft, targets) });
  draft.events.push({ type: "spiderlingLeft", owner: next.owner, beastId: next.id, targetId: target });
}

/** The nearest rival still free of `spider`'s web, close enough for a spiderling. */
export function spiderlingTarget(board: Board, players: readonly Player[], spider: Spider): PlayerId | null {
  const caught = players.filter((player) => spider.targets.includes(player.id));
  const reach = (player: Player) => Math.min(...caught.map((held) => distanceBetween(board, held, player)));
  const [nearest] = huntable(board, players, spider.owner)
    .filter((player) => !spider.targets.includes(player.id) && !isUntouchable(player) && player.warden.clone === null)
    .filter((player) => reach(player) <= WEB_REACH)
    .sort((a, b) => reach(a) - reach(b));
  return nearest?.id ?? null;
}

export function tieSpiderling(draft: Draft, spider: Spider, targetId: PlayerId): void {
  const targets = [...spider.targets, targetId];
  const dragged = gather(draft, targets);
  patchBeast(draft, spider, {
    targets,
    spots: spotsOf(draft, targets),
    cub: { target: targetId, roundsLeft: SPIDERLING_ROUNDS },
  });
  const { owner, id } = spider;
  draft.events.push({ type: "spiderlingTied", playerId: owner, beastId: id, targetId, dragged });
}

/** Clinging as a spider, she is never left more than WEB_SLACK behind. */
function towMorwen(draft: Draft): void {
  const { board } = draft.state;
  for (const { id, morwen } of draft.players) {
    if (!morwen.cling) continue;
    const her = playerIn(draft, id);
    const host = playerIn(draft, morwen.cling.target);
    if (!onMainPath(board, her) || !onMainPath(board, host)) {
      patchMorwen(draft, id, { cling: null });
      draft.events.push({ type: "clingEnded", playerId: id });
      continue;
    }
    if (progressOf(board, host) <= progressOf(board, her)) continue;
    const path = walkPath(board, her.position, distanceBetween(board, her, host) - WEB_SLACK, her.realmEntry);
    if (path.length === 0) continue;
    moveTo(draft, id, path.at(-1) ?? her.position);
    draft.events.push({ type: "morwenTowed", playerId: id, targetId: host.id, path });
  }
}
