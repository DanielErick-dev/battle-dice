"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  IcosahedronGeometry,
  MeshStandardMaterial,
  Object3D,
  SpriteMaterial,
  type InstancedMesh,
  type Sprite,
} from "three";
import { seededRandom } from "@/game/domain/core/random";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useSoftDisc } from "../kit/matchAssets";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { blowAt, clodAt } from "./growing";
import { BITE } from "./layout";

const CLODS = 46;
const PUFFS = 7;
const PUFF_SECONDS = 1.3;

/** Red earth thrown up at each blow of the hoe, and the dust it leaves. */
export function Clods({ struck }: { struck: Struck }) {
  const disc = useSoftDisc();
  const parts = useMemo(
    () => ({
      clod: new IcosahedronGeometry(1, 1),
      earth: new MeshStandardMaterial({ color: "#a34a20", roughness: 1, flatShading: true }),
      dust: Array.from(
        { length: PUFFS },
        () => new SpriteMaterial({ map: disc, color: "#a4552c", transparent: true, depthWrite: false, opacity: 0 }),
      ),
    }),
    [disc],
  );
  useDisposables(useMemo(() => [parts.clod, parts.earth, ...parts.dust], [parts]));
  const thrown = useMemo(() => {
    const random = seededRandom(37);
    return Array.from({ length: CLODS }, () => ({
      turn: random() * Math.PI * 2,
      out: 0.15 + random() ** 2 * 0.75,
      up: 0.7 + random() * 1.3,
      size: 0.007 + random() ** 3 * 0.026,
      spin: (random() - 0.5) * 16,
    }));
  }, []);
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const [puffs, bind] = useRefList<Sprite>();
  useFrame(() => {
    const blow = blowAt(struck());
    const row = mesh.current;
    if (!row) return;
    row.visible = blow !== null;
    puffs.current.forEach((puff) => puff && (puff.visible = blow !== null && blow.ago < PUFF_SECONDS));
    if (!blow) return;
    thrown.forEach(({ turn, out, up, size, spin }, index) => {
      const at = clodAt({ out, up }, blow.ago);
      const way = turn + blow.blow * 2.1;
      dummy.position.set(
        BITE.x + Math.cos(way) * at.out,
        Math.max(size * 0.5, at.up),
        BITE.z + Math.sin(way) * at.out * 0.6,
      );
      const rolled = at.up > 0.001 ? blow.ago * spin : spin;
      dummy.rotation.set(rolled, turn, rolled * 0.7);
      dummy.scale.set(size, size * 0.75, size);
      dummy.updateMatrix();
      row.setMatrixAt(index, dummy.matrix);
    });
    row.instanceMatrix.needsUpdate = true;
    const share = blow.ago / PUFF_SECONDS;
    puffs.current.forEach((puff, index) => {
      if (!puff || share >= 1) return;
      const turn = (index / PUFFS) * Math.PI * 2 + blow.blow;
      const reach = 0.05 + 0.24 * (1 - (1 - share) ** 3);
      puff.position.set(BITE.x + Math.cos(turn) * reach, 0.05 + 0.14 * share, BITE.z + Math.sin(turn) * reach * 0.6);
      puff.scale.setScalar(0.12 + 0.34 * share);
      puff.material.opacity = 0.55 * (1 - share) ** 1.6;
    });
  });
  return (
    <>
      <instancedMesh ref={mesh} args={[parts.clod, parts.earth, CLODS]} frustumCulled={false} />
      {parts.dust.map((dust, index) => (
        <sprite key={index} ref={bind(index)} material={dust} renderOrder={4} />
      ))}
    </>
  );
}
