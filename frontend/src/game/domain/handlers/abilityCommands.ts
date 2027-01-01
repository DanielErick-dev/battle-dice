import { abilityBlocker } from "../abilities/blocker";
import { ABILITY_EFFECTS } from "../abilities/effects";
import { GameRuleError } from "../core/errors";
import { playerIn, startDraft, updatePlayer } from "../core/draft";
import { resolveWard } from "../board/harm";
import { receiveGrace } from "../characters/seraphiel/seraph";
import { reshapesBoard, spendStolen, stolenBlocker } from "../characters/warden/faceTheft";
import { aimedAtClone, isOutOfSight, shatterClone } from "../characters/warden/shadow";
import { floodAtWill } from "../characters/auric/tide";
import { tallyAbility } from "../characters/scribe/prophecy";
import type { AbilityChoice } from "../core/commands";
import type { Draft } from "../core/draft";
import type { GameDependencies } from "./types";
import type { AbilityId } from "../abilities/ability";
import type { PlayerId } from "../core/state";
import { raidGraveyard } from "../characters/alchemist/condenser";
import { placeVoid } from "../characters/zarek/place";
import { answerOmen } from "../characters/morwen/morwen";
import { feedWolf } from "../characters/morwen/wolf";
import { rollWith } from "./turnCommands";
import { assertCanAct, currentPlayer, KEEPS_TURN, pendingAnswer, resumeDraft, settle } from "./shared";
import type { CommandHandlers } from "./types";

export const abilityCommands: CommandHandlers<
  | "activateAbility"
  | "useStolenAbility"
  | "floodTile"
  | "raidGraveyard"
  | "answerWard"
  | "answerOmen"
  | "feedBeast"
  | "chooseGrace"
  | "placeVoid"
> = {
  // A free action on his own turn: a harm reshapes the board itself.
  placeVoid: (state, { playerId, ...placement }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    const board = placeVoid(draft, playerId, placement);
    const settled = settle(draft, playerId, KEEPS_TURN);
    return { ...settled, state: { ...settled.state, board } };
  },

  // The ability's effect lasts for the rest of the turn.
  activateAbility: (state, command, deps) => {
    const { playerId } = command;
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    const player = playerIn(draft, playerId);
    const blocker = abilityBlocker(player, {
      board: draft.state.board,
      players: draft.players,
      beasts: draft.beasts,
      souls: draft.souls,
    });
    if (blocker || !player.ability) throw new GameRuleError(blocker ?? "NO_ABILITY");

    updatePlayer(draft, playerId, () => ({ abilityCharge: 0 }));
    draft.events.push({ type: "abilityUsed", playerId, ability: player.ability });
    tallyAbility(draft, playerId);
    fireAbility(draft, playerId, player.ability, command, deps);

    const settled = settle(draft, playerId, KEEPS_TURN);
    if (settled.state.turn !== state.turn) return settled;
    return {
      ...settled,
      // Time Warp's extra turn waits for the turn to end, as a card's would.
      state: { ...settled.state, abilityInUse: player.ability, bonusTurn: state.bonusTurn || draft.extraTurn },
    };
  },

  // Fired as if he owned it: twice when fused; a board-shaping one disperses his clone.
  useStolenAbility: (state, { playerId, slot, fuse = false, ...choice }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    const player = playerIn(draft, playerId);
    const blocker = stolenBlocker(player, slot, fuse);
    const ability = player.warden.stolen[slot];
    if (blocker || ability === undefined) throw new GameRuleError(blocker ?? "NO_STOLEN_ABILITY");
    // Whatever it would hold back of his own charge (an EMP's, a Time Warp's) stays with its true owner.
    const { chargeHeld } = player;
    spendStolen(draft, playerId, slot, fuse);
    if (reshapesBoard(ability)) shatterClone(draft, playerId, playerId);
    draft.events.push({ type: "abilityUsed", playerId, ability });
    tallyAbility(draft, playerId);
    for (let shot = 0; shot < (fuse ? 2 : 1); shot++) fireAbility(draft, playerId, ability, choice, deps);
    updatePlayer(draft, playerId, () => ({ chargeHeld }));

    const settled = settle(draft, playerId, KEEPS_TURN);
    if (settled.state.turn !== state.turn) return settled;
    return {
      ...settled,
      state: { ...settled.state, abilityInUse: ability, bonusTurn: state.bonusTurn || draft.extraTurn },
    };
  },

  floodTile: (state, { playerId, tile }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    floodAtWill(draft, playerId, tile);
    return settle(draft, playerId, KEEPS_TURN);
  },

  // The Alchemist takes her picks from the graveyard; play goes on as the move left it.
  raidGraveyard: (state, { playerId, cardUids }, deps) => {
    const pending = pendingAnswer(state, state.pendingRaid, "NO_RAID_PENDING", ({ owner }) => owner === playerId);
    const draft = startDraft({ ...state, pendingRaid: null }, deps.random);
    raidGraveyard(draft, pending, cardUids);
    return settle(draft, currentPlayer(state).id, { endsTurn: pending.endsTurn, extraTurn: pending.extraTurn });
  },

  // Resumes whatever Morwen's magic had stopped.
  answerOmen: (state, { playerId, ...answer }, deps) => {
    const pending = pendingAnswer(state, state.pendingOmen, "NO_OMEN_PENDING", (omen) => omen.playerId === playerId);
    const resumed = { ...state, pendingOmen: null };
    if (pending.kind === "dice") {
      const face = pending.dice.find((die) => die === answer.value);
      if (face === undefined) throw new GameRuleError("INVALID_VALUE");
      return rollWith(resumed, playerId, deps, face);
    }
    const draft = resumeDraft(resumed, pending, deps.random);
    answerOmen(draft, pending, answer);
    return settle(draft, playerId, { endsTurn: pending.endsTurn, extraTurn: pending.extraTurn || draft.extraTurn });
  },

  feedBeast: (state, { playerId, beastId }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    feedWolf(draft, playerId, beastId);
    return settle(draft, playerId, KEEPS_TURN);
  },

  // Resumes a landing paused on the ward prompt.
  answerWard: (state, { playerId, use }, deps) => {
    const pending = pendingAnswer(state, state.pendingWard, "NO_WARD_PENDING", (ward) => ward.playerId === playerId);
    const draft = resumeDraft({ ...state, pendingWard: null }, pending, deps.random);
    resolveWard(draft, playerId, pending.tile, pending.threat, use);
    return settle(draft, playerId, { endsTurn: pending.endsTurn, extraTurn: pending.extraTurn || draft.extraTurn });
  },

  // Seraphiel's pick on the heaven tile he stopped on; play goes on as the move left it.
  chooseGrace: (state, command, deps) => {
    const { playerId } = command;
    const pending = pendingAnswer(
      state,
      state.pendingGrace,
      "NO_GRACE_PENDING",
      (grace) => grace.playerId === playerId,
    );
    const draft = resumeDraft({ ...state, pendingGrace: null }, pending, deps.random);
    receiveGrace(draft, playerId, pending.tile, pending.offer, command);
    return settle(draft, playerId, { endsTurn: pending.endsTurn, extraTurn: pending.extraTurn });
  },
};

/** Aimed past a Warden out of sight it can't be; at his decoy it is spent on the decoy. */
function fireAbility(
  draft: Draft,
  playerId: PlayerId,
  ability: AbilityId,
  choice: AbilityChoice,
  deps: GameDependencies,
): void {
  const { targetId } = choice;
  if (targetId !== undefined && targetId !== playerId) {
    if (isOutOfSight(playerIn(draft, targetId))) throw new GameRuleError("INVALID_TARGET");
    if (aimedAtClone(draft, playerId, targetId)) return;
  }
  ABILITY_EFFECTS[ability]?.(draft, playerId, { type: "activateAbility", playerId, ...choice }, deps);
}
