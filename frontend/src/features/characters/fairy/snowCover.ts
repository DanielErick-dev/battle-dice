import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Matrix4, type BufferGeometry } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { iceShard } from "../shared/ice";

/** Clumps of ice standing in the snow: where (shares of the tile), how tall, how far turned. */
export const CRYSTALS = [
  { x: -0.33, z: 0.27, height: 0.3, turn: 0.3 },
  { x: 0.34, z: 0.2, height: 0.22, turn: 2.1 },
];

/** A clump of shards leaning out of one spot, 1 tall. */
export function iceClump(): BufferGeometry {
  const random = seededRandom(47);
  const shards = [1, 0.62, 0.48, 0.36].map((height, index) => {
    const lean = index === 0 ? 0.12 : 0.35 + random() * 0.3;
    const shard = iceShard(random, 0.17, index === 2);
    return shard
      .applyMatrix4(new Matrix4().makeScale(height * 0.9, height, height * 0.9))
      .applyMatrix4(new Matrix4().makeRotationZ(-lean))
      .applyMatrix4(new Matrix4().makeRotationY(index * 1.9 + random()));
  });
  const clump = mergeGeometries(shards);
  shards.forEach((shard) => shard.dispose());
  return clump;
}
