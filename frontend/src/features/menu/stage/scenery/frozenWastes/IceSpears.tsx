"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { ConeGeometry, CylinderGeometry, type Group } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { iceMaterial } from "../kit/ice";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { risenAt } from "./breaking";
import { spears } from "./layout";

/** The model's own thickness, small against its height so the ice shades from its foot up. */
const GIRTH = 0.12;

/** Spears of ice breaking out of the floe behind him, one after another as the break reaches them. */
export function IceSpears({ count, struck }: { count: number; struck: Struck }) {
  const ice = useMemo(
    () => ({
      // A unit tall: six-sided, a little wider at the waist, its point off to one side as crystals grow.
      spear: joined([
        new CylinderGeometry(GIRTH, GIRTH * 0.8, 0.72, 6, 1, true).translate(0, 0.36, 0),
        new ConeGeometry(GIRTH, 0.28, 6, 1, true).translate(0, 0.86, 0),
      ]).toNonIndexed(),
      clear: iceMaterial("0.0, 0.03, 0.12", "0.1, 0.42, 0.86", 0.1, 1),
    }),
    [],
  );
  useDisposables(ice);
  const row = useMemo(() => {
    ice.spear.computeVertexNormals();
    return spears(count);
  }, [ice, count]);
  const [pieces, bind] = useRefList<Group>();
  useFrame(({ clock }) => {
    const since = struck();
    uniform(ice.clear, "uTime").value = clock.elapsedTime;
    uniform(ice.clear, "uFlash").value = since === null ? 0 : Math.exp(-since * 2.2);
    row.forEach(({ tall, thick, away }, index) => {
      const risen = risenAt(since, away);
      const piece = pieces.current[index];
      if (!piece) return;
      piece.visible = risen > 0.01;
      const girth = (thick / GIRTH) * (0.5 + 0.5 * risen);
      piece.scale.set(girth, Math.max(0.001, tall * risen), girth);
    });
  });
  return row.map(({ x, z, lean, facing }, index) => (
    <group key={index} position={[x, -0.03, z]} rotation={[0, -facing, -lean, "YXZ"]}>
      <group ref={bind(index)} visible={false}>
        <mesh geometry={ice.spear} material={ice.clear} castShadow />
      </group>
    </group>
  ));
}
