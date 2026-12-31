"use client";

import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  Color,
  Object3D as Dummy,
  Vector3,
  type Camera,
  type InstancedMesh,
  type Mesh,
  type Object3D,
  type PointLight,
  type Sprite,
} from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useBone } from "../core/bones";
import { ADDITIVE, AdditivePointsMaterial } from "../shared/additive";
import { useDisposables } from "../shared/disposal";
import { jitter } from "../shared/hash";
import { pointsGeometry } from "../shared/pointsGeometry";
import { useSoftDisc } from "../shared/softDisc";
import { cuppedPetal, petalVelvet } from "./kissPetals";
import { approach, beatingSize, SCREEN_KISS, SCREEN_KISS_LANDS } from "./kissToScreen";
import { rubyHeartMaterial } from "./rubyHeart";
import { lipsOf, solidHeart } from "./solidHeart";

/** The heart's size leaving her lips and up against the screen (world units). */
const SIZE = { lips: 0.1, screen: 0.25 };
/** How far in front of the camera it comes undone. */
const SCREEN_GAP = 1.15;
/** How far it strays from the straight line, sideways and up. */
const SWAY = 0.16;
const LIGHT_OUT = 0.22;
/** The heart itself is gone this long after it lands; its petals drift on until the end of the burst. */
const UNDONE_SECONDS = 0.55;
/** A few petals follow it on the way; the rest burst out of it. */
const PETALS = 42;
const FOLLOWING = 9;
/** Gold dust left hanging along its path. */
const DUST = 60;
const DUST_SECONDS = 0.95;
const GOLD = new Color("#ffc66b").multiplyScalar(1.5);
const HALO = new Color("#ff2450");

/** A ruby heart leaves her lips trailing petals and gold dust, beats its way to you and comes undone in rose petals. */
export function ScreenKiss({ figure, kissedAt }: { figure: Object3D; kissedAt: RefObject<number | null> }) {
  const scene = useThree((state) => state.scene);
  // In the scene, not on her: once blown it's free of her head and of the turntable.
  return createPortal(<Flight figure={figure} kissedAt={kissedAt} />, scene);
}

/** Where the heart goes this frame: from her lips to in front of the camera, and the camera's own directions. */
class Path {
  readonly lips = new Vector3();
  readonly side = new Vector3();
  readonly up = new Vector3();
  readonly ahead = new Vector3();
  private readonly end = new Vector3();

  aim(camera: Camera): void {
    camera.getWorldDirection(this.ahead);
    this.end.copy(camera.position).addScaledVector(this.ahead, SCREEN_GAP);
    this.side.set(1, 0, 0).applyQuaternion(camera.quaternion);
    this.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  }

  at(out: Vector3, age: number): Vector3 {
    const way = approach(age);
    const stray = Math.sin(Math.PI * way) * SWAY;
    return out
      .lerpVectors(this.lips, this.end, way)
      .addScaledVector(this.side, Math.sin((age - SCREEN_KISS.swell) * 2.2) * stray)
      .addScaledVector(this.up, stray * 0.7);
  }
}

const sizeAt = (age: number) => SIZE.lips + (SIZE.screen - SIZE.lips) * approach(age);

function Flight({ figure, kissedAt }: { figure: Object3D; kissedAt: RefObject<number | null> }) {
  const head = useBone(figure, "Head");
  const heart = useRef<Mesh>(null);
  const halo = useRef<Sprite>(null);
  const light = useRef<PointLight>(null);
  const petals = useRef<InstancedMesh>(null);
  const disc = useSoftDisc();
  const parts = useMemo(
    () => ({
      heart: solidHeart(),
      ruby: rubyHeartMaterial(),
      petal: cuppedPetal(),
      velvet: petalVelvet(),
      dust: pointsGeometry(DUST, true),
    }),
    [],
  );
  useDisposables(parts);
  const { dust } = parts;
  const dustCloud = useRef<Object3D>(null);
  const scratch = useMemo(() => ({ path: new Path(), at: new Vector3(), dummy: new Dummy() }), []);

  useFrame(({ camera }) => {
    const age = kissedAt.current === null ? -1 : performance.now() / 1000 - kissedAt.current;
    const { path, at, dummy } = scratch;
    const landed = age - SCREEN_KISS_LANDS;
    const shown = age >= 0 && landed < SCREEN_KISS.burst;
    const undone = Math.min(1, Math.max(0, landed / UNDONE_SECONDS));
    if (heart.current) heart.current.visible = shown && undone < 1;
    if (halo.current) halo.current.visible = shown && undone < 1;
    if (petals.current) petals.current.visible = shown;
    if (dustCloud.current) dustCloud.current.visible = shown;
    // Always in the scene, dark: a light coming and going would recompile every material.
    if (light.current && !shown) light.current.intensity = 0;
    if (!shown || !heart.current || !halo.current || !light.current || !petals.current) return;

    // It hangs on her lips as she moves, and is on its own once it sets off.
    if (head && age <= SCREEN_KISS.swell) lipsOf(path.lips, head, figure);
    path.aim(camera);
    path.at(at, age);
    const beat = beatingSize(age);
    const size = sizeAt(age) * (undone > 0 ? 1 + undone * 0.12 : beat);
    const throb = Math.max(0, (beat - 1) / 0.14);

    const node = heart.current;
    node.position.copy(at);
    node.quaternion.copy(camera.quaternion);
    // Rocking as it floats, never edge on: from the side a heart is only a bean.
    node.rotateY(Math.sin((age - SCREEN_KISS_LANDS) * 2.6) * 0.6);
    node.rotateZ(Math.sin(age * 1.3) * 0.09);
    node.scale.setScalar(size);
    uniform(parts.ruby, "uBeat").value = throb;
    uniform(parts.ruby, "uTime").value = age;
    uniform(parts.ruby, "uBurst").value = undone;

    halo.current.position.copy(at).addScaledVector(path.ahead, size * 0.4);
    halo.current.scale.setScalar(size * (2.1 + 0.35 * throb + undone * 1.6));
    halo.current.material.opacity = (0.3 + 0.22 * throb) * Math.min(1, age / SCREEN_KISS.swell) * (1 - undone) ** 2;

    // Out towards the camera: at her lips it would be inside her face.
    light.current.position.copy(at).addScaledVector(path.ahead, -LIGHT_OUT);
    light.current.intensity = landed > 0 ? 2 * Math.max(0, 1 - undone) : 0.7 + 0.9 * throb;

    placePetals(petals.current, dummy, path, age, landed);
    const position = dust.getAttribute("position");
    const color = dust.getAttribute("color");
    for (let index = 0; index < DUST; index++) {
      // Each speck is dropped where the heart was, sinks a little and winks out, then is dropped again.
      const life = (age / DUST_SECONDS + index / DUST) % 1;
      const born = age - life * DUST_SECONDS;
      const alive = born > SCREEN_KISS.swell * 0.5 && born < SCREEN_KISS_LANDS;
      path.at(at, Math.max(0, born));
      const spread = sizeAt(born) * 0.45;
      at.addScaledVector(path.side, (jitter(index, 1) - 0.5) * 2 * spread * (0.6 + life))
        .addScaledVector(path.up, (jitter(index, 40) - 0.5) * 2 * spread * (0.6 + life) - life * life * 0.05)
        .addScaledVector(path.ahead, jitter(index, 90) * spread);
      position.setXYZ(index, at.x, at.y, at.z);
      const shine = alive ? (1 - life) ** 1.5 * (0.55 + 0.45 * Math.sin(age * 14 + index * 2.4)) : 0;
      color.setXYZ(index, GOLD.r * shine, GOLD.g * shine, GOLD.b * shine);
    }
    position.needsUpdate = true;
    color.needsUpdate = true;
  });

  return (
    <>
      <sprite ref={halo} visible={false}>
        <spriteMaterial map={disc} color={HALO} opacity={0} {...ADDITIVE} />
      </sprite>
      <mesh ref={heart} geometry={parts.heart} material={parts.ruby} visible={false} frustumCulled={false} />
      <pointLight ref={light} color="#ff3b5c" intensity={0} distance={3} decay={1.6} />
      <instancedMesh ref={petals} args={[parts.petal, parts.velvet, PETALS]} visible={false} frustumCulled={false} />
      <points
        ref={(node) => {
          dustCloud.current = node;
        }}
        geometry={dust}
        visible={false}
        frustumCulled={false}
      >
        <AdditivePointsMaterial map={disc} size={0.016} vertexColors sizeAttenuation />
      </points>
    </>
  );
}

/** A few drift after the heart; as it lands they all burst from it, turn over and fall past the screen. */
function placePetals(petals: InstancedMesh, dummy: Dummy, path: Path, age: number, landed: number): void {
  const size = sizeAt(age);
  const drift = Math.max(0, landed);
  // Thrown fast, then held up by the air.
  const thrown = 1 - Math.exp(-drift * 3.2);
  for (let index = 0; index < PETALS; index++) {
    const angle = index * 2.399;
    const follows = index < FOLLOWING;
    const behind = age - (index + 1) * 0.07;
    const [a, b, c] = [jitter(index, 7), jitter(index, 31), jitter(index, 77)];
    path.at(dummy.position, follows && landed < 0 ? Math.max(0, behind) : age);
    const round = angle + age * 1.4;
    const near = follows ? size * (0.55 + 0.2 * a) * Math.exp(-drift * 2) : 0;
    const out = thrown * (0.14 + 0.5 * a);
    dummy.position
      .addScaledVector(
        path.side,
        Math.cos(round) * near + Math.cos(angle) * out + Math.sin(age * 2.2 + index) * 0.03 * thrown,
      )
      .addScaledVector(
        path.up,
        Math.sin(round) * near * 0.8 + Math.sin(angle) * out * 0.8 + 0.1 * thrown - 0.22 * drift ** 1.6,
      )
      .addScaledVector(path.ahead, (b - 0.35) * out * 0.9);
    const spin = 1.2 + 1.8 * c;
    dummy.rotation.set(age * spin + index, angle + age * 0.8 * spin, Math.sin(age * 1.9 + index) * 0.8);
    const grown = follows ? Math.min(1, Math.max(0, behind * 4)) : Math.min(1, drift * 7);
    const left = Math.min(1, Math.max(0, (SCREEN_KISS.burst - drift) / 0.6));
    dummy.scale.setScalar(size * (0.15 + 0.1 * b) * grown * left);
    dummy.updateMatrix();
    petals.setMatrixAt(index, dummy.matrix);
  }
  petals.instanceMatrix.needsUpdate = true;
}
