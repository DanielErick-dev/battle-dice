/** Seraphiel: the Fall, heaven's chains and Hell's Drag. */
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { DivineChains } from "@/features/characters/seraphiel/DivineChains";
import { EFFECT_SCALE } from "@/features/characters/core/figure";
import { HellHand } from "@/features/characters/seraphiel/HellHand";
import { FallBurst } from "@/features/characters/seraphiel/FallBurst";
import type { BoardFx, TokenFx } from "./types";

/** Feathers burn off him and fire rolls out. */
export function Fall({ token }: { token: TokenFx }) {
  return token.fell !== null && <FallBurst key={`fall${token.fell}`} />;
}

/** The Fallen Angel held at a heaven portal, bound standing. */
export function HeavenChains({ token }: { token: TokenFx }) {
  return <DivineChains active={token.player.chained > 0} />;
}

/** The hand comes up through the top of the tile. */
export function HellsDrag({ fx: { view, layout } }: { fx: BoardFx }) {
  const drag = view.fx.drag;
  if (!drag) return null;
  const [x, y, z] = layout.position(drag.from);
  const ground: Vec3 = [x, y + TILE_HEIGHT / 2, z];
  return (
    <group key={`drag${drag.id}`} position={ground} scale={EFFECT_SCALE}>
      <HellHand groundY={ground[1]} />
    </group>
  );
}

/** The Fallen Angel's gates into hell: a burning ring sunk into each tile. */
export function HellGates({ fx: { view, layout } }: { fx: BoardFx }) {
  return view.hellGates.map(({ tile }) => {
    const [x, y, z] = layout.position(tile);
    return (
      <group key={`gate${tile}`} position={[x, y + TILE_HEIGHT / 2 + 0.03, z]} rotation-x={-Math.PI / 2}>
        <mesh>
          <circleGeometry args={[TILE_SIZE * 0.36, 32]} />
          <meshBasicMaterial color="#1a0303" transparent opacity={0.9} depthWrite={false} />
        </mesh>
        <mesh>
          <ringGeometry args={[TILE_SIZE * 0.34, TILE_SIZE * 0.42, 40]} />
          <meshBasicMaterial color="#ff3b1f" toneMapped={false} transparent opacity={0.95} depthWrite={false} />
        </mesh>
      </group>
    );
  });
}
