/** Shadow Warden: his shadow traps, on his own screen only (maskView keeps them off everyone else's). */
import { characterFor } from "@/features/characters";
import { SPECTER_TEXT } from "../../ui/placementText";
import { SpecterFigure } from "@/features/characters/warden/SpecterFigure";
import { ShadowSmoke } from "@/features/characters/warden/ShadowSmoke";
import { headingAlong, pathDirection } from "../token/tokenPlacement";
import type { BoardFx } from "./types";

export function ShadowTraps({ fx: { view, board, layout, shown } }: { fx: BoardFx }) {
  return view.specters
    .filter((specter) => shown(specter.tile))
    .map((specter) => {
      const warden = characterFor(specter.owner);
      return warden ? (
        <SpecterFigure
          key={`${specter.owner}:${specter.tile}`}
          model={warden.model}
          position={layout.position(specter.tile)}
          color={warden.color}
          disguised={false}
          facing={headingAlong(pathDirection(board, layout, specter.tile))}
          label={SPECTER_TEXT[specter.kind].name}
        />
      ) : null;
    });
}

/** Smoke where the Warden slipped into or out of the dark, or where his clone burst. */
export function WardenSmoke({ fx: { view, layout } }: { fx: BoardFx }) {
  const smoke = view.fx.smoke;
  return smoke ? <ShadowSmoke key={`smoke${smoke.id}`} position={layout.position(smoke.tile)} seed={smoke.id} /> : null;
}
