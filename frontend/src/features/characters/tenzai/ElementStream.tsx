"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { Vector3, type Group, type Mesh, type Object3D } from "three";
import type { Element } from "@/game/domain/types";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { useBone } from "../core/bones";
import { useDisposable } from "../shared/disposal";
import { elementMaterial } from "./elementMaterials";
import { clamp01 } from "./palette";
import { Spray, type SprayKind } from "./Spray";
import { chase, createChain, flight, FLIGHT_SECONDS, gather, STREAMS, thickness, type Chain } from "./stream";
import { tubeGeometry, wrap } from "./tubeGeometry";

type Flowing = Exclude<Element, "earth">;

/** Seconds it takes to well up at his hands, and to die down once it has flown its way. */
const WELL_UP = 0.35;
const DIE_DOWN = 0.45;
/** The kick that opens his fire, at its height. */
const KICK_SECONDS = 0.48;
const SPENT: Readonly<Record<Flowing, SprayKind>> = { water: "drops", fire: "embers", wind: "motes" };

/**
 * A stream of the element off each hand: it chases the hand, its tail curling round him, and at `release` (seconds
 * into the clip) it leaves the hand and lashes out the way he faces.
 */
export function ElementStreams({ figure, element, release }: { figure: Object3D; element: Flowing; release: number }) {
  const [left, right] = [useBone(figure, "LeftHand"), useBone(figure, "RightHand")];
  const foot = useBone(figure, "RightFoot");
  return (
    <>
      {left && <Stream figure={figure} hand={left} side={-1} element={element} release={release} />}
      {right && <Stream figure={figure} hand={right} side={1} element={element} release={release} />}
      {element === "fire" && foot && (
        <Stream figure={figure} hand={foot} side={1} element={element} release={KICK_SECONDS} />
      )}
    </>
  );
}

function Stream({
  figure,
  hand,
  side,
  element,
  release,
}: {
  figure: Object3D;
  hand: Object3D;
  side: 1 | -1;
  element: Flowing;
  release: number;
}) {
  const shape = STREAMS[element];
  const root = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const end = useRef<Group>(null);
  const [landed, setLanded] = useState(false);
  const geometry = useDisposable(useMemo(() => tubeGeometry(shape.nodes), [shape]));
  const material = useDisposable(useMemo(() => elementMaterial(element, shape.radius * 0.7), [element, shape]));
  const [ropes] = useState(() => ({ chain: createChain(shape.nodes), drawn: createChain(shape.nodes) }));
  const [scratch] = useState(() => new Vector3());
  const started = useRef(false);
  /** Where he let it go, and the way he faced. */
  const thrown = useRef<{ from: [number, number, number]; way: [number, number] } | null>(null);
  const age = useAge();
  useFrame(({ clock }, delta) => {
    const node = root.current;
    if (!node || !mesh.current) return;
    const t = age(clock.elapsedTime);
    const flown = t - release;
    const fade = 1 - clamp01((flown - FLIGHT_SECONDS) / DIE_DOWN);
    mesh.current.visible = fade > 0;
    if (fade <= 0) return;

    node.worldToLocal(hand.getWorldPosition(scratch));
    let head: [number, number, number] = [scratch.x, scratch.y, scratch.z];
    if (!started.current) {
      started.current = true;
      gather(ropes.chain, ...head);
    }
    if (flown >= 0) {
      if (!thrown.current) {
        // Straight ahead, each hand's a little to its own side.
        node.worldToLocal(figure.localToWorld(scratch.set(side * 0.12, 0, 1)));
        const length = Math.hypot(scratch.x, scratch.z) || 1;
        thrown.current = { from: head, way: [scratch.x / length, scratch.z / length] };
      }
      head = flight(thrown.current.from, thrown.current.way, flown);
      if (flown > FLIGHT_SECONDS && !landed) {
        end.current?.position.set(...head);
        setLanded(true);
      }
    }
    chase(ropes.chain, head, shape, Math.min(delta, 0.05));
    sway(ropes.chain, ropes.drawn, shape.sway, clock.elapsedTime + side);
    const grown = clamp01(t / WELL_UP);
    wrap(geometry, ropes.drawn, (along) => shape.radius * thickness(along) * grown * (0.4 + 0.6 * fade));
    uniform(material, "uTime").value = clock.elapsedTime + side * 3;
    uniform(material, "uBright").value = grown * fade;
  });
  return (
    <group ref={root}>
      <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />
      <group ref={end}>
        {landed && <Spray kind={SPENT[element]} count={26} reach={1.6} lift={2} seed={side + 2} />}
      </group>
    </group>
  );
}

/** Into `drawn`: the chain with a slow wave running down it, stiller by his hand. */
function sway(chain: Chain, drawn: Chain, size: number, time: number): void {
  const count = chain.length / 3;
  for (let i = 0; i < count; i++) {
    const share = i / (count - 1);
    const reach = size * Math.min(1, share * 2.5);
    drawn[i * 3] = chain[i * 3]! + Math.sin(share * 11 - time * 7) * reach;
    drawn[i * 3 + 1] = chain[i * 3 + 1]! + Math.sin(share * 8 - time * 5.3 + 1.7) * reach;
    drawn[i * 3 + 2] = chain[i * 3 + 2]! + Math.cos(share * 9.5 - time * 6.1) * reach;
  }
}
