import { GameRuleError } from "../../core/errors";
import { aimWard, type AimWard } from "../../core/playerStatus";
import { moveTo, playerIn, updatePlayer, type Draft } from "../../core/draft";
import { pushPath, walkPath } from "../../board/paths";
import { aimedAtClone } from "../warden/shadow";
import type { Board, TileId } from "../../board/types";
import type { Player, PlayerId } from "../../core/state";
import { dismiss, huntable, newBeastId, patchBeast, refusesFood } from "./beasts";
import type { Beast, Wolf } from "./types";

/** Tiles a bite drags its prey back, and the rounds it spends on one prey before leaving for good. */
export const WOLF_DRAG = 4;
export const WOLF_ROUNDS = 3;
/** Energy that keeps it quiet for a round. */
export const WOLF_FOOD = 4;
/** Prey Scent's second wolf: hungrier, and gone sooner. */
export const TWIN_FOOD = 6;
export const TWIN_ROUNDS = 2;
/** The Brood's cub goes after the runner-up. */
export const CUB_DRAG = 2;
export const CUB_FOOD = 2;

export function wolfFood(wolf: Wolf): number {
  return { grown: WOLF_FOOD, twin: TWIN_FOOD, cub: CUB_FOOD }[wolf.form];
}

/** The leader; for a cub the runner-up, or the leader when there is no other. */
function preyOf(board: Board, players: readonly Player[], wolf: Pick<Wolf, "owner" | "form">): PlayerId | null {
  const [first, second] = huntable(board, players, wolf.owner);
  return (wolf.form === "cub" ? (second ?? first) : first)?.id ?? null;
}

export function wolvesAfter(beasts: readonly Beast[], playerId: PlayerId): Wolf[] {
  return beasts.filter((beast): beast is Wolf => beast.kind === "wolf" && beast.prey === playerId);
}

/** Out of a portal just ahead of Morwen; the grown one's first bite is the first of its rounds. */
export function callWolf(draft: Draft, owner: PlayerId, form: Wolf["form"], from?: Wolf): Wolf {
  const { board } = draft.state;
  const { position, realmEntry } = playerIn(draft, owner);
  const prey = from?.prey ?? preyOf(board, draft.players, { owner, form });
  if (prey === null) throw new GameRuleError("NO_PREY");
  const wolf: Wolf = {
    id: newBeastId(draft),
    kind: "wolf",
    owner,
    form,
    prey,
    rounds: {},
    fed: false,
    roundsLeft: form === "grown" ? null : TWIN_ROUNDS,
  };
  draft.beasts = [...draft.beasts, wolf];
  const tile: TileId = walkPath(board, position, 1, realmEntry)[0] ?? position;
  draft.events.push({ type: "wolfSummoned", playerId: owner, beastId: wolf.id, form, preyId: prey, tile });
  if (form === "grown") bite(draft, wolf, true);
  return wolf;
}

/**
 * Drags its prey back; the tile they are dropped on does nothing. `counts` as one of its rounds on them.
 * `guarded` is what protected them, when the turn just ending has already worn it down.
 */
export function bite(draft: Draft, wolf: Wolf, counts: boolean, guarded: AimWard | null = null): void {
  if (wolf.prey === null) return;
  const prey = playerIn(draft, wolf.prey);
  const round = (wolf.rounds[prey.id] ?? 0) + (counts ? 1 : 0);
  if (!aimedAtClone(draft, wolf.owner, prey.id)) {
    const ward = guarded ?? aimWard(prey);
    if (ward) {
      draft.events.push({ type: "wolfRepelled", playerId: prey.id, by: wolf.owner, beastId: wolf.id, ward });
    } else {
      const tiles = wolf.form === "cub" ? CUB_DRAG : WOLF_DRAG;
      const path = pushPath(draft.state.board, prey.position, tiles, prey.realmEntry);
      draft.events.push({ type: "wolfBit", playerId: prey.id, by: wolf.owner, beastId: wolf.id, path, round });
      moveTo(draft, prey.id, path.at(-1) ?? prey.position);
    }
  }
  endRound(draft, wolf, prey.id, round);
}

function endRound(draft: Draft, wolf: Wolf, preyId: PlayerId, round: number): void {
  const next = patchBeast(draft, wolf, { fed: false, rounds: { ...wolf.rounds, [preyId]: round } });
  if (wolf.form === "grown" && round >= WOLF_ROUNDS) dismiss(draft, next);
}

/**
 * `playerId`'s turn is over: the wolves after them bite, or let them be if fed or no longer in the lead.
 * `guarded`: the protection they had during the turn, its last round included.
 */
export function huntAtTurnEnd(draft: Draft, playerId: PlayerId, guarded: AimWard | null = null): void {
  // Settled before the first bite, which may cost them the lead: the pack still bites as one.
  const pack = wolvesAfter(draft.beasts, playerId).filter(
    (wolf) => preyOf(draft.state.board, draft.players, wolf) === playerId,
  );
  for (const { id } of pack) {
    const wolf = draft.beasts.find((beast): beast is Wolf => beast.id === id && beast.kind === "wolf");
    if (!wolf) continue;
    if (wolf.fed) {
      draft.events.push({ type: "wolfSated", playerId, owner: wolf.owner, beastId: wolf.id });
      endRound(draft, wolf, playerId, (wolf.rounds[playerId] ?? 0) + 1);
    } else bite(draft, wolf, true, guarded);
  }
}

/** Each wolf turns to whoever leads now. */
export function retargetWolves(draft: Draft): void {
  for (const wolf of draft.beasts.filter((beast): beast is Wolf => beast.kind === "wolf")) {
    const prey = preyOf(draft.state.board, draft.players, wolf);
    if (prey === wolf.prey) continue;
    patchBeast(draft, wolf, { prey, fed: false });
    draft.events.push({ type: "wolfTurned", owner: wolf.owner, beastId: wolf.id, preyId: prey });
  }
}

/** On their own turn, whoever is hunted buys the round off. */
export function feedWolf(draft: Draft, playerId: PlayerId, beastId: string): void {
  const wolf = wolvesAfter(draft.beasts, playerId).find(({ id }) => id === beastId);
  if (!wolf || wolf.fed) throw new GameRuleError("NOT_HUNGRY");
  if (refusesFood(draft.players, wolf)) throw new GameRuleError("REFUSES_FOOD");
  const cost = wolfFood(wolf);
  if (playerIn(draft, playerId).energy < cost) throw new GameRuleError("NOT_ENOUGH_ENERGY");
  updatePlayer(draft, playerId, (player) => ({ energy: player.energy - cost }));
  patchBeast(draft, wolf, { fed: true });
  draft.events.push({ type: "beastFed", playerId, owner: wolf.owner, beastId, beast: "wolf", energy: cost });
}
