"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  CylinderGeometry,
  DodecahedronGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seededRandom } from "@/game/domain/core/random";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { easeOutCubic, ramp, smoothstep } from "../shared/easing";
import { Puffs } from "../shared/puffs";
import { DUST_DARK, DUST_LIT, SOIL, SOUL_LIGHT } from "./graveLook";

const SECONDS = 2.6;
const CLODS = 16;
const DUST = 12;
const GRAVITY = 13;
const BONE_COLOR = "#b9ad8c";

interface GraveBurstProps {
  at: Vec3;
  /** 1 for one skeleton's grave. */
  size?: number;
  delay?: number;
  /** Loose bones thrown out with the earth. */
  bones?: number;
}

/** The ground cracking open on green light, throwing out earth, dust and bones. One-shot: mount it with a fresh key. */
export function GraveBurst({ at, size = 1, delay = 0, bones = 0 }: GraveBurstProps) {
  const root = useRef<Group>(null);
  const age = useAge();
  const made = useMemo(() => buildBurst(bones), [bones]);
  useEffect(() => () => made.dispose(), [made]);

  useFrame(({ clock }) => {
    const t = age(clock.elapsedTime) - delay;
    const node = root.current;
    if (!node) return;
    node.visible = t >= 0 && t < SECONDS;
    if (!node.visible) return;
    uniform(made.cracks, "uOpen").value = easeOutCubic(ramp(t, 0, 0.5));
    uniform(made.cracks, "uGlow").value = smoothstep(ramp(t, 0, 0.18)) * (1 - smoothstep(ramp(t, 0.9, SECONDS - 0.9)));
    uniform(made.cracks, "uTime").value = clock.elapsedTime;
    made.throwAll(t, clock.elapsedTime);
  });

  return (
    <group ref={root} position={at} scale={size} visible={false}>
      <mesh geometry={made.ground} material={made.cracks} position-y={0.03} renderOrder={1} />
      <primitive object={made.clods} />
      {made.bones && <primitive object={made.bones} />}
      <primitive object={made.dust.mesh} />
    </group>
  );
}

interface Thrown {
  from: Vector3;
  speed: Vector3;
  spin: Vector3;
  size: number;
  /** When it lands, and its height lying there. */
  lands: number;
  rest: number;
}

function thrown(random: () => number, rest: number, power: number): Thrown {
  const angle = random() * Math.PI * 2;
  const out = 0.9 + random() * 1.9;
  const up = (3 + random() * 3.2) * power;
  const from = new Vector3(Math.cos(angle) * 0.25, 0, Math.sin(angle) * 0.25);
  return {
    from,
    speed: new Vector3(Math.cos(angle) * out, up, Math.sin(angle) * out),
    spin: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(18),
    size: 0.6 + random() * 0.8,
    lands: (2 * up) / GRAVITY,
    rest,
  };
}

const scratch = {
  at: new Vector3(),
  turn: new Quaternion(),
  euler: new Euler(),
  size: new Vector3(),
  matrix: new Matrix4(),
};

function place(mesh: InstancedMesh, pieces: readonly Thrown[], t: number): void {
  // Sinking back into the ground at the end rather than blinking out.
  const gone = smoothstep(ramp(t, SECONDS - 0.7, 0.7));
  pieces.forEach((piece, index) => {
    const flown = Math.min(t, piece.lands);
    scratch.at.copy(piece.from).addScaledVector(piece.speed, flown);
    scratch.at.y = Math.max(piece.rest, piece.speed.y * flown - (GRAVITY * flown * flown) / 2) - gone * 0.25;
    scratch.euler.set(piece.spin.x * flown, piece.spin.y * flown, piece.spin.z * flown);
    scratch.turn.setFromEuler(scratch.euler);
    scratch.size.setScalar(piece.size * Math.min(1, t * 14) * (1 - gone * 0.6));
    mesh.setMatrixAt(index, scratch.matrix.compose(scratch.at, scratch.turn, scratch.size));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

/** One long bone with its two knuckles at each end. */
function boneGeometry(): BufferGeometry {
  const knuckle = (x: number, y: number) => new SphereGeometry(0.045, 7, 5).translate(x, y, 0);
  return mergeGeometries([
    new CylinderGeometry(0.026, 0.026, 0.34, 7),
    ...[-0.17, 0.17].flatMap((y) => [knuckle(-0.03, y), knuckle(0.03, y)]),
  ]);
}

function buildBurst(boneCount: number) {
  const random = seededRandom(boneCount * 97 + 41);
  const earth = new MeshStandardMaterial({ color: SOIL, roughness: 1, flatShading: true });
  const bone = new MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.75 });
  const clods = new InstancedMesh(new DodecahedronGeometry(0.11, 0), earth, CLODS);
  const bones = boneCount > 0 ? new InstancedMesh(boneGeometry(), bone, boneCount) : null;
  for (const mesh of [clods, bones]) if (mesh) Object.assign(mesh, { castShadow: true, frustumCulled: false });
  const clodPieces = Array.from({ length: CLODS }, () => thrown(random, 0.06, 1));
  const bonePieces = Array.from({ length: boneCount }, () => thrown(random, 0.05, 1.25));
  const dust = new Puffs(DUST, DUST_LIT, DUST_DARK);
  const puffs = Array.from({ length: DUST }, (_, index) => ({
    angle: (index / DUST) * Math.PI * 2 + random() * 0.5,
    out: 0.35 + random() * 1,
    up: 0.3 + random() * 1,
    size: 0.8 + random() * 0.9,
  }));
  const ground = new PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2);
  const cracks = crackedGround();
  return {
    clods,
    bones,
    dust,
    ground,
    cracks,
    throwAll(t: number, now: number) {
      place(clods, clodPieces, t);
      if (bones) place(bones, bonePieces, t);
      puffs.forEach(({ angle, out, up, size }, index) => {
        const gone = easeOutCubic(Math.min(1, t / 1.7));
        const reach = 0.2 + out * gone;
        const alpha = Math.min(1, t * 9) * (1 - ramp(t, 0.35, 1.4)) * 0.75;
        dust.set(index, Math.cos(angle) * reach, 0.15 + up * gone, Math.sin(angle) * reach, size * (0.4 + gone), alpha);
      });
      dust.commit(now);
    },
    dispose() {
      for (const mesh of [clods, bones]) {
        mesh?.geometry.dispose();
        mesh?.dispose();
      }
      for (const made of [earth, bone, ground, cracks, dust]) made.dispose();
    },
  };
}

/** Light welling up through cracks that run outwards from the middle. */
function crackedGround(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uOpen: { value: 0 },
      uGlow: { value: 0 },
      uTime: { value: 0 },
      uColor: { value: SOUL_LIGHT },
    },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = (uv - 0.5) * 2.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpen, uGlow, uTime;
      uniform vec3 uColor;
      varying vec2 vAt;
      ${GLSL_NOISE}
      float crack(vec2 p) { return abs(noise(p) - 0.5); }
      void main() {
        float away = length(vAt);
        vec2 bent = vAt + (vec2(noise(vAt * 5.0), noise(vAt * 5.0 + 9.0)) - 0.5) * 0.3;
        float angle = atan(bent.y, bent.x);
        float rays = abs(sin(angle * 3.5 + noise(vec2(away * 4.0, 3.0)) * 3.0));
        float split = min(rays * (0.25 + away), crack(vAt * 4.5) * 2.2 + away * 0.25);
        float line = smoothstep(0.09, 0.0, split) + 0.35 * smoothstep(0.32, 0.0, split);
        float heart = smoothstep(0.42, 0.0, away);
        float open = smoothstep(uOpen, uOpen - 0.35, away) * smoothstep(1.0, 0.6, away);
        float flicker = 0.8 + 0.2 * noise(vec2(uTime * 5.0, away * 3.0));
        float lit = (line * 0.85 + heart * 0.9) * open * uGlow * flicker;
        gl_FragColor = vec4(mix(uColor, vec3(0.85, 1.0, 0.9), heart * 0.55) * lit * 1.3, lit);
      }`,
  });
}
