/** Cronos: the clock his gears throw open, and the one that closes on whoever's time he bends. */
import { useState } from "react";
import { TimeDial } from "@/features/characters/cronos/TimeDial";
import { TILE_HEIGHT } from "@/features/shared/board/boardLayout";
import { FIGURE_HEIGHT } from "@/features/characters/core/figure";
import type { TileEffectView } from "../../model/matchView";
import type { BoardFx, TokenFx } from "./types";

export function GearClock({ token: { player, abilityCast, character } }: { token: TokenFx }) {
  if (player.ability !== "timeWarp") return null;
  return <TimeDial mode="wind" trigger={abilityCast} delay={character?.castBeatSeconds} />;
}

/** Mounted for the whole match, so its shader compiles with the scene; it stays where it last struck until it fades. */
export function BentTime({ fx: { view, layout } }: { fx: BoardFx }) {
  const [last, setLast] = useState<TileEffectView | null>(null);
  const bent = view.effect?.kind === "timeBent" ? view.effect : null;
  if (bent && bent !== last) setLast(bent);
  const [x, y, z] = layout.position(last?.from ?? 0);
  return (
    <group position={[x, y + TILE_HEIGHT / 2, z]} scale={FIGURE_HEIGHT / 1.7}>
      <TimeDial mode={last?.time === "reverse" ? "invert" : "halt"} trigger={last} delay={0.35} />
    </group>
  );
}
