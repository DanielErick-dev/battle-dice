"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
  type Group,
} from "three";
import { smoothstep } from "@/features/characters/shared/easing";
import { useDisposal } from "../kit/dispose";
import { wave } from "../kit/motion";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { MOON, PERCHES, TREE } from "./layout";
import { flightAt, flightOf } from "./waking";

const MOON_MIDDLE = new Vector3(MOON.x, MOON.y, MOON.z);
/** Folded, a wing lies back along the body, tipped down a little and drawn in; a beat swings it open (radians). */
const FOLDED = { back: 1.38, down: 0.5, length: 0.62 };
const BEAT = 0.85;
/** Share of a flight spent opening the wings, and closing them again. */
const UNFOLD = 0.03;

/** Crows on the dead tree: they shift and look about, burst away as the dead are called, and come back to their perches. */
export function Crows({ struck }: { struck: Struck }) {
  const parts = useMemo(() => crowParts(), []);
  useDisposal(parts);
  return PERCHES.map((perch, index) => <Crow key={index} {...perch} index={index} struck={struck} parts={parts} />);
}

type CrowParts = ReturnType<typeof crowParts>;

function Crow({
  x,
  y,
  turn,
  index,
  struck,
  parts: { body, wing, material },
}: (typeof PERCHES)[number] & { index: number; struck: Struck; parts: CrowParts }) {
  const bird = useRef<Group>(null);
  const wings = useRef<Group>(null);
  const perch = useMemo(() => new Vector3(TREE.x + x, y + 0.035, TREE.z + 0.02), [x, y]);
  const flight = useMemo(() => flightOf(perch, MOON_MIDDLE, index), [perch, index]);
  const heading = useMemo(() => new Vector3(), []);

  useFrame(({ clock }) => {
    if (!bird.current || !wings.current) return;
    const t = clock.elapsedTime + index * 7.3;
    const through = flightAt(struck(), index);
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
    <group ref={bird}>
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

/** A crow facing +Z, about 16 cm from beak to tail against his 1.7. */
function crowParts() {
  const wing = new BufferGeometry();
  // From the shoulder out along the leading edge, then back in over the feathers' fingers.
  const outline = [
    [0, 0.035],
    [0.07, 0.05],
    [0.17, 0.02],
    [0.2, -0.02],
    [0.165, -0.022],
    [0.17, -0.05],
    [0.13, -0.045],
    [0.125, -0.07],
    [0.08, -0.06],
    [0, -0.045],
  ] as const;
  const points = outline.slice(1, -1).flatMap(([x, z], at) => {
    const [nextX, nextZ] = outline[at + 2]!;
    return [0, 0, 0, x, 0, z, nextX, 0, nextZ];
  });
  wing.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 0, 0, 0.035, 0.07, 0, 0.05, ...points], 3));
  wing.computeVertexNormals();
  return {
    wing,
    body: joined([
      new SphereGeometry(0.03, 12, 8).scale(0.85, 0.85, 2),
      new SphereGeometry(0.021, 10, 8).translate(0, 0.028, 0.058),
      new ConeGeometry(0.008, 0.034, 6).rotateX(Math.PI / 2).translate(0, 0.026, 0.09),
      new ConeGeometry(0.026, 0.07, 4)
        .scale(1, 1, 0.3)
        .rotateX(Math.PI / 2 + 0.25)
        .translate(0, -0.004, -0.075),
    ]),
    material: new MeshStandardMaterial({ color: "#0c0d11", roughness: 0.55, side: DoubleSide }),
  };
}
