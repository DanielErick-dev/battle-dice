"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Points,
  Quaternion,
  Vector3,
} from "three";
import { useDisposables } from "../shared/disposal";
import { petalGeometry } from "../shared/petal";
import { chestOf, handOf, type FigureAnchors } from "./anchors";
import { CORD, cordLine, cordTopology, LOOP_SHARE, skinCord } from "./cord";
import { auraMaterial, cordMaterial, cordUniforms, sparkMaterial } from "./cordMaterial";

/** The cord's own thickness, and the loops' reach round a chest (arms and all), in world units. */
const THICK = 0.032;
const LOOP = 0.36;
const SPARKS = 26;
const PETALS = 7;
/** Seconds a petal takes to fall off the cord. */
const PETAL_LIFE = 2.6;
const PETAL_RED = new Color("#be123c");

interface CharmThreadProps {
  figures: FigureAnchors;
  /** Her id, and the charmed one's. */
  from: string;
  to: string;
  /** Their tiles, while a figure isn't up. */
  fallbackFrom: readonly number[];
  fallbackTo: readonly number[];
  /** Taut and bright: she's pulling them (her Ball). */
  pulled: boolean;
}

/** A wound silk cord from her hand, tied round a charmed one's chest, following both live; taut when she pulls. */
export function CharmThread({ figures, from, to, fallbackFrom, fallbackTo, pulled }: CharmThreadProps) {
  const cord = useMemo(() => buildCord(), []);
  useDisposables(cord.disposables);
  const ends = useMemo(() => ({ start: new Vector3(), chest: new Vector3() }), []);
  const tension = useRef(0);

  useFrame(({ clock }, delta) => {
    handOf(ends.start, figures, from, fallbackFrom);
    chestOf(ends.chest, figures, to, fallbackTo);
    tension.current += ((pulled ? 1 : 0) - tension.current) * Math.min(1, delta * 4);
    drawCord(cord, ends.start, ends.chest, tension.current, clock.elapsedTime);
  });

  return (
    <group>
      <primitive object={cord.silk} />
      <primitive object={cord.aura} />
      <primitive object={cord.sparks} />
      <primitive object={cord.petals} />
    </group>
  );
}

type Cord = ReturnType<typeof buildCord>;

/** Every piece with its buffers made once; `drawCord` rewrites them in place. */
function buildCord() {
  const corners = CORD.rings * (CORD.sides + 1);
  const { index, round } = cordTopology(CORD.rings);
  const geometry = new BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute("position", live(new Float32Array(corners * 3), 3));
  geometry.setAttribute("normal", live(new Float32Array(corners * 3), 3));
  geometry.setAttribute("aLength", live(new Float32Array(corners), 1));
  geometry.setAttribute("aRound", new BufferAttribute(round, 1));

  const uniforms = cordUniforms();
  const silk = new Mesh(geometry, cordMaterial(uniforms));
  silk.castShadow = true;
  const aura = new Mesh(geometry, auraMaterial(uniforms));

  const sparkGeometry = new BufferGeometry();
  sparkGeometry.setAttribute("position", live(new Float32Array(SPARKS * 3), 3));
  sparkGeometry.setAttribute("aGlow", live(new Float32Array(SPARKS), 1));
  const sparks = new Points(sparkGeometry, sparkMaterial());

  const petals = new InstancedMesh(
    petalGeometry(0.13),
    new MeshStandardMaterial({
      color: PETAL_RED,
      emissive: PETAL_RED,
      emissiveIntensity: 0.3,
      roughness: 0.55,
      side: DoubleSide,
    }),
    PETALS,
  );
  petals.instanceMatrix.setUsage(DynamicDrawUsage);

  // Their buffers move every frame, their bounds never: culled by those they'd vanish.
  for (const piece of [silk, aura, sparks, petals]) piece.frustumCulled = false;
  return {
    line: Array.from({ length: CORD.rings }, () => new Vector3()),
    uniforms,
    silk,
    aura,
    sparks,
    petals,
    disposables: [
      geometry,
      silk.material,
      aura.material,
      sparkGeometry,
      sparks.material,
      petals.geometry,
      petals.material,
      petals,
    ],
  };
}

function live(array: Float32Array, size: number): BufferAttribute {
  return new BufferAttribute(array, size).setUsage(DynamicDrawUsage);
}

/** Thicker at the knot, thinned to nothing at the loose end. */
function thickness(share: number): number {
  const knot = Math.exp(-(((share - (1 - LOOP_SHARE)) / 0.012) ** 2));
  return THICK * (1 + knot * 0.9) * Math.min(1, (1 - share) * 18 + 0.05);
}

function drawCord(cord: Cord, start: Vector3, chest: Vector3, tension: number, time: number): void {
  cord.uniforms.uTime.value = time;
  cord.uniforms.uTension.value = tension;
  cordLine(cord.line, { start, chest, loop: LOOP, tension, time });
  const position = cord.silk.geometry.getAttribute("position") as BufferAttribute;
  const normal = cord.silk.geometry.getAttribute("normal") as BufferAttribute;
  const length = cord.silk.geometry.getAttribute("aLength") as BufferAttribute;
  skinCord(
    cord.line,
    thickness,
    position.array as Float32Array,
    normal.array as Float32Array,
    length.array as Float32Array,
  );
  position.needsUpdate = true;
  normal.needsUpdate = true;
  length.needsUpdate = true;
  drawSparks(cord, tension, time);
  dropPetals(cord, tension, time);
}

const spot = new Vector3();

/** The cord's point at a share of its length (0 at her hand). */
function along(line: readonly Vector3[], share: number): Vector3 {
  const at = share * (line.length - 1);
  const index = Math.min(line.length - 2, Math.floor(at));
  return spot.lerpVectors(line[index]!, line[index + 1]!, at - index);
}

/** Sparks climbing the cord in a spiral towards the charmed one, flickering; more and quicker when she pulls. */
function drawSparks({ line, sparks }: Cord, tension: number, time: number): void {
  const position = sparks.geometry.getAttribute("position") as BufferAttribute;
  const glow = sparks.geometry.getAttribute("aGlow") as BufferAttribute;
  for (let index = 0; index < SPARKS; index++) {
    const seed = (index * 0.618) % 1;
    const share = (seed + time * (0.05 + 0.04 * ((index * 0.37) % 1))) % 1;
    const { x, y, z } = along(line, share);
    const turn = time * (1.5 + seed * 2) + index * 2.4;
    const reach = 0.07 + 0.1 * ((index * 0.271) % 1) + 0.05 * tension;
    position.setXYZ(index, x + Math.cos(turn) * reach, y + Math.sin(turn * 1.3) * reach, z + Math.sin(turn) * reach);
    const flicker = 0.5 + 0.5 * Math.sin(time * (3 + seed * 5) + index);
    glow.setX(index, Math.sin(Math.PI * share) * flicker * (0.4 + 0.6 * tension));
  }
  position.needsUpdate = true;
  glow.needsUpdate = true;
}

const petalPose = new Matrix4();
const petalTurn = new Quaternion();
const petalAngles = new Euler();
const petalSize = new Vector3();

/** Now and then a rose petal comes off the cord and flutters down; one after another when she pulls. */
function dropPetals({ line, petals }: Cord, tension: number, time: number): void {
  for (let index = 0; index < PETALS; index++) {
    const cycle = time / PETAL_LIFE + index / PETALS;
    const age = cycle % 1;
    const round = Math.floor(cycle) * 7 + index;
    // Slack, only a couple of them fall at a time.
    const size = index < 2 ? 1 : tension;
    const { x, y, z } = along(line, 0.12 + 0.5 * ((round * 0.618) % 1));
    const swing = Math.sin(age * 9 + round) * 0.16 * age;
    petalSize.setScalar(Math.max(1e-4, size * Math.min(1, age * 6) * Math.min(1, (1 - age) * 4)));
    petalAngles.set(age * 5 + round, age * 3.4, Math.sin(age * 8 + round));
    petalPose.compose(
      spot.set(x + swing, y - age * age * 1.1, z + Math.cos(age * 7 + round) * 0.12 * age),
      petalTurn.setFromEuler(petalAngles),
      petalSize,
    );
    petals.setMatrixAt(index, petalPose);
  }
  petals.instanceMatrix.needsUpdate = true;
}
