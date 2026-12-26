/** Tile effects anyone can set off: a realm's gate opening and a hidden trap springing. */
import { useState } from "react";
import { effectKey } from "../vfx/effectKey";
import { HiddenTrapBurst } from "../vfx/HiddenTrapBurst";
import { RealmGate } from "../realm/RealmGate";
import { TILE_HEIGHT, type Vec3 } from "@/features/shared/board/boardLayout";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { MysticPortal } from "../vfx/MysticPortal";
import { GATE_AHEAD, GATE_DIVE_SECONDS, GATE_OPEN_SECONDS } from "../token/gateDive";
import { figurePositions } from "../token/figureTrack";
import { GATES } from "../token/tokenSignals";
import { pathDirection } from "../token/tokenPlacement";
import type { BoardFx } from "./types";

/** Where a pooled tile effect waits while nothing plays: hidden, so any spot will do. */
const IDLE: Vec3 = [0, 0, 0];

/** One gate per realm on the board, pooled: mounted for the whole match and replayed on each entry. */
export function Gate({ fx: { view, board, layout } }: { fx: BoardFx }) {
  const gate = view.effect?.kind === "realmEnter" ? view.effect : null;
  const realms = [...new Set(board.tracks.map((track) => track.realm))];
  return realms.map((realm) => {
    const playing = gate?.realm === realm ? gate : null;
    return (
      <RealmGate
        key={realm}
        realm={realm}
        position={playing ? layout.position(playing.from) : IDLE}
        trigger={playing ? effectKey(playing) : null}
      />
    );
  });
}

/** Pooled on boards with hidden traps: replayed on each trap sprung. */
export function HiddenTrap({ fx: { view, board, layout } }: { fx: BoardFx }) {
  const effect = view.effect?.kind === "hiddenTrap" ? view.effect : null;
  return (
    board.trapZones.length > 0 && (
      <HiddenTrapBurst
        position={effect ? layout.position(effect.from) : IDLE}
        trigger={effect ? effectKey(effect) : null}
      />
    )
  );
}

/** The Mystic Gate card or a shortcut tile: a portal opens ahead of the figure, and another behind where it comes out. */
export function MysticGate({ fx: { view, board, layout } }: { fx: BoardFx }) {
  const effect = view.effect && GATES.has(view.effect.kind) ? view.effect : null;
  const player = view.players.find((one) => one.id === effect?.playerId);
  if (!effect || !player) return null;
  const portal = (tile: number, side: 1 | -1, feet: Vec3) => {
    const [dx, , dz] = pathDirection(board, layout, tile);
    const length = Math.hypot(dx, dz) || 1;
    return {
      position: [
        feet[0] + (dx / length) * GATE_AHEAD * side,
        feet[1],
        feet[2] + (dz / length) * GATE_AHEAD * side,
      ] as Vec3,
      heading: Math.atan2(dx, dz),
    };
  };
  const [x, y, z] = layout.position(effect.to);
  const exit = portal(effect.to, -1, [x, y + TILE_HEIGHT / 2, z]);
  return (
    <group key={effectKey(effect)}>
      <EntryPortal playerId={effect.playerId} place={(feet) => portal(effect.from, 1, feet)} />
      {player.position === effect.to && (
        <group position={exit.position} rotation-y={exit.heading}>
          <MysticPortal crossedAt={GATE_ARRIVES} closesAt={GATE_ARRIVES + 0.6} />
        </group>
      )}
    </group>
  );
}

/** Seconds from the portal at the far end opening to the figure coming out of it. */
const GATE_ARRIVES = 1;

/** Where the figure stood as it opened: it shares its tile, so not always the middle. */
function EntryPortal({
  playerId,
  place,
}: {
  playerId: string;
  place: (feet: Vec3) => { position: Vec3; heading: number };
}) {
  const [{ position, heading }] = useState(() => {
    const feet = figurePositions.get(playerId);
    return place(feet ? [feet.x, feet.y, feet.z] : IDLE);
  });
  return (
    <group position={position} rotation-y={heading}>
      <MysticPortal
        crossedAt={GATE_OPEN_SECONDS + GATE_DIVE_SECONDS * 0.8}
        closesAt={DEFAULT_TIMINGS.gateOpenMs / 1000 + 0.15}
      />
    </group>
  );
}
