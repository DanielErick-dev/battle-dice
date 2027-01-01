/** Auric: his flooded tiles, the whirlpools and the Sea Dragon's leap over the board. */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { FloodWater } from "@/features/characters/auric/FloodWater";
import { Whirlpool } from "@/features/characters/auric/Whirlpool";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { useAge } from "@/features/shared/three/useAge";
import { LEVIATHAN_HEAD_TURN, swim, useLeviathans } from "@/features/characters/auric/leviathan";
import type { BoardFx } from "./types";

export function Flooding({ fx: { view, layout, shown } }: { fx: BoardFx }) {
  const key = view.floodedTiles.join(",");
  const positions = useMemo(
    () =>
      key
        .split(",")
        .filter(Boolean)
        .map(Number)
        .filter(shown)
        .map((tile) => layout.position(tile)),
    // `shown` changes every render; the realm tracks it reads are covered by the layout and the tiles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, layout],
  );
  // Mounted with no water too, so its shader compiles with the scene instead of mid-match.
  return <FloodWater positions={positions} />;
}

export function Whirlpools({ fx: { view, layout } }: { fx: BoardFx }) {
  const pool = view.fx.whirlpool;
  return pool?.tiles.map((tile) => <Whirlpool key={`pool${pool.id}:${tile}`} position={layout.position(tile)} />);
}

/** How long and how high the Sea Dragon flies over the board. */
const LEAP_LENGTH = 7;
const LEAP_HEIGHT = 5;
const LEAP_SECONDS = DEFAULT_TIMINGS.leviathanMs / 1000;

export function LeviathanLeap({ fx: { view, layout } }: { fx: BoardFx }) {
  const leap = view.fx.leviathan;
  if (!leap) return null;
  const tiles = leap.tiles.length > 0 ? leap.tiles : view.players.map((player) => player.position);
  const target = tiles[Math.floor(tiles.length / 2)] ?? 0;
  return <Leap key={`leviathan${leap.id}`} at={layout.position(target)} />;
}

/** One arc over `at`: up out of the board on one side, down into it on the other, swimming all the way. */
function Leap({ at }: { at: readonly [number, number, number] }) {
  const [rig] = useLeviathans(1, LEAP_LENGTH);
  const body = useRef<Group>(null);
  const age = useAge();
  useFrame(({ clock }) => {
    const node = body.current;
    if (!node || !rig) return;
    const t = age(clock.elapsedTime) / LEAP_SECONDS;
    node.visible = t < 1;
    if (t >= 1) return;
    swim(rig, clock.elapsedTime, 1);
    const along = (t - 0.5) * LEAP_LENGTH * 2;
    const height = Math.sin(Math.PI * t) * LEAP_HEIGHT - 1;
    node.position.set(at[0] + along, at[1] + height, at[2]);
    // Pitched along its arc: nose up on the way out, down on the way back in.
    node.rotation.set(0, 0, Math.cos(Math.PI * t) * 0.9, "YZX");
  });
  return <group ref={body}>{rig && <primitive object={rig.object} rotation-y={LEVIATHAN_HEAD_TURN} />}</group>;
}
