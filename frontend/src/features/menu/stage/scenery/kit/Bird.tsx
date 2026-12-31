"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Vector3, type Group } from "three";
import { smoothstep } from "@/features/characters/shared/easing";
import { flightOf, type birdParts } from "./birds";
import { wave } from "./motion";

/** Folded, a wing lies back along the body, tipped down a little and drawn in; a beat swings it open (radians). */
const FOLDED = { back: 1.38, down: 0.5, length: 0.62 };
const BEAT = 0.85;
/** Share of a flight spent opening the wings, and closing them again. */
const UNFOLD = 0.03;

/** A bird on its perch, shifting and looking about, that flies twice round `about` and back while `flown` says so. */
export function Bird({
  perch,
  about,
  turn,
  index,
  size = 1,
  flown,
  parts: { body, wing, material },
}: {
  perch: Vector3;
  about: Vector3;
  /** Which way it looks as it sits. */
  turn: number;
  /** Sets it apart from the others. */
  index: number;
  size?: number;
  /** How far through its flight it is, null while it sits. */
  flown: () => number | null;
  parts: ReturnType<typeof birdParts>;
}) {
  const bird = useRef<Group>(null);
  const wings = useRef<Group>(null);
  const flight = useMemo(() => flightOf(perch, about, index), [perch, about, index]);
  const heading = useMemo(() => new Vector3(), []);

  useFrame(({ clock }) => {
    if (!bird.current || !wings.current) return;
    const t = clock.elapsedTime + index * 7.3;
    const through = flown();
    let open = 0;
    if (through === null) {
      bird.current.position.copy(perch);
      // A look to one side, held, then to the other.
      bird.current.rotation.set(wave(t, 0.08, 0.6), turn + Math.round(wave(t, 1.4, 0.5)) * 0.35, 0);
    } else {
      open = smoothstep(Math.min(1, through / UNFOLD, (1 - through) / UNFOLD));
      flight.getPointAt(through, bird.current.position);
      flight.getTangentAt(through, heading);
      const pitch = Math.asin(Math.max(-1, Math.min(1, heading.y)));
      bird.current.rotation.set(-pitch * 0.7, Math.atan2(heading.x, heading.z), 0, "YXZ");
    }
    const beat = Math.sin(t * 15) * BEAT * open;
    wings.current.children.forEach((wing, at) => {
      const side = at ? -1 : 1;
      const folded = 1 - open;
      wing.rotation.set(0, side * FOLDED.back * folded, side * (beat - FOLDED.down * folded));
      wing.scale.x = 1 - (1 - FOLDED.length) * folded;
    });
  });

  return (
    <group ref={bird} scale={size}>
      <mesh geometry={body} material={material} />
      <group ref={wings} position-y={0.012}>
        <group position-x={0.012}>
          <mesh geometry={wing} material={material} />
        </group>
        <group position-x={-0.012}>
          <mesh geometry={wing} material={material} scale-x={-1} />
        </group>
      </group>
    </group>
  );
}
