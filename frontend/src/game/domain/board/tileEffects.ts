import { at } from "../core/invariant";
import { randomId } from "../core/random";
import { announceReady, chargeInDraft } from "../abilities/charge";
import { BLESSING_ENERGY } from "./realms";
import { cutAtCrystal, shatterCrystal } from "../characters/bjorn/crystals";
import { crossSpecters } from "../characters/warden/specters";
import { DIVINE_CHAINS_ROUNDS, isFallen, isSeraph, offerGrace } from "../characters/seraphiel/seraph";
import { CARD_CATALOG } from "../cards/catalog";
import { drawCard, giveCard } from "../cards/hand";
import { rivalsOf } from "../core/teams";
import { gainEnergy } from "../core/energy";
import { grantBlessing } from "./blessings";
import { loseTurns } from "./harm";
import { moveTo, playerIn, updatePlayer, type Draft } from "../core/draft";
import { unpinPassed } from "../characters/archer/arrowRain";
import { stepsTo, walkPath } from "./paths";
import { clipAtWalls } from "../characters/tenzai/elements";
import { cutAtFrog, meetFrog } from "../characters/morwen/frog";
import { websOn } from "../characters/morwen/spider";
import { wolvesAfter } from "../characters/morwen/wolf";
import type { Blessing, TileEffect, TileId } from "./types";
import type { PlayerId } from "../core/state";

/** What the tile itself does once nothing else on it (fire, snow, seals, wards, harm) has taken over. */
export function applyTileEffect(
  draft: Draft,
  playerId: PlayerId,
  landed: TileId,
  effect: TileEffect,
  { skipping }: { skipping: boolean },
): void {
  const { board } = draft.state;
  switch (effect.kind) {
    case "portal": {
      const track = effect.realm
        ? board.tracks.find((candidate) => candidate.entries.some((entry) => entry.portal === landed))
        : undefined;
      // The spider's thread holds them out of any portal, the wolf's teeth out of heaven and hell.
      const webbed = websOn(draft.beasts, playerId).length > 0;
      if (webbed || (track && wolvesAfter(draft.beasts, playerId).length > 0)) {
        draft.events.push({ type: "portalBarred", playerId, tile: landed, beast: webbed ? "spider" : "wolf" });
        break;
      }
      // Heaven stays shut to the Fallen Angel, and its chains hold him there.
      if (track?.realm === "celestial" && isFallen(playerIn(draft, playerId))) {
        updatePlayer(draft, playerId, (player) => ({
          skipTurns: player.skipTurns + DIVINE_CHAINS_ROUNDS,
          chained: player.chained + DIVINE_CHAINS_ROUNDS,
        }));
        draft.events.push({ type: "heavenBarred", playerId, tile: landed, rounds: DIVINE_CHAINS_ROUNDS });
        break;
      }
      if (track) {
        const entrance = at(track.tiles, 0);
        updatePlayer(draft, playerId, () => ({ realmEntry: { portal: landed, exit: effect.to } }));
        draft.events.push({
          type: "realmEntered",
          playerId,
          realm: track.realm,
          from: landed,
          to: entrance,
        });
        moveTo(draft, playerId, entrance);
        break;
      }
      draft.events.push({ type: "portalEntered", playerId, from: landed, to: effect.to });
      moveTo(draft, playerId, effect.to);
      break;
    }
    case "blessing":
      if (isTimedBlessing(effect.blessing) && isSeraph(playerIn(draft, playerId))) {
        offerGrace(draft, playerId, landed, "blessing");
        break;
      }
      applyBlessing(draft, playerId, landed, effect.blessing);
      break;
    case "advance": {
      // Tenzai's walls stop the advance like any walk.
      const way = walkPath(board, landed, stepsTo(board, landed, effect.to));
      const { path: open, frog, rest } = cutAtFrog(draft, playerId, way);
      const { path, crystal } = cutAtCrystal(draft, playerId, clipAtWalls(draft, playerId, open).path);
      draft.events.push(
        { type: "advanceTriggered", playerId, from: landed, to: effect.to },
        { type: "playerMoved", playerId, path },
      );
      crossSpecters(draft, playerId, path);
      if (crystal === null) moveTo(draft, playerId, path.at(-1) ?? landed);
      else shatterCrystal(draft, playerId, crystal);
      unpinPassed(draft, path);
      if (frog && crystal === null && path.at(-1) === frog.tile) meetFrog(draft, playerId, frog, rest);
      break;
    }
    case "extraTurn":
      draft.events.push({ type: "extraTurnGranted", playerId, tile: landed });
      draft.extraTurn = true;
      break;
    case "skipTurn":
      if (skipping) loseTurns(draft, playerId, landed);
      break;
    case "card": {
      const infernal = effect.cardId !== undefined && CARD_CATALOG[effect.cardId].infernal;
      // A relic is that very card, a fresh copy each time; any other card tile draws, as hell's does with no one to aim it at.
      if (effect.cardId && !infernal && isSeraph(playerIn(draft, playerId)))
        offerGrace(draft, playerId, landed, "relic");
      else if (effect.cardId && !(infernal && rivalsOf(draft.players, playerId).length === 0))
        giveCard(draft, playerId, {
          uid: randomId(draft.random),
          cardId: effect.cardId,
        });
      else drawCard(draft, playerId);
      break;
    }
    case "trap":
    case "curse":
    case "none":
      break;
  }
}

function isTimedBlessing(blessing: Blessing): boolean {
  return blessing !== "energy" && blessing !== "charge" && blessing !== "shield";
}

function applyBlessing(draft: Draft, playerId: PlayerId, tile: TileId, blessing: Blessing): void {
  if (blessing === "charge") {
    const { gained, becameReady } = chargeInDraft(draft, playerId, 1, { fromBoard: true });
    draft.events.push({ type: "blessingReceived", playerId, blessing, tile, energyGained: 0, charged: gained > 0 });
    if (becameReady) announceReady(draft, playerId);
    return;
  }
  if (blessing !== "energy") {
    if (blessing === "shield") updatePlayer(draft, playerId, () => ({ shielded: true }));
    else grantBlessing(draft, playerId, blessing);
    draft.events.push({ type: "blessingReceived", playerId, blessing, tile, energyGained: 0 });
    return;
  }
  const energyGained = gainEnergy(draft, playerId, BLESSING_ENERGY);
  draft.events.push({ type: "blessingReceived", playerId, blessing, tile, energyGained });
}
