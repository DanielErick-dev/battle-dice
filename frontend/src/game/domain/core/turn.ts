import { at } from "./invariant";
import { chargeAbility } from "../abilities/charge";
import { blessingCount, isBlessed, SPRING_ENERGY, wearBlessings } from "../board/blessings";
import { MAX_ENERGY, TURNS_PER_ENERGY } from "./energy";
import { playerIn, type Draft } from "./draft";
import { drainSnow } from "../characters/fairy/snow";
import { spreadWinter } from "../characters/fairy/winter";
import { burnDown } from "../characters/kage/flames";
import { burnDownScarlet, feedTheFire } from "../characters/akane/fire";
import { wearTethers } from "../characters/tenzai/elements";
import { wearInversion } from "../characters/alchemist/inversion";
import { tickOverload } from "../characters/alva/systems";
import { wearVoidBound } from "../characters/zarek/apex";
import { tickShadow, wearTurnTricks } from "../characters/warden/shadow";
import { tickTide } from "../characters/auric/tide";
import { addInk, armProphecy, judgeProphecy } from "../characters/scribe/prophecy";
import { spreadPoison } from "../characters/scribe/contract";
import { wearImpact } from "../characters/bjorn/cards";
import { meltCrystals } from "../characters/bjorn/crystals";
import { wearCharm } from "../characters/enchantress/charm";
import { burnUpFrogs } from "../characters/morwen/frog";
import { tickMorwen } from "../characters/morwen/morwen";
import { tugWebs } from "../characters/morwen/spider";
import { aimWard } from "./playerStatus";
import { huntAtTurnEnd, retargetWolves } from "../characters/morwen/wolf";
import { payHellDebt } from "../cards/hellDebt";
import { tickDead } from "../characters/necromancer/dead";
import { stirTheDead, wearPlague } from "../characters/necromancer/falls";

/** Returns the next player's index. Timed effects wear off as their owner's turn ends; charge and energy come as one starts. */
export function endTurn(draft: Draft, earnedExtraTurn: boolean): number {
  const { currentPlayerIndex } = draft.state;
  // The Alchemist plays her banked extra turns (a lost-turn tile turned her way) one after another.
  const banked = !earnedExtraTurn && at(draft.players, currentPlayerIndex).alchemist.extraTurns > 0;
  const extraTurn = earnedExtraTurn || banked;
  let index = currentPlayerIndex;
  // A round on fire pays its Akane, before the burning wears down.
  feedTheFire(draft, at(draft.players, currentPlayerIndex).id);
  const ending = at(draft.players, currentPlayerIndex);
  draft.players[currentPlayerIndex] = {
    ...ending,
    spectralArmour: Math.max(0, ending.spectralArmour - 1),
    divineAegis: Math.max(0, ending.divineAegis - 1),
    untamed: Math.max(0, ending.untamed - 1),
    tenzai: { ...ending.tenzai, converged: Math.max(0, ending.tenzai.converged - 1), combustion: null },
    burning: Math.max(0, ending.burning - 1),
    akane: { ...ending.akane, emberStep: false },
    blessings: wearBlessings(draft.state.board, ending),
    ...(ending.ability === "theVoid" && { zarek: { ...ending.zarek, idle: ending.zarek.idle + 1 } }),
    ...(banked && { alchemist: { ...ending.alchemist, extraTurns: ending.alchemist.extraTurns - 1 } }),
  };
  burnDown(draft, ending.id);
  burnDownScarlet(draft, ending.id);
  burnUpFrogs(draft, ending.id);
  wearTethers(draft, ending.id);
  wearInversion(draft, ending.id);
  wearVoidBound(draft, ending.id);
  wearTurnTricks(draft, ending.id);
  judgeProphecy(draft, ending.id);
  wearImpact(draft, ending.id);
  wearCharm(draft, ending.id);
  payHellDebt(draft, ending.id);
  wearPlague(draft, ending.id, true);

  // Stuck by this very turn, the extra turn still owed is spent as the first lost one.
  const passes = !extraTurn || playerIn(draft, ending.id).skipTurns > 0;
  if (passes) {
    // The wolves wait for the whole turn, extra ones included.
    if (extraTurn) loseTurn(draft, currentPlayerIndex);
    else huntAtTurnEnd(draft, ending.id, aimWard(ending));
    index = (currentPlayerIndex + 1) % draft.players.length;
    // Terminates: every pass consumes one lost turn.
    while (at(draft.players, index).skipTurns > 0) {
      loseTurn(draft, index);
      index = (index + 1) % draft.players.length;
    }
  }

  tugWebs(draft);
  retargetWolves(draft);

  // Play came round again: a round went by, and Eternal Winter spreads.
  if (passes && index <= currentPlayerIndex) spreadWinter(draft);

  const next = at(draft.players, index);
  const charged = next.energyCharge + 1 >= TURNS_PER_ENERGY;
  // On fire, no energy comes in at all.
  const income = (charged ? 1 : 0) + blessingCount(draft.state.board, next, "spring") * SPRING_ENERGY;
  const energy = next.energy + (next.burning > 0 ? 0 : income);
  // Akane's Fire Zone only starts charging again once all his scarlet fire has gone out (as Untamed does).
  const fireLit = next.ability === "fireZone" && draft.scarletFlames.some((flame) => flame.owner === next.id);
  const once = chargeAbility(
    {
      ...next,
      silencedTurns: Math.max(0, next.silencedTurns - 1),
      emp: Math.max(0, next.emp - 1),
      energy: Math.min(MAX_ENERGY, energy),
      energyCharge: charged ? 0 : next.energyCharge + 1,
    },
    { fireLit },
  );
  const twice = isBlessed(draft.state.board, next, "inspiration")
    ? chargeAbility(once.player, { fireLit })
    : { player: once.player, becameReady: false };
  // A held charge (Time Warp) lets one more turn go by.
  const player = { ...twice.player, chargeHeld: Math.max(0, twice.player.chargeHeld - 1) };
  const becameReady = once.becameReady || twice.becameReady;
  draft.players[index] = player;
  draft.events.push({ type: "turnChanged", playerId: next.id });
  if (becameReady && player.ability)
    draft.events.push({ type: "abilityReady", playerId: next.id, ability: player.ability });
  tickOverload(draft, next.id);
  tickShadow(draft, next.id);
  tickTide(draft, next.id);
  // A Scribe's round begins with a drop of ink.
  addInk(draft, [next.id], 1);
  armProphecy(draft, next.id);
  meltCrystals(draft, next.id);
  spreadPoison(draft, next.id);
  tickMorwen(draft, next.id);
  tickDead(draft, next.id);
  // Whatever fell between the two turns: a wolf's bite, a debt collected, the web's pull.
  stirTheDead(draft);
  return index;
}

function loseTurn(draft: Draft, index: number): void {
  const skipped = at(draft.players, index);
  draft.players[index] = {
    ...skipped,
    skipTurns: skipped.skipTurns - 1,
    chained: Math.max(0, skipped.chained - 1),
  };
  draft.events.push({ type: "turnSkipped", playerId: skipped.id });
  // Stuck in the snow, the lost turn feeds the fairy.
  drainSnow(draft, skipped.id);
  wearCharm(draft, skipped.id);
  wearPlague(draft, skipped.id, false);
  // Stuck for several turns, they are bitten once: as they get out.
  if (playerIn(draft, skipped.id).skipTurns === 0) huntAtTurnEnd(draft, skipped.id);
}
