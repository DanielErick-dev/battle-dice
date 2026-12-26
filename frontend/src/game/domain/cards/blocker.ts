import { alliesOf } from "../core/teams";
import { CARD_CATALOG, helpsAllies, instanceCost, type CardId } from "./catalog";
import { inHell } from "../characters/seraphiel/seraph";
import { starTarget } from "./rewards";
import { MAX_ENERGY } from "../core/energy";
import { isAbilityReady } from "../abilities/charge";
import type { GameErrorCode } from "../core/errors";
import { pathReached } from "../board/board";
import { isFrozen } from "../characters/fairy/winter";
import { exclusiveBlocker, type HarmTable } from "./exclusive";
import { websOn } from "../characters/morwen/spider";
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
  if (cardId === "mysticGate" && nextPortalAhead(table, player.position, player.realmEntry) === null) {
    return "NO_PORTAL_AHEAD";
  }
  if (cardId === "mysticGate" && websOn(table.beasts, player.id).length > 0) return "CAUGHT_IN_WEB";
  if (cardId === "celestialLight" && player.energy >= MAX_ENERGY) return "ENERGY_FULL";
  if (cardId === "ascension" && (player.ability === null || isAbilityReady(player))) return "ABILITY_ALREADY_READY";
  if (cardId === "abyssCall" && !board.tracks.some((track) => track.realm === "infernal")) return "NO_HELL";
  if (cardId === "hellDebt" && inHell(board, player.position)) return "STILL_IN_HELL";
  if (cardId === "hellDebt" && player.hellWounds.length === 0) return "NO_HELL_WOUNDS";
  if (cardId === "goldenHourglass" && table.bonusTurn) return "EXTRA_TURN_WON";
  if (cardId === "shootingStar" && starTarget(table, player) === null) return "NO_STAR_TARGET";
  const { sacrifices = 0, stake = 0 } = CARD_CATALOG[cardId];
  if (player.hand.length <= sacrifices + stake) return "NO_SACRIFICE";
  if (helpsAllies(CARD_CATALOG[cardId]) && alliesOf(table.players, player.id).length === 0) return "NO_ALLY";
  return exclusiveBlocker(table, player, cardId);
}

/** What can lie over a tile and take its place while it lasts. */
export type CoverTable = Pick<CardTable, "board" | "blackFlames" | "scarletFlames" | "winter" | "enchantedTiles">;

/** Under fire, snow or ice the tile's own effect is gone for now. */
export function isCovered(table: CoverTable, tile: TileId): boolean {
  return (
    table.blackFlames.some((flame) => flame.tile === tile) ||
    table.scarletFlames.some((flame) => flame.tile === tile) ||
    table.enchantedTiles.some((enchanted) => enchanted.tile === tile) ||
    isFrozen(table.winter, table.board.startTile, tile)
  );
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
