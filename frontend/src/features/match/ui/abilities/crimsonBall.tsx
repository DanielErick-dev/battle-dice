import { charmedBy } from "@/game/domain/characters/enchantress/charm";
import type { AbilityFlow } from "./types";

/** Baile Carmesim: each charmed opponent's landing tile is clicked on the board, the camera on them in turn. */
export const crimsonBall: AbilityFlow = {
  start: ({ view, player }) => (charmedBy(view.players, player.id).length > 0 ? "dance" : null),
};
