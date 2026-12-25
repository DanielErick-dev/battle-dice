/** Flesh Scribe: the forbidden seals on the board. */
import { playerColor } from "@/features/characters";
import { sharesSecrets } from "@/game/domain/core/teams";
import { HIDDEN } from "@/game/domain/core/hidden";
import { SEAL_TEXT } from "../../ui/placementText";
import { SealScroll } from "@/features/characters/scribe/SealScroll";
import type { BoardFx } from "./types";

/** A closed scroll for everyone; only its owner's side sees which seal it is. */
export function Seals({ fx: { view, layout, viewerId, shown } }: { fx: BoardFx }) {
  return view.seals
    .filter((seal) => shown(seal.tile))
    .map((seal) => (
      <SealScroll
        key={`${seal.owner}:${seal.tile}`}
        position={layout.position(seal.tile)}
        color={playerColor(seal.owner)}
        label={
          sharesSecrets(view.players, viewerId, seal.owner) && seal.kind !== HIDDEN
            ? SEAL_TEXT[seal.kind].name
            : undefined
        }
      />
    ));
}
