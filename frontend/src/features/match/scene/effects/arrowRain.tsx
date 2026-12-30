/** Elven Archer: her bow, the volley and the traps its arrows pin down. */
import { useMemo } from "react";
import type { Object3D } from "three";
import { playerColor } from "@/features/characters";
import { ArrowVolley } from "@/features/characters/archer/ArrowVolley";
import { PinnedTrapMark } from "@/features/characters/archer/PinnedTrapMark";
import { BackBow } from "@/features/characters/archer/BackBow";
import { DrawnBow } from "@/features/characters/archer/DrawnBow";
import { FIGURE_HEIGHT } from "@/features/characters/core/figure";
import type { BoardFx, TokenFx } from "./types";

/** The leaf green of the archer who shot them. */
const PINNED_TRAP_COLOR = "#84cc16";

export function PinnedTraps({ fx: { view, layout, shown } }: { fx: BoardFx }) {
  return view.pinnedTraps
    .filter(shown)
    .map((tile) => <PinnedTrapMark key={`pinned${tile}`} position={layout.position(tile)} color={PINNED_TRAP_COLOR} />);
}

export function Volley({ fx: { view, layout } }: { fx: BoardFx }) {
  const volley = view.fx.volley;
  const targets = useMemo(() => volley?.targets.map((tile) => layout.position(tile)) ?? [], [volley?.targets, layout]);
  return (
    volley && (
      <ArrowVolley
        key={`volley${volley.id}`}
        from={layout.position(volley.from)}
        targets={targets}
        color={playerColor(volley.playerId)}
      />
    )
  );
}

/** On her back, and in her hands for a shot. */
export function SlungBow({ token, figure }: { token: TokenFx; figure: Object3D }) {
  const shots = token.character?.bow;
  if (!shots) return null;
  const { acting, seated } = token.live;
  return (
    <>
      <BackBow figure={figure} seated={seated} shots={shots} acting={acting} />
      <DrawnBow figure={figure} size={FIGURE_HEIGHT} shots={shots} acting={acting} />
    </>
  );
}
