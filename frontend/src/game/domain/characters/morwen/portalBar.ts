import type { PlayerId } from "../../core/state";
import { websOn } from "./spider";
import type { Beast } from "./types";
import { wolvesAfter } from "./wolf";

/** Which beast keeps `playerId` out of a portal: a web out of any, a wolf out of those to heaven and hell. */
export function portalBar(beasts: readonly Beast[], playerId: PlayerId, toRealm: boolean): "spider" | "wolf" | null {
  if (websOn(beasts, playerId).length > 0) return "spider";
  return toRealm && wolvesAfter(beasts, playerId).length > 0 ? "wolf" : null;
}
