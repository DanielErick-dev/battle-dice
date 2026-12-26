import { at } from "../core/invariant";
import { rollMultiplier } from "../abilities/basic";
import { unpinPassed } from "../characters/archer/arrowRain";
import { walkTrampling } from "../characters/bjorn/untamed";
import { blessingCount, WINGS_BONUS } from "../board/blessings";
import type { DiceRoller } from "../core/dice";
import { playerIn, startDraft, updatePlayer } from "../core/draft";
import { pushPath, walkPath } from "../board/paths";
import type { GameEvent } from "../core/events";
import { resolveLanding } from "../board/landing";
import { CROWN_BONUS } from "../characters/seraphiel/seraph";
import { crossSpecters } from "../characters/warden/specters";
import { walkClone } from "../characters/warden/shadow";
import { tallyDie } from "../characters/scribe/prophecy";
import { payDebt } from "../characters/bjorn/cards";
import { cutAtCrystal, shatterCrystal } from "../characters/bjorn/crystals";
import { openHellGate, pillarBonus } from "../characters/seraphiel/cards";
import { payTideToll, rollsBackward, soakedRoll, surf } from "../characters/auric/tide";
import { CONTAINED_DIE, containedFace } from "../characters/themis/cards";
import { closeRifts } from "../characters/zarek/rifts";
import { takeVoidRoll } from "../characters/zarek/apex";
import { burntRoll, prepareRoll, settleRoll } from "../characters/akane/fire";
import { slideOnEmbers } from "../characters/akane/cards";
import type { DiceBoost, GameState, PlayerId } from "../core/state";
import {
  walkThroughWalls,
  combustionMultiplier,
  detonate,
  pullTethered,
  stealRoll,
} from "../characters/tenzai/elements";
import { openingState } from "./setup";
import { feedOnRoll, takeDizziness } from "../characters/enchantress/charm";
import { GameRuleError } from "../core/errors";
import { standingsOf } from "../stats/standings";
import { assertCanAct, crownWinner, KEEPS_TURN, settle } from "./shared";
import type { CommandHandlers, GameDependencies, GameTransition } from "./types";
import { askOmen } from "../characters/morwen/beasts";
import { cutAtFrog, meetFrog } from "../characters/morwen/frog";
import { webDrag } from "../characters/morwen/spider";

export const turnCommands: CommandHandlers<"rollDice" | "forfeitTurn" | "giveUp" | "restart"> = {
  rollDice: (state, { playerId }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft(state, deps.random);
    const { morwen, diceBoost } = playerIn(draft, playerId);
    if (morwen.moon === 0 || diceBoost !== null) return rollWith(state, playerId, deps);
    askOmen(draft, { kind: "dice", playerId, dice: [deps.rollDice(), deps.rollDice()] });
    return settle(draft, playerId, KEEPS_TURN);
  },

  // Out of time: the turn ends where it stands, losing any extra turn it had earned.
  forfeitTurn: (state, { playerId }, deps) => {
    assertCanAct(state, playerId);
    const draft = startDraft({ ...state, bonusTurn: false }, deps.random);
    draft.events.push({ type: "turnTimedOut", playerId });
    return settle(draft, playerId, { endsTurn: true, extraTurn: false });
  },

  giveUp: (state, { playerId }, deps) => {
    if (state.status === "finished") throw new GameRuleError("GAME_FINISHED");
    // Ranked behind the one leaving and their team, so the first after them is the furthest along.
    const heir = standingsOf(state.board, state.players, playerId).find(({ place }) => place > 1);
    if (!heir || !state.players.some(({ id }) => id === playerId)) throw new GameRuleError("UNKNOWN_PLAYER");
    const draft = startDraft(state, deps.random);
    draft.events.push({ type: "playerGaveUp", playerId });
    return crownWinner(draft, heir.playerId);
  },

  restart: (state, _command, deps) => ({
    state: { ...openingState(closeRifts(state.board), state.players, state.decks, deps.random), rng: state.rng },
    events: [{ type: "gameRestarted" }, { type: "turnChanged", playerId: at(state.players, 0).id }],
  }),
};

/** The turn's roll and everything it sets off; `picked` is the die chosen under the Crimson Moon. */
export function rollWith(
  state: GameState,
  playerId: PlayerId,
  deps: GameDependencies,
  picked?: number,
): GameTransition {
  const draft = startDraft(state, deps.random);
  if (picked !== undefined) updatePlayer(draft, playerId, () => ({ diceBoost: { kind: "fixed", value: picked } }));
  const { bonus: impetus, boost } = prepareRoll(draft, playerId);
  const player = playerIn(draft, playerId);

  const { diceBonuses } = player;
  // Under Themis's Containment Decree the die never shows more than CONTAINED_DIE.
  const contained = player.containedRolls > 0;
  const rollDie = contained ? () => containedFace(deps.rollDice()) : deps.rollDice;
  const thrown = throwDice(
    playerId,
    boost,
    {
      extra:
        diceBonuses.reduce((sum, { amount }) => sum + amount, 0) +
        blessingCount(state.board, player, "wings") * WINGS_BONUS +
        (player.crown ? CROWN_BONUS : 0) +
        pillarBonus(player) +
        impetus -
        takeDizziness(draft, playerId) -
        webDrag(draft.beasts, playerId),
      multiplier: rollMultiplier(state.abilityInUse),
    },
    rollDie,
    contained,
  );
  // On Akane's fire the whole walk is halved, rounded down: a 1 doesn't move at all.
  const burnt = player.burning > 0;
  // Tenzai's Combustion Die: a high face multiplies the whole walk, then explodes once he stops.
  const combustion = combustionMultiplier(player, Math.max(...thrown.dice));
  const burntWalk = burnt ? burntRoll(thrown.value) : thrown.value;
  // Soaked in Auric's water the die is halved too, never below 1.
  const soaked = player.soakedBy !== null;
  const halvedWalk = soaked ? soakedRoll(burntWalk) : burntWalk;
  // The Glacial Weight eats into the roll first.
  const walked = payDebt(draft, playerId, halvedWalk);
  const rolled = {
    ...thrown,
    ...((burnt || soaked) && { halved: true }),
    value: walked * combustion,
    ...(combustion > 1 && { combustion }),
    ...(impetus > 0 && { impetus: true }),
  };
  updatePlayer(draft, playerId, (current) => ({
    tenzai: { ...current.tenzai, combustion: null },
    containedRolls: Math.max(0, current.containedRolls - 1),
    diceBoost: null, // every boost is spent by a single roll
    diceBonuses: diceBonuses.filter(({ rolls }) => rolls > 1).map((bonus) => ({ ...bonus, rolls: bonus.rolls - 1 })),
  }));

  if (player.soakedBy !== null) payTideToll(draft, playerId, player.soakedBy);
  // Under Cronos's reversed time (or Auric's Reverse Current, from the water) the roll walks back.
  const timeReversed = player.reversedRolls > 0;
  const reversed = timeReversed || rollsBackward(draft, player);
  if (timeReversed) updatePlayer(draft, playerId, (current) => ({ reversedRolls: current.reversedRolls - 1 }));
  let path = reversed
    ? pushPath(state.board, player.position, rolled.value, player.realmEntry)
    : walkPath(state.board, player.position, rolled.value, player.realmEntry);
  const dash = rolled.multiplier !== undefined;
  let crystal: number | null = null;
  let mouth: ReturnType<typeof cutAtFrog> | null = null;
  if (reversed)
    draft.events.push({ ...rolled, reversed }, { type: "playerMoved", playerId, path, ...(dash && { dash }) });
  else {
    draft.events.push(rolled);
    // Tenzai's breeze takes the whole roll for him; otherwise walls in the way eat part of the walk.
    if (takeVoidRoll(draft, playerId, rolled.value) || stealRoll(draft, playerId, rolled.value)) path = [];
    else {
      mouth = cutAtFrog(draft, playerId, path);
      const cut = cutAtCrystal(draft, playerId, mouth.path);
      crystal = cut.crystal;
      path = walkThroughWalls(draft, playerId, cut.path, (tiles) => void walkTrampling(draft, playerId, tiles, dash));
    }
  }
  // Walls and crystals may have stopped them short of the frog.
  const frog = mouth?.frog && crystal === null && path.at(-1) === mouth.frog.tile ? mouth.frog : null;
  if (!reversed && crystal === null && !frog) path = [...path, ...surf(draft, playerId, player.position, path)];
  crossSpecters(draft, playerId, path);
  // A crystal hit means the walk ended thrown back off it, landing nowhere.
  if (crystal !== null && path.at(-1) === crystal) shatterCrystal(draft, playerId, crystal);
  else if (frog) meetFrog(draft, playerId, frog, mouth?.rest ?? 0);
  else if (path.length > 0) resolveLanding(draft, playerId, path.at(-1) ?? player.position);
  unpinPassed(draft, path);
  if (!reversed) pullTethered(draft, playerId, path.length);
  if (combustion > 1 && player.tenzai.combustion) detonate(draft, playerId, player.tenzai.combustion.push);
  slideOnEmbers(draft, playerId);
  const face = thrown.best ? Math.max(...thrown.dice) : thrown.dice.reduce((sum, die) => sum + die, 0);
  settleRoll(draft, playerId, face, boost?.kind === "fixed");
  tallyDie(draft, playerId, face);
  // As charmed before the roll: a charm it lands them in feeds her from the next one.
  feedOnRoll(draft, playerId, player.charm);
  walkClone(draft, playerId, deps.rollDice);
  openHellGate(draft, playerId);

  const extraTurn = draft.extraTurn || state.bonusTurn;
  return settle(draft, playerId, { endsTurn: true, extraTurn });
}

type DiceRolledEvent = Extract<GameEvent, { type: "diceRolled" }>;

/** The die as the card boost says, plus `extra` tiles, then times the ability's `multiplier`. */
function throwDice(
  playerId: PlayerId,
  boost: DiceBoost | null,
  ability: { extra: number; multiplier: number },
  rollDie: DiceRoller,
  contained: boolean,
): DiceRolledEvent {
  const fixed =
    boost?.kind === "fixed" && contained ? { ...boost, value: Math.min(boost.value, CONTAINED_DIE) } : boost;
  const thrown = throwBoostedDice(playerId, fixed, rollDie);
  const { extra, multiplier } = ability;
  const event =
    extra === 0 ? thrown : { ...thrown, value: Math.max(0, thrown.value + extra), bonus: (thrown.bonus ?? 0) + extra };
  return multiplier === 1 ? event : { ...event, value: event.value * multiplier, multiplier };
}

function throwBoostedDice(playerId: PlayerId, boost: DiceBoost | null, rollDie: DiceRoller): DiceRolledEvent {
  switch (boost?.kind) {
    case "fixed":
      return { type: "diceRolled", playerId, value: boost.value, dice: [boost.value] };
    case "double": {
      const first = rollDie();
      const second = rollDie();
      return { type: "diceRolled", playerId, value: first + second, dice: [first, second] };
    }
    case "best": {
      const dice = [rollDie(), rollDie()];
      return { type: "diceRolled", playerId, value: Math.max(...dice), dice, best: true };
    }
    case undefined: {
      const die = rollDie();
      return { type: "diceRolled", playerId, value: die, dice: [die] };
    }
  }
}
