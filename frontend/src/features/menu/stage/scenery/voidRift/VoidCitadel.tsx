"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { SpriteMaterial, type Group } from "three";
import { preloadProps, useFittedProp } from "@/features/characters/core/props";
import { useDisposal } from "../kit/dispose";
import { useSoftDisc } from "../kit/matchAssets";
import { HOT_GLOW } from "../kit/materials";
import { wave } from "../kit/motion";
import { useRefList } from "../kit/refs";
import { splitFloating } from "../kit/floatingPieces";

/** The Meshy citadel, the whole stage: its courtyard (this share up) under his feet, its middle at his. */
const CITADEL = { height: 2.2, floor: 0.388 };
/** Rocks hanging over the towers: loose pieces whose lowest point is above this share of the height. */
const ROCKS_ABOVE = 0.6;
const ROCK_MIN_TRIANGLES = 80;
/** How far each rock drifts up and down (shares of the height) and sways round (radians). */
const BOB = 0.012;
const SWAY = 0.25;
const VOID_GLOW = "#7c3aed";

preloadProps(["voidCitadel"]);

/** Zarek's stage in place of the rune pedestal: a citadel in the storm, its loose rocks drifting; origin on the floor. */
export function VoidCitadel() {
  const citadel = useFittedProp("voidCitadel");
  const split = useMemo(
    () => splitFloating(citadel.geometry, { above: ROCKS_ABOVE, minTriangles: ROCK_MIN_TRIANGLES }),
    [citadel.geometry],
  );
  useDisposal(useMemo(() => [split.rest, ...split.pieces.map(({ geometry }) => geometry)], [split]));
  const disc = useSoftDisc();
  const hold = useMemo(() => new SpriteMaterial({ map: disc, color: VOID_GLOW, opacity: 0.3, ...HOT_GLOW }), [disc]);
  useDisposal(hold);
  const [rocks, bind] = useRefList<Group>();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    split.pieces.forEach(({ centre }, index) => {
      const rock = rocks.current[index];
      if (!rock) return;
      rock.position.set(centre.x, centre.y + wave(t, BOB, 0.9 + (index % 4) * 0.15, index * 1.9), centre.z);
      rock.rotation.y = wave(t, SWAY, 0.25 + (index % 3) * 0.06, index * 2.7);
    });
  });

  return (
    <group position-y={-CITADEL.height * CITADEL.floor} scale={CITADEL.height}>
      <mesh geometry={split.rest} material={citadel.material} castShadow receiveShadow />
      {split.pieces.map(({ geometry, centre }, index) => (
        <group key={index} ref={bind(index)} position={centre}>
          <mesh geometry={geometry} material={citadel.material} castShadow />
          <sprite material={hold} position-y={-0.09} scale={0.16} />
        </group>
      ))}
    </group>
  );
}
