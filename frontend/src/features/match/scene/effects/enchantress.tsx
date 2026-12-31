/** The Enchantress: roses on charmed heads, threads from her hand to their hearts, her kiss, her Ball, her borrowing. */
import { useMemo } from "react";
import type { Object3D } from "three";
import { HeadCrown } from "@/features/characters/accessories/HeadCrown";
import type { FigureAnchors } from "@/features/characters/enchantress/anchors";
import { BallCircle } from "@/features/characters/enchantress/BallCircle";
import { BlownKiss } from "@/features/characters/enchantress/BlownKiss";
import { BorrowedHeart } from "@/features/characters/enchantress/BorrowedHeart";
import { CharmedHearts } from "@/features/characters/enchantress/CharmedHearts";
import { CharmThread } from "@/features/characters/enchantress/CharmThread";
import { figureJoints, figurePositions } from "../token/figureTrack";
import { tokenPosition } from "../token/tokenPlacement";
import { effectKey } from "../vfx/effectKey";
import type { BoardFx, TokenFx } from "./types";

const FIGURES: FigureAnchors = { positions: figurePositions, joints: figureJoints };

export function CharmRose({ token, figure }: { token: TokenFx; figure: Object3D }) {
  return token.player.charm ? <HeadCrown figure={figure} crown="rose" /> : null;
}

/** Not while held in the Void Apex's pocket: no thread reaches out there. */
function charmedIn(view: BoardFx["view"]) {
  return view.players.filter((player) => player.charm && !player.voidBound);
}

export function CharmThreads({ fx: { view, board, layout } }: { fx: BoardFx }) {
  return charmedIn(view).map((player) => {
    const by = player.charm?.by ?? "";
    return (
      <CharmThread
        key={`charm${player.id}`}
        figures={FIGURES}
        from={by}
        to={player.id}
        fallbackFrom={tokenPosition(view, board, layout, by)}
        fallbackTo={tokenPosition(view, board, layout, player.id)}
        // Through her Ball the threads go taut and bright: she's pulling them.
        pulled={view.fx.march?.playerId === by}
      />
    );
  });
}

export function CharmHearts({ fx: { view } }: { fx: BoardFx }) {
  const ids = charmedIn(view)
    .map((player) => player.id)
    .join(",");
  const charmed = useMemo(() => (ids ? ids.split(",") : []), [ids]);
  return <CharmedHearts charmed={charmed} figures={FIGURES} />;
}

/** Always mounted, so its materials compile with the scene: it plays whenever an effect carries a kiss. */
export function BlownKisses({ fx: { view } }: { fx: BoardFx }) {
  const effect = view.effect;
  const from = effect?.love?.kisserId;
  const to = effect?.playerId;
  const key = effect ? effectKey(effect) : null;
  const kiss = useMemo(() => (from && to && key !== null ? { key, from, to } : null), [key, from, to]);
  return <BlownKiss kiss={kiss} figures={FIGURES} />;
}

export function CrimsonBallCircle({ fx: { view } }: { fx: BoardFx }) {
  return (
    <BallCircle dancer={view.fx.march?.playerId ?? null} grand={Boolean(view.effect?.love?.grand)} figures={FIGURES} />
  );
}

export function BorrowedHearts({ fx: { view } }: { fx: BoardFx }) {
  const effect = view.effect?.kind === "heartBorrowed" ? view.effect : null;
  const from = effect?.love?.donorId;
  const to = effect?.playerId;
  const key = effect ? effectKey(effect) : null;
  const borrowing = useMemo(() => (from && to && key !== null ? { key, from, to } : null), [key, from, to]);
  return <BorrowedHeart borrowing={borrowing} figures={FIGURES} />;
}
