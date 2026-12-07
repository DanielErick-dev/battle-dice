/** Tile effects anyone can set off: a realm's gate opening and a hidden trap springing. */
import { effectKey } from "../vfx/effectKey";
import { HiddenTrapBurst } from "../vfx/HiddenTrapBurst";
import { RealmGate } from "../realm/RealmGate";
import type { Vec3 } from "@/features/shared/board/boardLayout";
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
