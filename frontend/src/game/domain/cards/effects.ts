import { advance } from "../characters/themis/cards";
import { breakCharm } from "../characters/enchantress/charm";
import type { DanceStep } from "../characters/enchantress/types";
import type { BeastKind } from "../characters/morwen/types";
import type { RouletteColour } from "../characters/jester/types";
import { sapMovement } from "../characters/alva/systems";
import { MAX_ENERGY } from "../core/energy";
import { announceReady, chargeInDraft, fillAbility } from "../abilities/charge";
import { unpinPassed } from "../characters/archer/arrowRain";
import { VERDICT_MULTIPLIER } from "../characters/themis/verdict";
import { drawCard } from "./hand";
import { playerIn, updatePlayer, type Draft } from "../core/draft";
import { pushPath } from "../board/paths";
import type { DiceRoller } from "../core/dice";
import { resolveLanding } from "../board/landing";
import { crossSpecters } from "../characters/warden/specters";
import { dragIntoHell } from "../characters/seraphiel/seraph";
import {
  FUSED_AEGIS_TURNS,
  FUSED_BLAST_PUSH,
  FUSED_HERB_CHARGE,
  FUSED_LUCKY_BONUS,
  FUSED_SCROLL_DRAWS,
  FUSED_SHIELD_ARMOUR,
  FUSED_WIND_STEP_TILES,
} from "./fusion";
import { quench } from "../characters/akane/fire";
import { markSoul } from "./hellDebt";
import { answerPrayer, rideStar } from "./rewards";
import { battleCry, friendlyShove, sharedBreath } from "./allies";
import { playExclusive } from "./exclusive";
import type { TileId, TimedBlessing } from "../board/types";
import type { Element } from "../characters/tenzai/types";
import type { Clause } from "../characters/scribe/types";
import type { CardInstance, PlayerId } from "../core/state";

export const ARCANE_BLAST_PUSH = 7;
export const HEALING_HERB_ENERGY = 6;
const ANCIENT_SCROLL_DRAWS = 2;
export const LUCKY_CHARM_BONUS = 4;
/** Own turns, counting the one it's played in. */
export const AEGIS_TURNS = 3;
export const AWAKENING_BONUS = 3;
const AWAKENING_ROLLS = 2;
const WIND_STEP_TILES = 3;

export interface CardEffectContext {
  targetId: PlayerId | null;
  value: number | null;
  portal: TileId | null;
  rollDie: DiceRoller;
  doubled?: boolean;
  /** Tenzai's Elemental Exchange. */
  element?: Element | null;
  /** The Flesh Scribe's prophecy clauses. */
  clauses?: readonly Clause[];
  /** Seraph's Judgment's picks. */
  blessings?: readonly TimedBlessing[];
  /** The Grand Ball's steps. */
  dance?: readonly DanceStep[];
  /** The Roulette's pick. */
  colour?: RouletteColour | null;
  /** The Whistle's beast, and whom a frog pulls in. */
  beastId?: string;
  beastTarget?: PlayerId;
  /** The Metamorphosis. */
  form?: BeastKind;
}

/** What the card does once paid for and past every ward; exclusive cards go on to playExclusive. */
export function applyCardEffect(
  draft: Draft,
  playerId: PlayerId,
  card: CardInstance,
  {
    targetId,
    value,
    portal,
    rollDie,
    doubled = false,
    element = null,
    clauses,
    blessings,
    dance,
    colour,
    beastId,
    beastTarget,
    form,
  }: CardEffectContext,
): void {
  // Turned by Themis's verdict, the attack comes back twice as hard.
  const times = doubled ? VERDICT_MULTIPLIER : 1;
  const { board } = draft.state;
  const position = playerIn(draft, playerId).position;

  switch (card.cardId) {
    case "windStep": {
      // Under Cronos's reversed time the wind blows them back the way they came, like their rolls.
      const { reversedRolls, realmEntry } = playerIn(draft, playerId);
      const windTiles = sapMovement(draft, playerId, card.fused ? FUSED_WIND_STEP_TILES : WIND_STEP_TILES);
      if (reversedRolls === 0) {
        advance(draft, playerId, windTiles);
        break;
      }
      const path = pushPath(board, position, windTiles, realmEntry);
      draft.events.push({ type: "playerMoved", playerId, path });
      crossSpecters(draft, playerId, path);
      resolveLanding(draft, playerId, path.at(-1) ?? position);
      unpinPassed(draft, path);
      break;
    }
    case "abyssCall":
      if (targetId !== null) dragIntoHell(draft, playerId, targetId);
      break;
    case "healingHerb":
      updatePlayer(draft, playerId, (player) => ({
        // Fused, it fills the energy right up.
        energy: card.fused ? MAX_ENERGY : Math.min(MAX_ENERGY, player.energy + HEALING_HERB_ENERGY),
        skipTurns: 0,
        snowbound: null,
        chained: 0,
      }));
      // It soothes burns too, before the energy comes in.
      quench(draft, playerId, [playerId]);
      if (card.fused && chargeInDraft(draft, playerId, FUSED_HERB_CHARGE).becameReady) announceReady(draft, playerId);
      // Only the Elixir of Life is strong enough to break a charm.
      if (card.fused) breakCharm(draft, playerId);
      break;
    case "arcaneShield":
      updatePlayer(draft, playerId, () => ({ shielded: true }));
      // Fused, Spectral Armour comes with the shield.
      if (card.fused) {
        updatePlayer(draft, playerId, (player) => ({
          spectralArmour: Math.max(player.spectralArmour, FUSED_SHIELD_ARMOUR),
        }));
        draft.events.push({ type: "armourRaised", playerId, turns: FUSED_SHIELD_ARMOUR });
      }
      break;
    case "ancientScroll":
      for (let draw = 0; draw < (card.fused ? FUSED_SCROLL_DRAWS : ANCIENT_SCROLL_DRAWS); draw++) {
        drawCard(draft, playerId);
      }
      break;
    case "luckyCharm":
      updatePlayer(draft, playerId, (player) => ({
        diceBonuses: [
          ...player.diceBonuses,
          {
            amount: sapMovement(draft, playerId, card.fused ? FUSED_LUCKY_BONUS : LUCKY_CHARM_BONUS),
            rolls: 1,
          },
        ],
      }));
      break;
    case "oracleEye":
      updatePlayer(draft, playerId, () => ({ diceBoost: { kind: "best" } }));
      break;
    case "ancestralAwakening":
      updatePlayer(draft, playerId, (player) => ({
        diceBonuses: [
          ...player.diceBonuses,
          { amount: sapMovement(draft, playerId, AWAKENING_BONUS), rolls: AWAKENING_ROLLS },
        ],
      }));
      break;
    case "berserkFury":
      updatePlayer(draft, playerId, () => ({ diceBoost: { kind: "double" } }));
      break;
    case "fateRune":
      updatePlayer(draft, playerId, () => ({
        diceBoost: { kind: "fixed", value: value ?? 1 },
      }));
      break;
    case "mysticGate":
      if (portal === null) break;
      draft.events.push({
        type: "cardTeleported",
        playerId,
        from: position,
        to: portal,
      });
      resolveLanding(draft, playerId, portal);
      break;
    case "arcaneBlast": {
      if (targetId === null) break;
      const { position: from, realmEntry } = playerIn(draft, targetId);
      const push = (card.fused ? FUSED_BLAST_PUSH : ARCANE_BLAST_PUSH) * times;
      const path = pushPath(board, from, push, realmEntry);
      draft.events.push({
        type: "playerPushed",
        playerId: targetId,
        by: playerId,
        path,
      });
      updatePlayer(draft, targetId, () => ({ position: path.at(-1) ?? from }));
      break;
    }
    case "fateSwap": {
      // The player and the target trade places; neither tile does anything on arrival.
      if (targetId === null) break;
      const theirs = playerIn(draft, targetId).position;
      draft.events.push(
        { type: "cardTeleported", playerId, from: position, to: theirs },
        { type: "cardTeleported", playerId: targetId, from: theirs, to: position },
      );
      updatePlayer(draft, playerId, () => ({ position: theirs }));
      updatePlayer(draft, targetId, () => ({ position }));
      break;
    }
    case "friendlyShove":
      if (targetId !== null) friendlyShove(draft, targetId);
      break;
    case "sharedBreath":
      if (targetId !== null) sharedBreath(draft, playerId, targetId);
      break;
    case "battleCry":
      battleCry(draft, playerId);
      break;
    case "celestialLight":
      updatePlayer(draft, playerId, () => ({ energy: MAX_ENERGY }));
      // Fused (Divine Dawn): the ability ready too, and free of lost turns and snow.
      if (card.fused) {
        updatePlayer(draft, playerId, () => ({
          skipTurns: 0,
          snowbound: null,
        }));
        fillAbility(draft, playerId);
      }
      break;
    case "heavenlyAegis": {
      // Fused (Celestial Sanctuary): twice as long, with the Arcane Shield.
      const turns = card.fused ? FUSED_AEGIS_TURNS : AEGIS_TURNS;
      updatePlayer(draft, playerId, (player) => ({
        spectralArmour: Math.max(player.spectralArmour, turns),
        divineAegis: Math.max(player.divineAegis, turns),
        ...(card.fused && { shielded: true }),
      }));
      draft.events.push({ type: "armourRaised", playerId, turns });
      break;
    }
    case "ascension":
      fillAbility(draft, playerId);
      // Fused (Apotheosis): another turn once this one is over.
      if (card.fused) draft.extraTurn = true;
      break;
    case "hellDebt":
      // Turned by Themis, whoever played it is marked with their own debt.
      if (targetId !== null) markSoul(draft, doubled ? targetId : playerId, playerId, targetId, times);
      break;
    case "shootingStar":
      rideStar(draft, playerId);
      break;
    case "answeredPrayer":
      answerPrayer(draft, playerId);
      break;
    case "goldenHourglass":
      draft.extraTurn = true;
      draft.events.push({ type: "extraTurnGranted", playerId, tile: playerIn(draft, playerId).position });
      break;
    case "blindingFlash":
      if (targetId === null) break;
      draft.events.push({
        type: "skipTurnGained",
        playerId: targetId,
        tile: playerIn(draft, targetId).position,
        by: playerId,
        ...(times > 1 && { turns: times }),
      });
      updatePlayer(draft, targetId, (target) => ({
        skipTurns: target.skipTurns + times,
      }));
      break;
    default:
      playExclusive(draft, playerId, card, targetId, rollDie, {
        element,
        clauses,
        blessings,
        dance,
        colour,
        beastId,
        beastTarget,
        form,
        doubled,
      });
  }
}
