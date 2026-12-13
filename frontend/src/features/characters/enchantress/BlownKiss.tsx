"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  NormalBlending,
  Object3D as Dummy,
  RingGeometry,
  Vector3,
  type InstancedMesh,
  type Mesh,
} from "three";
import { useDisposable, useDisposables } from "../shared/disposal";
import { fade, handOf, heartGeometry, heartOf, type FigureAnchors } from "./anchors";
import { KISS } from "./kissTiming";

const HEARTS = 18;
/** Sparks the flying heart leaves behind, each a step further back along its arc. */
const TRAIL = 10;
const TRAIL_STEP = 0.035;
/** The ring that swells off their chest as it lands. */
const SHOCK_SECONDS = 0.55;
/** How high the heart's arc rises over the straight line. */
const ARC = 0.6;
/** Over 1 so the bloom catches them. */
const HDR = 2.4;
const TINTS = ["#ff4d8d", "#e11d48", "#ffd1dc"].map((tint) => new Color(tint).multiplyScalar(HDR));

/** A kiss to play: who blows it at whom; `key` changes for each new one. */
export interface Kiss {
  key: number;
  from: string;
  to: string;
}

/** Her gesture first, then a glowing heart flies off her hand to their chest and bursts into rising hearts. */
export function BlownKiss({ kiss, figures }: { kiss: Kiss | null; figures: FigureAnchors }) {
  const flight = useRef<Mesh>(null);
  const halo = useRef<Mesh>(null);
  const trail = useRef<InstancedMesh>(null);
  const shock = useRef<Mesh>(null);
  const burst = useRef<InstancedMesh>(null);
  const started = useRef<{ key: number; at: number | null } | null>(null);
  const scratch = useMemo(() => ({ from: new Vector3(), to: new Vector3(), dummy: new Dummy() }), []);
  const geometry = useDisposable(useMemo(() => heartGeometry(), []));
  const ring = useDisposable(useMemo(() => new RingGeometry(0.8, 1, 40), []));
  const materials = useMemo(
    () => ({
      core: glowing("#ff4d8d", 1, false),
      glow: glowing("#ff7aa8", 0.35, true),
      shock: glowing("#ff9cc0", 0, true),
      burst: new MeshBasicMaterial({ side: DoubleSide, transparent: true, depthWrite: false, toneMapped: false }),
    }),
    [],
  );
  useDisposables(materials);
  const seeds = useMemo(
    () =>
      Array.from({ length: HEARTS }, (_, index) => ({
        angle: index * 2.399,
        spread: 0.15 + ((index * 37) % 10) / 22,
        rise: 0.8 + ((index * 53) % 10) / 9,
        delay: ((index * 29) % 10) / 22,
      })),
    [],
  );
  // The burst's tints never change: set once.
  useLayoutEffect(() => {
    const instances = burst.current;
    if (!instances) return;
    for (let index = 0; index < HEARTS; index++) instances.setColorAt(index, TINTS[index % TINTS.length] ?? TINTS[0]!);
    if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock, camera }) => {
    const now = clock.elapsedTime;
    if (kiss && started.current?.key !== kiss.key) started.current = { key: kiss.key, at: null };
    const run = started.current;
    if (run && run.at === null) run.at = now;
    const age = run?.at != null ? now - run.at : Infinity;
    const { from, to, dummy } = scratch;
    const flying = (age - KISS.release) / KISS.flight;
    // The heart leaves from her hand as she lets go (it moves with her arm until then).
    if (kiss && flying <= 0) handOf(from, figures, kiss.from);
    if (kiss) heartOf(to, figures, kiss.to, from);

    const airborne = flying > 0 && flying < 1;
    if (flight.current && halo.current) {
      flight.current.visible = airborne;
      halo.current.visible = airborne;
      if (airborne) {
        alongArc(flight.current.position, from, to, flying);
        flight.current.quaternion.copy(camera.quaternion);
        flight.current.scale.setScalar(0.24 + Math.sin(now * 18) * 0.035);
        halo.current.position.copy(flight.current.position);
        halo.current.quaternion.copy(camera.quaternion);
        halo.current.scale.setScalar(0.62 + Math.sin(now * 9) * 0.06);
      }
    }
    const sparks = trail.current;
    if (sparks) {
      sparks.visible = flying > 0 && flying < 1 + TRAIL * TRAIL_STEP;
      if (sparks.visible) {
        for (let index = 0; index < TRAIL; index++) {
          const t = flying - (index + 1) * TRAIL_STEP;
          const shown = t > 0 && t < 1;
          if (shown) alongArc(dummy.position, from, to, t);
          dummy.position.setY(dummy.position.y + (shown ? Math.sin(now * 7 + index) * 0.03 : 0));
          dummy.quaternion.copy(camera.quaternion);
          dummy.scale.setScalar(shown ? 0.1 * (1 - index / TRAIL) : 0);
          dummy.updateMatrix();
          sparks.setMatrixAt(index, dummy.matrix);
        }
        sparks.instanceMatrix.needsUpdate = true;
      }
    }

    // Landed: a ring swells off their chest, then the hearts rise off them, swaying, swelling and fading.
    const landed = age - KISS.release - KISS.flight;
    if (shock.current) {
      const t = landed / SHOCK_SECONDS;
      shock.current.visible = t > 0 && t < 1;
      if (shock.current.visible) {
        shock.current.position.copy(to);
        shock.current.quaternion.copy(camera.quaternion);
        shock.current.scale.setScalar(0.2 + t * 1.1);
        fade(materials.shock, (1 - t) * 0.8);
      }
    }
    const rising = landed / KISS.burst;
    const instances = burst.current;
    if (!instances) return;
    instances.visible = rising > 0 && rising < 1;
    if (!instances.visible) return;
    seeds.forEach((seed, index) => {
      const t = Math.max(0, Math.min(1, (rising - seed.delay * 0.3) / 0.75));
      const sway = Math.sin(now * 3 + index) * 0.12;
      dummy.position.set(
        to.x + Math.cos(seed.angle) * seed.spread * (0.4 + t) + sway,
        to.y - 0.4 + t * seed.rise * 1.6,
        to.z + Math.sin(seed.angle) * seed.spread * (0.4 + t),
      );
      dummy.quaternion.copy(camera.quaternion);
      dummy.scale.setScalar(t > 0 && t < 1 ? 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.6)) + 0.04 * (1 - t) : 0);
      dummy.updateMatrix();
      instances.setMatrixAt(index, dummy.matrix);
    });
    instances.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <mesh ref={halo} geometry={geometry} material={materials.glow} visible={false} />
      <mesh ref={flight} geometry={geometry} material={materials.core} visible={false} />
      <instancedMesh ref={trail} args={[geometry, materials.glow, TRAIL]} visible={false} frustumCulled={false} />
      <mesh ref={shock} geometry={ring} material={materials.shock} visible={false} />
      <instancedMesh ref={burst} args={[geometry, materials.burst, HEARTS]} visible={false} frustumCulled={false} />
    </>
  );
}

/** A point `t` of the way along the heart's arc from `from` to `to`. */
function alongArc(out: Vector3, from: Vector3, to: Vector3, t: number): void {
  out.lerpVectors(from, to, t).setY(out.y + Math.sin(Math.PI * t) * ARC);
}

function glowing(color: string, opacity: number, additive: boolean): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: new Color(color).multiplyScalar(HDR),
    side: DoubleSide,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending,
    toneMapped: false,
  });
}
