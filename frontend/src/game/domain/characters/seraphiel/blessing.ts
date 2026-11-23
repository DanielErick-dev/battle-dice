import { countBlessing } from "./cards";
import { isSeraph, offerGrace } from "./seraph";
import { inHeaven } from "../../board/blessings";
import { randomId, randomItem } from "../../core/random";
import { DIVINE_CARDS } from "../../cards/catalog";
import { giveCard } from "../../cards/hand";
import { playerIn, type Draft } from "../../core/draft";
import { grantBlessing, TIMED_BLESSINGS } from "../../board/blessings";
import type { PlayerId } from "../../core/state";

const SERAPH_CARD_CHANCE = 0.5;

/** A random timed blessing or heaven card. */
export function seraphielBlessing(draft: Draft, playerId: PlayerId): void {
  if (isSeraph(playerIn(draft, playerId))) countBlessing(draft, playerId);
  // Inside heaven he picks the blessing himself.
  const { position } = playerIn(draft, playerId);
  if (inHeaven(draft.state.board, position)) {
    offerGrace(draft, playerId, position, "blessing");
    return;
  }
  if (draft.random() < SERAPH_CARD_CHANCE) {
    giveCard(draft, playerId, {
      uid: randomId(draft.random),
      cardId: randomItem(DIVINE_CARDS, draft.random),
    });
    return;
  }
  const blessing = randomItem(TIMED_BLESSINGS, draft.random);
  grantBlessing(draft, playerId, blessing);
  draft.events.push({
    type: "blessingReceived",
    playerId,
    blessing,
    tile: playerIn(draft, playerId).position,
    energyGained: 0,
  });
}
