import { alliesOf } from "../core/teams";
import { CARD_CATALOG, helpsAllies, instanceCost, type CardId } from "./catalog";
import { inHell } from "../characters/seraphiel/seraph";
import { starTarget } from "./rewards";
import { MAX_ENERGY } from "../core/energy";
import { isAbilityReady } from "../abilities/charge";
import type { GameErrorCode } from "../core/errors";
import { isOffBoard } from "../core/playerStatus";
import { getTile, pathReached } from "../board/board";
import { isCovered, type CoverTable } from "../board/cover";
import { exclusiveBlocker, type HarmTable } from "./exclusive";
import { portalBar } from "../characters/morwen/portalBar";
import { isBlackedOut } from "../characters/alva/systems";
import type { RealmEntry, TileId } from "../board/types";
import type { Player } from "../core/state";

/** What a card's blockers look at beyond the player: the board and what covers or has emptied its tiles. */
export type CardTable = HarmTable;

/** Blockers from the player's own state, shared with the UI; turn rules (cards per turn) are checked on play. */
export function cardBlocker(table: CardTable, player: Player, cardId: CardId, surcharge = 0): GameErrorCode | null {
  const { board } = table;
  if (CARD_CATALOG[cardId].token) return "SEALED_SCROLL";
  if (player.silencedTurns > 0) return "SILENCED";
  // Inside Zarek's Void no card works at all.
  if (player.voidBound) return "IN_THE_VOID";
  if (isBlackedOut(player)) return "BLACKED_OUT";
  if (player.energy < instanceCost({ cardId, surcharge })) return "NOT_ENOUGH_ENERGY";
  if (cardId === "arcaneShield" && player.shielded) return "ALREADY_SHIELDED";
  const { dice } = CARD_CATALOG[cardId];
  // Bonuses add up (combos); only the way the dice are thrown can't be changed twice.
  if (dice === "throw" && player.diceBoost !== null) return "DICE_BOOST_ACTIVE";
  if (cardId === "mysticGate") {
    const portal = nextPortalAhead(table, player.position, player.realmEntry);
    if (portal === null) return "NO_PORTAL_AHEAD";
    const { effect } = getTile(board, portal);
    const toRealm = effect.kind === "portal" && effect.realm !== undefined;
    if (portalBar(table.beasts, player.id, toRealm)) return "CAUGHT_IN_WEB";
  }
  if (cardId === "celestialLight" && player.energy >= MAX_ENERGY) return "ENERGY_FULL";
  if (cardId === "ascension" && (player.ability === null || isAbilityReady(player))) return "ABILITY_ALREADY_READY";
  if (cardId === "abyssCall" && !board.tracks.some((track) => track.realm === "infernal")) return "NO_HELL";
  if (cardId === "hellDebt" && inHell(board, player.position)) return "STILL_IN_HELL";
  if (cardId === "hellDebt" && player.hellWounds.length === 0) return "NO_HELL_WOUNDS";
  if (cardId === "goldenHourglass" && table.bonusTurn) return "EXTRA_TURN_WON";
  if (cardId === "shootingStar" && starTarget(table, player) === null) return "NO_STAR_TARGET";
  const { sacrifices = 0, stake = 0 } = CARD_CATALOG[cardId];
  if (player.hand.length <= sacrifices + stake) return "NO_SACRIFICE";
  const allies = alliesOf(table.players, player.id).filter((ally) => cardId !== "friendlyShove" || !isOffBoard(ally));
  if (helpsAllies(CARD_CATALOG[cardId]) && allies.length === 0) return "NO_ALLY";
  return exclusiveBlocker(table, player, cardId);
}

/** First main-path portal strictly ahead (from a track: ahead of the portal of `entry`), passing by the covered ones. */
export function nextPortalAhead(table: CoverTable, position: TileId, entry?: RealmEntry | null): TileId | null {
  const { board } = table;
  const from = pathReached(board, position, entry);
  const portal = board.tiles.find(
    (tile) =>
      tile.id > from && tile.id <= board.finishTile && tile.effect.kind === "portal" && !isCovered(table, tile.id),
  );
  return portal?.id ?? null;
}
