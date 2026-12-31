"use client";

import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef, type RefObject } from "react";
import { Vector3, type Group, type Mesh, type Object3D, type Sprite } from "three";
import type { IntroFrostBeats } from "..";
import { cycle } from "@/features/shared/collections/items";
import { useAge } from "@/features/shared/three/useAge";
import { useBone } from "../core/bones";
import { placeInWorld } from "../core/worldPlacement";
import { useDisposable } from "../shared/disposal";
import { approachLinear, clamp01, easeOutCubic, smoothstep } from "../shared/easing";
import { pointsGeometry } from "../shared/pointsGeometry";
import { ColdBreath } from "./ColdBreath";
import { ImpactCrystals } from "./ImpactCrystals";
import { arcHeight, chunkLayout, DUST, dustVelocities } from "./frostSlamLayout";
import { useCameraJolt } from "./useCameraJolt";
import { useFrostSlamMaterials } from "./useFrostSlamMaterials";

/** Sizes as shares of his height: the frost spreading over the floor, and how far the shockwave runs. */
const FROST_RADIUS = 0.42;
const WAVE_RADIUS = 0.75;
/** Seconds for the frost to spread, the shockwave to run out and the flash to die. */
const SPREAD_SECONDS = 0.35;
const WAVE_SECONDS = 0.6;
const FLASH_SECONDS = 0.25;
/** The pull bringing the dust and the ice back down (shares of his height per s²), and how long the dust hangs. */
const DUST_GRAVITY = 1.6;
const DUST_SECONDS = 1.3;
const CHUNK_GRAVITY = 2.6;
/** Per second: how fast it all melts away once the intro is over. */
const FADE_RATE = 0.8;

const scratch = { hand: new Vector3(), point: new Vector3() };

/** Mounted fresh with every intro; the frost melts once `active` is false (the Meshy crystals stay, see ImpactCrystals). */
export function FrostSlam({
  figure,
  size,
  beats,
  active,
}: {
  figure: Object3D;
  size: number;
  beats: IntroFrostBeats;
  active: RefObject<boolean>;
}) {
  const root = useRef<Group>(null);
  const impact = useRef<Group>(null);
  const crystals = useRef<Group>(null);
  /** Seconds since the blow, null before it: the crystals grow from it. */
  const sinceBlow = useRef<number | null>(null);
  const frost = useRef<Mesh>(null);
  const wave = useRef<Mesh>(null);
  const flash = useRef<Sprite>(null);
  const fistGlow = useRef<Sprite>(null);
  const chunks = useRef<(Mesh | null)[]>([]);
  const hand = useBone(figure, "LeftHand");
  const jolt = useCameraJolt();
  const materials = useFrostSlamMaterials();
  const pieces = [materials.chunkA, materials.chunkB, materials.chunkC];
  /** Where the fist hit the floor, fixed at the blow. */
  const struck = useRef<Vector3 | null>(null);

  const dust = useMemo(() => ({ geometry: pointsGeometry(DUST), velocities: dustVelocities() }), []);
  useDisposable(dust.geometry);
  const chunkPlan = useMemo(() => chunkLayout(), []);

  const age = useAge();
  const presence = useRef(0);

  useFrame(({ clock }, delta) => {
    const group = root.current;
    if (!group || !hand) return;
    const t = age(clock.elapsedTime);
    presence.current = approachLinear(presence.current, active.current ? 1 : 0, FADE_RATE, delta);
    const fade = presence.current;
    const since = t - beats.impactSeconds;
    const floorY = group.getWorldPosition(scratch.point).y;
    hand.getWorldPosition(scratch.hand);

    // Frost gathers round the fist as it's raised, swirling tighter until the blow.
    const charge =
      since < 0 ? smoothstep(clamp01((t - beats.raiseSeconds) / (beats.impactSeconds - beats.raiseSeconds))) : 0;
    if (fistGlow.current) {
      fistGlow.current.visible = charge > 0.01;
      placeInWorld(fistGlow.current, group, scratch.hand, size * (0.06 + 0.1 * charge));
      materials.glow.setValues({
        opacity: charge * (0.75 + 0.25 * Math.sin(t * 30)),
      });
    }

    // The blow: the floor under the fist, fixed from then on.
    if (since >= 0 && !struck.current) struck.current = new Vector3(scratch.hand.x, floorY, scratch.hand.z);
    if (impact.current) {
      impact.current.visible = struck.current !== null && fade > 0.01;
      if (struck.current) placeInWorld(impact.current, group, struck.current, size);
    }
    sinceBlow.current = struck.current ? since : null;
    if (crystals.current && struck.current) placeInWorld(crystals.current, group, struck.current, size);
    if (struck.current) {
      const spread = easeOutCubic(clamp01(since / SPREAD_SECONDS));
      frost.current?.scale.setScalar(FROST_RADIUS * (0.3 + 0.7 * spread));
      materials.frost.setValues({ opacity: Math.min(1, spread * 1.4) * fade });

      const run = clamp01(since / WAVE_SECONDS);
      wave.current?.scale.setScalar(0.05 + easeOutCubic(run) * WAVE_RADIUS);
      materials.wave.setValues({ opacity: 0.9 * (1 - run) });

      const burst = clamp01(since / FLASH_SECONDS);
      if (flash.current) flash.current.scale.setScalar(0.25 + 0.45 * burst);
      materials.flash.setValues({
        opacity: since < FLASH_SECONDS ? 1 - burst : 0,
      });

      const dustAge = Math.min(since, DUST_SECONDS);
      const positions = dust.geometry.getAttribute("position");
      dust.velocities.forEach((velocity, index) => {
        positions.setXYZ(
          index,
          velocity.x * dustAge,
          arcHeight(velocity.y, dustAge, DUST_GRAVITY),
          velocity.z * dustAge,
        );
      });
      positions.needsUpdate = true;
      materials.dust.setValues({ opacity: 1 - clamp01(since / DUST_SECONDS) });

      // Lumps of ice fly out in arcs, tumbling, and lie where they land until it all melts.
      chunkPlan.forEach(({ velocity, size: chunk, spin }, index) => {
        const piece = chunks.current[index];
        if (!piece) return;
        const landsAt = (2 * velocity.y) / CHUNK_GRAVITY;
        const flight = Math.min(since, landsAt);
        piece.position.set(velocity.x * flight, arcHeight(velocity.y, flight, CHUNK_GRAVITY), velocity.z * flight);
        piece.rotation.set(spin.x * flight, spin.y * flight, spin.z * flight);
        piece.scale.setScalar(chunk);
        piece.visible = true;
      });
      materials.ice.setValues({ opacity: Math.min(1, fade * 1.5) });

      // A hard jolt with the blow, quickly settling.
      jolt(since);
    }
  });

  return (
    <group ref={root}>
      <sprite ref={fistGlow} material={materials.glow} visible={false} />
      <group ref={impact} visible={false}>
        <mesh ref={frost} material={materials.frost} rotation-x={-Math.PI / 2} position-y={0.002} renderOrder={1}>
          <planeGeometry args={[2, 2]} />
        </mesh>
        <mesh ref={wave} material={materials.wave} rotation-x={-Math.PI / 2} position-y={0.004} renderOrder={1}>
          <ringGeometry args={[0.92, 1, 64]} />
        </mesh>
        <sprite ref={flash} material={materials.flash} position-y={0.05} />
        <points geometry={dust.geometry} material={materials.dust} />
        {chunkPlan.map((_, index) => (
          <mesh
            key={`chunk${index}`}
            ref={(mesh) => {
              chunks.current[index] = mesh;
            }}
            geometry={cycle(pieces, index)}
            material={materials.ice}
            visible={false}
          />
        ))}
      </group>
      <group ref={crystals}>
        <Suspense fallback={null}>
          <ImpactCrystals since={sinceBlow} />
        </Suspense>
      </group>
      <ColdBreath figure={figure} size={size} heavyAt={beats.impactSeconds} />
    </group>
  );
}
