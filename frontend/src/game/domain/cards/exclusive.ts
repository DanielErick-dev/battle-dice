import { chargeAbility, isAbilityReady } from "../abilities/charge";
import { VOID_CAPACITY, devour } from "../characters/zarek/void";
import { voidApex } from "../characters/zarek/apex";
import { getTile } from "../board/board";
import type { DiceRoller } from "../core/dice";
import { CARD_CATALOG, DIVINE_CARDS, type CardId } from "./catalog";
import { isHiddenCard } from "../core/hidden";
import { rivalsOf } from "../core/teams";
import type { GameErrorCode } from "../core/errors";
import { playerIn, updatePlayer, type Draft } from "../core/draft";
import { pushPath, walkPath } from "../board/paths";
import { visibleHarm } from "../board/visibleHarm";
import { resolveLanding } from "../board/landing";
import { blindJustice, confiscate, finalJudgment, issueDecree, markEveryone } from "../characters/themis/cards";
import {
  emberStep,
  hotBlood,
  leadingOpponent,
  pureFuel,
  scarletFever,
  scarletSupernova,
  supernovaFuel,
} from "../characters/akane/cards";
import type { Board, Threat, TileId } from "../board/types";
import {
  canFortify,
  convergeAll,
  exchangeElement,
  exchangeSource,
  forceTailwind,
  fortify,
  lashTarget,
  riptideLash,
} from "../characters/tenzai/cards";
import type { Element } from "../characters/tenzai/types";
import {
  alchemyBlocker,
  catalyticStep,
  contaminate,
  magnumOpus,
  raidGraveyards,
  strictEquivalence,
} from "../characters/alchemist/cards";
import {
  alvaBlocker,
  apocalypseProtocol,
  dataCollapse,
  firewallLock,
  malwareInjection,
  overloadThruster,
} from "../characters/alva/cards";
import {
  absoluteZero,
  crystalWings,
  frostBreath,
  glacialHarvest,
  slipperyTrack,
  snowboundOpponents,
  wingsTile,
} from "../characters/fairy/cards";
import { amaterasuBreeze, bloodTear, eternalEclipse, scarletMirage, susanooSword } from "../characters/kage/cards";
import { facelessEclipse, hollowMirror, plantGhostTraps, silentStep } from "../characters/warden/cards";
import { hollowClone } from "../characters/warden/shadow";
import { currentTunnel, deluge, purifyingUndertow, reverseCurrent, tunnelExit } from "../characters/auric/cards";
import { leviathanLeap } from "../characters/auric/tide";
import { finalGrimoire, handSpasm, selfFlagellation, tamperedClause } from "../characters/scribe/cards";
import { writeBloodSeals } from "../characters/scribe/seals";
import { avalanche, doubleImpact, glacialHunt, scentOfBlood } from "../characters/bjorn/cards";
import { raiseCrystals } from "../characters/bjorn/crystals";
import {
  abyssRift,
  apocalypseFall,
  ashAura,
  desecrate,
  firmamentPortal,
  graceFlight,
  holyPillar,
  prayer,
  seraphJudgment,
  toFirmament,
} from "../characters/seraphiel/cards";
import type { TimedBlessing } from "../board/types";
import type { Clause } from "../characters/scribe/types";
import {
  borrowHeart,
  enchantedKiss,
  enchantressBlocker,
  forcedWaltz,
  setLoveShield,
} from "../characters/enchantress/cards";
import { goAllIn, plantBluff, rigLuck, spinRoulette, tossCoin } from "../characters/jester/cards";
import type { RouletteColour } from "../characters/jester/types";
import { brood, metamorphose, morwenBlocker, raiseMoon, scentPrey, whistle } from "../characters/morwen/cards";
import { portalBar } from "../characters/morwen/portalBar";
import type { BeastKind } from "../characters/morwen/types";
import { callNight, necromancerBlocker, openGraves, raiseColossus, swapBody } from "../characters/necromancer/cards";
import { infect } from "../characters/necromancer/falls";
import { VERDICT_MULTIPLIER } from "../characters/themis/verdict";
import { opponentsInSpace } from "../board/reach";
import type { CoverTable } from "../board/cover";
import { grandBall } from "../characters/enchantress/ball";
import type { DanceStep } from "../characters/enchantress/types";
import type { CardInstance, GameState, Player, PlayerId } from "../core/state";

/** Charge the Void Hunger feeds Zarek's Void. */
export const VOID_HUNGER_CHARGE = 2;
/** Tiles ahead the Hungry Rift reaches for a harm. */
export const HUNGRY_RIFT_RANGE = 15;

/** What a card's blockers look at beyond the player: the board and what covers or has emptied its tiles. */
export type HarmTable = Pick<
  GameState,
  | "board"
  | "blackFlames"
  | "winter"
  | "destroyedTraps"
  | "pinnedTraps"
  | "enchantedTiles"
  | "scarletFlames"
  | "voidScars"
  | "players"
  | "elementals"
  | "floodedTiles"
  | "bonusTurn"
  | "beasts"
  | "souls"
  | "dead"
> &
  CoverTable;

/** A character's own card in someone else's hand (stolen) is dead; some need something more. */
export function exclusiveBlocker(table: HarmTable, player: Player, cardId: CardId): GameErrorCode | null {
  const { exclusive } = CARD_CATALOG[cardId];
  if (!exclusive) return null;
  if (player.ability !== exclusive) return "NOT_YOUR_CARD";
  switch (cardId) {
    case "markedCard":
      return player.luckRigged ? "LUCK_ALREADY_RIGGED" : null;
    case "roulette":
    case "allIn":
      return opponentsInSpace(table.board, table.players, player.id).length > 0 ? null : "NO_ONE_HERE";
    case "hotBlood":
      return player.akane.innerFlame > 0 ? null : "NO_INNER_FLAME";
    case "scarletFever":
      return leadingOpponent(table, player.id) ? null : "NO_ONE_HERE";
    case "scarletSupernova": {
      const { fires, burning } = supernovaFuel(table, player.id);
      return fires + burning > 0 ? null : "NO_FIRE";
    }
    case "voidHunger":
    case "swiftPrayer":
    case "darkRite":
      return isAbilityReady(player) ? "ABILITY_ALREADY_READY" : null;
    case "hungryRift":
      if (player.zarek.hold.length >= VOID_CAPACITY) return "VOID_FULL";
      return harmAhead(table, player) ? null : "NO_HARM_AHEAD";
    case "voidEcho":
      if (player.zarek.hold.length === 0) return "VOID_EMPTY";
      return player.zarek.hold.length >= VOID_CAPACITY ? "VOID_FULL" : null;
    case "glacialPunch":
      return rivalsOf(table.players, player.id).some((rival) => !getTile(table.board, rival.position).track)
        ? null
        : "NO_ONE_HERE";
    case "graceFlight":
      // Hands seen face down may hold one.
      return table.players.some(({ hand }) =>
        hand.some((held) => isHiddenCard(held) || DIVINE_CARDS.includes(held.cardId)),
      )
        ? null
        : "NO_HEAVEN_CARDS";
    case "tectonicFortification":
      return canFortify(table, player.id) ? null : "INVALID_WALL";
    case "riptideLash":
      return table.elementals.tethers.some((tether) => tether.owner === player.id) ||
        lashTarget(table.board, table.players, player.id)
        ? null
        : "NO_TARGET_AHEAD";
    case "elementalExchange":
      return exchangeSource(table.elementals, player.id, null) ? null : "NO_CREATION";
    case "catalyticStep":
    case "strictEquivalence":
    case "graveyardRaider":
      return alchemyBlocker(table, player, cardId);
    case "overloadThruster":
      return alvaBlocker(table.players, player, cardId);
    case "amaterasuBreeze":
      return table.blackFlames.length > 0 ? null : "NO_BLACK_FIRE";
    case "crystalWings":
      return wingsTile(table, player) !== null ? null : "NO_SNOW_AHEAD";
    case "glacialHarvest":
      return snowboundOpponents(table.players, player.id).length > 0 ? null : "NO_SNOWBOUND";
    case "hollowClone":
      return player.warden.clone === null ? null : "CLONE_ALREADY_UP";
    case "hollowMirror":
      return player.warden.stolen.length > 0 ? null : "NO_STOLEN_ABILITY";
    case "currentTunnel":
      return tunnelExit(table, player) !== null ? null : "NO_WATER_AHEAD";
    case "firmamentPortal":
      if (firmamentPortal(table, player) === null) return "NO_HEAVEN_AHEAD";
      return portalBar(table.beasts, player.id, true) ? "CAUGHT_IN_WEB" : null;
    case "abyssRift":
      return table.board.tracks.some((track) => track.realm === "infernal") ? null : "NO_HELL";
    case "forcedWaltz":
    case "borrowedHeart":
    case "loveShield":
      return enchantressBlocker(table.board, table.players, player, cardId);
    case "whistle":
    case "preyScent":
    case "metamorphosis":
    case "brood":
      return morwenBlocker(table, player, cardId);
    case "plagueBreath":
    case "bodySwap":
    case "graveHands":
    case "boneColossus":
    case "nightOfTheDead":
      return necromancerBlocker(table, player, cardId);
    default:
      return null;
  }
}

/** The first harm in sight within HUNGRY_RIFT_RANGE ahead: hidden traps stay secret, spent or covered ones are gone. */
function harmAhead(table: HarmTable, player: Player): { tile: TileId; threat: Threat } | null {
  const { board } = table;
  for (const tile of walkPath(board, player.position, HUNGRY_RIFT_RANGE, player.realmEntry)) {
    const threat = visibleHarm(table, tile);
    if (threat) return { tile, threat };
  }
  return null;
}

/** The nearest rift of `owner`'s behind `target`, where the Rift Call drags them. */
export function riftBehind(board: Board, target: Player, owner: PlayerId): TileId | null {
  const behind = pushPath(board, target.position, board.tiles.length, target.realmEntry);
  return behind.find((tile) => getTile(board, tile).rift?.owner === owner) ?? null;
}

/** What some of the characters' own cards ask for when played. */
interface ExclusiveChoice {
  element?: Element | null;
  clauses?: readonly Clause[];
  blessings?: readonly TimedBlessing[];
  dance?: readonly DanceStep[];
  colour?: RouletteColour | null;
  beastId?: string;
  beastTarget?: PlayerId;
  form?: BeastKind;
  /** Turned by the Silent Verdict (see VERDICT_MULTIPLIER). */
  doubled?: boolean;
}

/** The characters' own cards, after cardPlay has paid for them and handled wards and the Silent Verdict. */
export function playExclusive(
  draft: Draft,
  playerId: PlayerId,
  card: CardInstance,
  targetId: PlayerId | null,
  rollDie: DiceRoller,
  {
    element = null,
    clauses,
    blessings,
    dance,
    colour = null,
    beastId,
    beastTarget,
    form,
    doubled = false,
  }: ExclusiveChoice = {},
): void {
  const player = playerIn(draft, playerId);

  switch (card.cardId) {
    case "enchantedKiss":
      if (targetId !== null) enchantedKiss(draft, playerId, targetId);
      return;
    case "forcedWaltz":
      forcedWaltz(draft, playerId);
      return;
    case "borrowedHeart":
      borrowHeart(draft, playerId);
      return;
    case "loveShield":
      setLoveShield(draft, playerId, card);
      return;
    case "grandBall":
      grandBall(draft, playerId, dance);
      return;
    case "coinToss":
      tossCoin(draft, playerId);
      return;
    case "markedCard":
      rigLuck(draft, playerId);
      return;
    case "bluff":
      if (targetId !== null) plantBluff(draft, playerId, targetId, doubled ? VERDICT_MULTIPLIER : 1);
      return;
    case "roulette":
      spinRoulette(draft, playerId, colour);
      return;
    case "allIn":
      goAllIn(draft, playerId, rollDie);
      return;
    case "whistle":
      whistle(draft, playerId, beastId, beastTarget);
      return;
    case "preyScent":
      scentPrey(draft, playerId);
      return;
    case "metamorphosis":
      metamorphose(draft, playerId, form);
      return;
    case "brood":
      brood(draft, playerId);
      return;
    case "crimsonMoon":
      raiseMoon(draft, playerId);
      return;
    case "plagueBreath":
      if (targetId !== null) infect(draft, targetId, playerId);
      return;
    case "bodySwap":
      swapBody(draft, playerId, beastId);
      return;
    case "graveHands":
      openGraves(draft, playerId);
      return;
    case "boneColossus":
      raiseColossus(draft, playerId);
      return;
    case "nightOfTheDead":
      callNight(draft, playerId);
      return;
    case "blindJustice":
      blindJustice(draft, playerId);
      return;
    case "confiscation":
      if (targetId !== null) confiscate(draft, playerId, targetId);
      return;
    case "justiceMark":
      markEveryone(draft, playerId);
      return;
    case "containmentDecree":
      issueDecree(draft, playerId);
      return;
    case "finalJudgment":
      if (targetId !== null) finalJudgment(draft, playerId, targetId, rollDie);
      return;
    case "hotBlood":
      hotBlood(draft, playerId);
      return;
    case "emberStep":
      emberStep(draft, playerId);
      return;
    case "scarletFever":
      scarletFever(draft, playerId);
      return;
    case "pureFuel":
      pureFuel(draft, playerId);
      return;
    case "scarletSupernova":
      scarletSupernova(draft, playerId);
      return;
    case "voidHunger":
      feedVoid(draft, playerId);
      return;
    case "hungryRift": {
      const harm = harmAhead(harmTableOf(draft), player);
      if (harm) devour(draft, playerId, harm.tile, harm.threat);
      return;
    }
    case "voidEcho": {
      const item = player.zarek.hold.at(-1);
      if (!item) return;
      updatePlayer(draft, playerId, (current) => ({ zarek: { idle: 0, hold: [...current.zarek.hold, item] } }));
      draft.events.push({ type: "voidEchoed", playerId, item });
      return;
    }
    case "tectonicFortification":
      fortify(draft, playerId);
      return;
    case "riptideLash":
      riptideLash(draft, playerId);
      return;
    case "forcedTailwind":
      if (targetId !== null) forceTailwind(draft, playerId, targetId);
      return;
    case "elementalExchange":
      exchangeElement(draft, playerId, element);
      return;
    case "elementalConvergence":
      convergeAll(draft, playerId);
      return;
    case "catalyticStep":
      catalyticStep(draft, playerId);
      return;
    case "polarityContamination":
      if (targetId !== null) contaminate(draft, playerId, targetId);
      return;
    case "graveyardRaider":
      raidGraveyards(draft, playerId);
      return;
    case "strictEquivalence":
      if (targetId !== null) strictEquivalence(draft, playerId, targetId);
      return;
    case "magnumOpus":
      magnumOpus(draft, playerId);
      return;
    case "malwareInjection":
      if (targetId !== null) malwareInjection(draft, playerId, targetId);
      return;
    case "overloadThruster":
      overloadThruster(draft, playerId);
      return;
    case "firewallLock":
      if (targetId !== null) firewallLock(draft, playerId, targetId);
      return;
    case "dataCollapse":
      if (targetId !== null) dataCollapse(draft, playerId, targetId, doubled ? VERDICT_MULTIPLIER : 1);
      return;
    case "apocalypseProtocol":
      apocalypseProtocol(draft, playerId);
      return;
    case "voidApex":
      voidApex(draft, playerId);
      return;
    case "bloodTear":
      bloodTear(draft, playerId);
      return;
    case "scarletMirage":
      if (targetId !== null) scarletMirage(draft, playerId, targetId);
      return;
    case "amaterasuBreeze":
      amaterasuBreeze(draft, playerId);
      return;
    case "susanooSword":
      susanooSword(draft, playerId);
      return;
    case "eternalEclipse":
      eternalEclipse(draft, playerId);
      return;
    case "frostBreath":
      frostBreath(draft, playerId);
      return;
    case "slipperyTrack":
      if (targetId !== null) slipperyTrack(draft, playerId, targetId);
      return;
    case "crystalWings":
      crystalWings(draft, playerId);
      return;
    case "glacialHarvest":
      glacialHarvest(draft, playerId);
      return;
    case "absoluteZero":
      absoluteZero(draft, playerId);
      return;
    case "silentStep":
      silentStep(draft, playerId);
      return;
    case "ghostTrap":
      plantGhostTraps(draft, playerId);
      return;
    case "hollowClone":
      hollowClone(draft, playerId);
      return;
    case "hollowMirror":
      hollowMirror(draft, playerId);
      return;
    case "facelessEclipse":
      facelessEclipse(draft, playerId);
      return;
    case "purifyingUndertow":
      purifyingUndertow(draft, playerId);
      return;
    case "reverseCurrent":
      reverseCurrent(draft, playerId);
      return;
    case "currentTunnel":
      currentTunnel(draft, playerId);
      return;
    case "seaDragonDive":
      leviathanLeap(draft, playerId);
      return;
    case "sunkenDeluge":
      deluge(draft, playerId);
      return;
    case "selfFlagellation":
      selfFlagellation(draft, playerId);
      return;
    case "bloodAndAshSeals":
      writeBloodSeals(draft, playerId);
      return;
    case "tamperedClause":
      if (targetId !== null) tamperedClause(draft, playerId, targetId, clauses);
      return;
    case "cursedHandSpasm":
      if (targetId !== null) handSpasm(draft, playerId, targetId, rollDie);
      return;
    case "livingGrimoire":
      finalGrimoire(draft, playerId, clauses);
      return;
    case "scentOfBlood":
      scentOfBlood(draft, playerId);
      return;
    case "doubleImpact":
      doubleImpact(draft, playerId);
      return;
    case "glacialPunch":
      raiseCrystals(draft, playerId);
      return;
    case "avalanche":
      avalanche(draft, playerId);
      return;
    case "glacialHunt":
      glacialHunt(draft, playerId);
      return;
    case "swiftPrayer":
    case "darkRite":
      prayer(draft, playerId);
      return;
    case "graceFlight":
      graceFlight(draft, playerId);
      return;
    case "firmamentPortal":
      toFirmament(draft, playerId);
      return;
    case "holyPillar":
      holyPillar(draft, playerId);
      return;
    case "seraphJudgment":
      seraphJudgment(draft, playerId, blessings);
      return;
    case "celestialDesecration":
      if (targetId !== null) desecrate(draft, playerId, targetId);
      return;
    case "abyssRift":
      if (targetId !== null) abyssRift(draft, playerId, targetId);
      return;
    case "ashAura":
      ashAura(draft, playerId);
      return;
    case "apocalypseFall":
      apocalypseFall(draft, playerId);
      return;
    case "riftCall": {
      if (targetId === null) return;
      const target = playerIn(draft, targetId);
      const rift = riftBehind(draft.state.board, target, playerId);
      if (rift === null) return;
      draft.events.push({ type: "cardTeleported", playerId: targetId, from: target.position, to: rift });
      updatePlayer(draft, targetId, () => ({ realmEntry: null }));
      resolveLanding(draft, targetId, rift);
      return;
    }
  }
}

export function harmTableOf(draft: Draft): HarmTable {
  return {
    board: draft.state.board,
    blackFlames: draft.blackFlames,
    winter: draft.winter,
    destroyedTraps: draft.destroyedTraps,
    pinnedTraps: draft.pinnedTraps,
    enchantedTiles: draft.enchantedTiles,
    scarletFlames: draft.scarletFlames,
    seals: draft.seals,
    voidScars: draft.voidScars,
    players: draft.players,
    elementals: draft.elementals,
    floodedTiles: draft.floodedTiles,
    bonusTurn: draft.state.bonusTurn,
    beasts: draft.beasts,
    souls: draft.souls,
    dead: draft.dead,
  };
}

function feedVoid(draft: Draft, playerId: PlayerId): void {
  const before = playerIn(draft, playerId);
  let player = before;
  let becameReady = false;
  for (let meal = 0; meal < VOID_HUNGER_CHARGE; meal++) {
    const charged = chargeAbility(player, { fromBoard: true });
    player = charged.player;
    becameReady ||= charged.becameReady;
  }
  const charge = player.abilityCharge - before.abilityCharge;
  if (charge === 0) return;
  updatePlayer(draft, playerId, () => ({ abilityCharge: player.abilityCharge }));
  draft.events.push({ type: "voidFed", playerId, charge });
  if (becameReady) draft.events.push({ type: "abilityReady", playerId, ability: "theVoid" });
}
