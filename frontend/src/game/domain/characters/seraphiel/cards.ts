import { isCovered, type CoverTable } from "../../board/cover";
import { isRival, rivalsOf } from "../../core/teams";
import { announceReady, chargeInDraft } from "../../abilities/charge";
import { getTile, pathReached } from "../../board/board";
import { grantBlessing, TIMED_BLESSINGS } from "../../board/blessings";
import { applyCurse } from "../../board/harm";
import { resolveLanding } from "../../board/landing";
import { pushPath, walkPath } from "../../board/paths";
import { CARD_CATALOG, DIVINE_CARDS, type CardId } from "../../cards/catalog";
import { conjureCard } from "../../cards/hand";
import { throwOnPile, buildDeck } from "../../cards/decks";
import { loseEnergy } from "../../core/energy";
import { GameRuleError } from "../../core/errors";
import { playerIn, updatePlayer, type Draft } from "../../core/draft";
import { randomId, randomItem, shuffle } from "../../core/random";
import { isUntouchable, onColossus } from "../../core/playerStatus";
import { advance } from "../../board/march";
import { dragIntoHell, dragTargets, isFallen, isSeraph } from "./seraph";
import type { TileId, TimedBlessing } from "../../board/types";
import type { CardInstance, Player, PlayerId } from "../../core/state";
import type { SeraphState } from "./types";

/** Celestial Echo: every ECHO_EVERY uses of his blessing, one heaven blessing or card is doubled. */
export const ECHO_EVERY = 3;
/** Swift Prayer and Dark Rite: the charge they give. */
export const PRAYER_CHARGE = 1;
/** Flight of Grace: tiles per heaven card in anyone's hand. */
export const GRACE_FLIGHT_STEP = 3;
/** Pillar of Holy Light: the bonus on every roll while a blessing lasts. */
export const PILLAR_BONUS = 2;
/** Seraph's Judgment: blessings picked, and tiles per opponent in heaven. */
export const JUDGMENT_PICKS = 2;
export const JUDGMENT_STEP = 10;
/** Aura of Ashes: how near, and the energy each loses. */
export const ASH_AURA_REACH = 8;
export const ASH_AURA_ENERGY = 2;
/** Apocalypse Fall: his turns leaving hell gates behind him, and the extra hell each one dragged must walk. */
export const APOCALYPSE_GATE_TURNS = 3;
export const APOCALYPSE_DEPTH = 5;

export const NO_SERAPH: SeraphState = { uses: 0, echo: false, pillar: false, gateTurns: 0 };

function patchSeraph(draft: Draft, playerId: PlayerId, patch: (seraph: SeraphState) => Partial<SeraphState>): void {
  updatePlayer(draft, playerId, (player) => ({ seraph: { ...player.seraph, ...patch(player.seraph) } }));
}

/** Another use of Seraph's Blessing; every ECHO_EVERY-th wakes the Celestial Echo. */
export function countBlessing(draft: Draft, playerId: PlayerId): void {
  const uses = playerIn(draft, playerId).seraph.uses + 1;
  const echo = uses % ECHO_EVERY === 0;
  patchSeraph(draft, playerId, (seraph) => ({ uses, echo: seraph.echo || echo }));
  if (echo) draft.events.push({ type: "echoReady", playerId });
}

/** Celestial Echo: a heaven card in hand copied, or one of his blessings doubled. */
export function echoBlessing(
  draft: Draft,
  playerId: PlayerId,
  pick: { cardUid?: string; blessing?: TimedBlessing },
): void {
  const player = playerIn(draft, playerId);
  if (!isSeraph(player) || !player.seraph.echo) throw new GameRuleError("NO_ECHO");
  if (pick.cardUid) {
    const card = player.hand.find((held) => held.uid === pick.cardUid);
    if (!card || !DIVINE_CARDS.includes(card.cardId)) throw new GameRuleError("INVALID_ECHO");
    patchSeraph(draft, playerId, () => ({ echo: false }));
    conjureCard(draft, playerId, { uid: randomId(draft.random), cardId: card.cardId });
    draft.events.push({ type: "echoed", playerId, cardId: card.cardId });
    return;
  }
  if (!pick.blessing || !player.blessings.some((blessing) => blessing.kind === pick.blessing)) {
    throw new GameRuleError("INVALID_ECHO");
  }
  patchSeraph(draft, playerId, () => ({ echo: false }));
  grantBlessing(draft, playerId, pick.blessing);
  draft.events.push({ type: "echoed", playerId, blessing: pick.blessing });
}

/** Swift Prayer and Dark Rite: a turn off the recharge. */
export function prayer(draft: Draft, playerId: PlayerId): void {
  const { becameReady } = chargeInDraft(draft, playerId, PRAYER_CHARGE);
  if (becameReady) announceReady(draft, playerId);
}

/** Flight of Grace: GRACE_FLIGHT_STEP tiles per heaven card in every hand. */
export function graceFlight(draft: Draft, playerId: PlayerId): void {
  const cards = draft.players.flatMap((player) => player.hand).filter((card) => DIVINE_CARDS.includes(card.cardId));
  if (cards.length > 0) advance(draft, playerId, cards.length * GRACE_FLIGHT_STEP);
}

/** The nearest celestial portal ahead of him on the main path, passing by the covered ones; null when there is none. */
export function firmamentPortal(table: CoverTable, player: Player): TileId | null {
  const { board } = table;
  const from = pathReached(board, player.position, player.realmEntry);
  const portal = board.tiles.find(
    (tile) =>
      tile.id > from &&
      !tile.track &&
      tile.effect.kind === "portal" &&
      tile.effect.realm === "celestial" &&
      !isCovered(table, tile.id),
  );
  return portal?.id ?? null;
}

/** Firmament Portal: straight onto the nearest heaven portal ahead, which takes him up as stopping on it would. */
export function toFirmament(draft: Draft, playerId: PlayerId): void {
  const player = playerIn(draft, playerId);
  const portal = firmamentPortal({ ...draft, board: draft.state.board }, player);
  if (portal === null) return;
  draft.events.push({ type: "cardTeleported", playerId, from: player.position, to: portal });
  updatePlayer(draft, playerId, () => ({ realmEntry: null }));
  resolveLanding(draft, playerId, portal);
}

/** Pillar of Holy Light: a random heaven blessing, and PILLAR_BONUS on every roll for as long as one lasts. */
export function holyPillar(draft: Draft, playerId: PlayerId): void {
  const blessing = randomItem(TIMED_BLESSINGS, draft.random);
  grantBlessing(draft, playerId, blessing);
  patchSeraph(draft, playerId, () => ({ pillar: true }));
  draft.events.push({
    type: "blessingReceived",
    playerId,
    blessing,
    tile: playerIn(draft, playerId).position,
    energyGained: 0,
  });
  draft.events.push({ type: "pillarRaised", playerId });
}

/** The pillar's bonus on a roll: only while a blessing lasts on him. */
export function pillarBonus(player: Player): number {
  return player.seraph.pillar && player.blessings.length > 0 ? PILLAR_BONUS : 0;
}

/** Seraph's Judgment: every blessing on him doubled, the two picked given twice, and a leap per opponent in heaven. */
export function seraphJudgment(draft: Draft, playerId: PlayerId, picks: readonly TimedBlessing[] | undefined): void {
  const chosen = picks ?? [];
  if (chosen.length !== JUDGMENT_PICKS || chosen.some((blessing) => !TIMED_BLESSINGS.includes(blessing))) {
    throw new GameRuleError("INVALID_GRACE");
  }
  for (const active of playerIn(draft, playerId).blessings) grantBlessing(draft, playerId, active.kind);
  for (const blessing of chosen) {
    grantBlessing(draft, playerId, blessing);
    grantBlessing(draft, playerId, blessing);
  }
  draft.events.push({ type: "judgmentBlessed", playerId, blessings: [...chosen] });
  const { board } = draft.state;
  const inHeaven = rivalsOf(draft.players, playerId).filter(
    (player) => getTile(board, player.position).track?.realm === "celestial",
  ).length;
  if (inHeaven > 0) advance(draft, playerId, inHeaven * JUDGMENT_STEP);
}

/** Celestial Desecration: every heaven card in the target's hand burnt. */
export function desecrate(draft: Draft, playerId: PlayerId, targetId: PlayerId): void {
  const burnt = playerIn(draft, targetId).hand.filter((card) => DIVINE_CARDS.includes(card.cardId));
  updatePlayer(draft, targetId, (player) => ({
    hand: player.hand.filter((card) => !DIVINE_CARDS.includes(card.cardId)),
    discard: throwOnPile(player.discard, burnt),
  }));
  draft.events.push({ type: "heavenDesecrated", playerId, targetId, count: burnt.length });
}

/** Rift of the Abyss: the target straight into hell, his own drag untouched. */
export function abyssRift(draft: Draft, playerId: PlayerId, targetId: PlayerId): void {
  if (!dragTargets(draft.state.board, draft.players, playerId).some((player) => player.id === targetId)) return;
  dragIntoHell(draft, playerId, targetId);
}

/** Aura of Ashes: everyone near loses energy and suffers hell's curse where they stand. */
export function ashAura(draft: Draft, playerId: PlayerId): void {
  const { board } = draft.state;
  const me = playerIn(draft, playerId);
  const near = new Set([
    ...walkPath(board, me.position, ASH_AURA_REACH, me.realmEntry),
    ...pushPath(board, me.position, ASH_AURA_REACH, me.realmEntry),
    me.position,
  ]);
  const victims = rivalsOf(draft.players, playerId).filter(
    (player) => near.has(player.position) && !isUntouchable(player),
  );
  draft.events.push({ type: "ashAura", playerId, victims: victims.map((victim) => victim.id) });
  for (const victim of victims) {
    loseEnergy(draft, victim.id, ASH_AURA_ENERGY);
    applyCurse(draft, victim.id, "discard");
  }
}

/** Apocalypse Fall: every opponent dragged into hell, deeper by APOCALYPSE_DEPTH, and his steps open hell gates. */
export function apocalypseFall(draft: Draft, playerId: PlayerId): void {
  const targets = dragTargets(draft.state.board, draft.players, playerId).filter((player) => !isUntouchable(player));
  for (const target of targets) {
    dragIntoHell(draft, playerId, target.id);
    // A longer way out of hell: the first tiles of their rolls go to climbing it.
    updatePlayer(draft, target.id, (player) => ({ moveDebt: player.moveDebt + APOCALYPSE_DEPTH }));
  }
  patchSeraph(draft, playerId, () => ({ gateTurns: APOCALYPSE_GATE_TURNS }));
  draft.events.push({ type: "apocalypseFallen", playerId, victims: targets.map((target) => target.id) });
}

/** After his roll under the Apocalypse: a hell gate opens on the tile behind where he stopped. */
export function openHellGate(draft: Draft, playerId: PlayerId): void {
  const player = playerIn(draft, playerId);
  if (player.seraph.gateTurns <= 0 || !isFallen(player)) return;
  patchSeraph(draft, playerId, (seraph) => ({ gateTurns: seraph.gateTurns - 1 }));
  const [behind] = pushPath(draft.state.board, player.position, 1, player.realmEntry);
  if (behind === undefined || getTile(draft.state.board, behind).track) return;
  if (draft.hellGates.some((gate) => gate.tile === behind)) return;
  draft.hellGates = [...draft.hellGates, { tile: behind, owner: playerId }];
  draft.events.push({ type: "hellGateOpened", playerId, tile: behind });
}

/** Stopping on someone else's hell gate: down into hell, and the gate closes. True when it took them. */
export function fallThroughGate(draft: Draft, playerId: PlayerId, tile: TileId): boolean {
  const gate = draft.hellGates.find(
    (candidate) => candidate.tile === tile && isRival(draft.players, playerId, candidate.owner),
  );
  if (!gate || isUntouchable(playerIn(draft, playerId)) || onColossus(playerIn(draft, playerId))) return false;
  draft.hellGates = draft.hellGates.filter((candidate) => candidate !== gate);
  if (!draft.state.board.tracks.some((track) => track.realm === "infernal")) return false;
  dragIntoHell(draft, gate.owner, playerId);
  return true;
}

/** The Fall: his angelic cards burn away wherever they are, and the fallen ones are shuffled into his deck. */
export function swapToFallenDeck(draft: Draft, playerId: PlayerId): void {
  const angelic = (card: CardInstance) => CARD_CATALOG[card.cardId].exclusive === "seraphielBlessing";
  const fallen: CardId[] = Object.values(CARD_CATALOG)
    .filter((definition) => definition.exclusive === "hellsDrag")
    .map((definition) => definition.id);
  updatePlayer(draft, playerId, (player) => ({
    hand: player.hand.filter((card) => !angelic(card)),
    discard: player.discard.filter((card) => !angelic(card)),
    deck: shuffle([...player.deck.filter((card) => !angelic(card)), ...buildDeck(fallen, draft.random)], draft.random),
    seraph: { ...player.seraph, echo: false, pillar: false },
  }));
}
