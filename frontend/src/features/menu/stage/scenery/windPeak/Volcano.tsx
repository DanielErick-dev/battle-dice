"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, type BufferGeometry, type Group, type Mesh } from "three";
import { elementMaterial } from "@/features/characters/tenzai/elementMaterials";
import { chase, createChain, gather, thickness } from "@/features/characters/tenzai/stream";
import { tubeGeometry, wrap } from "@/features/characters/tenzai/tubeGeometry";
import { noise } from "@/features/characters/shared/hash";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { birdParts } from "../kit/birds";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GlowPoints, usePointBuffers } from "../kit/GlowPoints";
import { FlameCard, useSoftDisc } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { turned } from "../kit/turned";
import { useWorn } from "../kit/worn";
import { GROUND, VOLCANO } from "./layout";
import { firebirdAt, surgeOf } from "./peak";

const BASALT = {
  slag: {
    color: "#3a3431",
    roughness: 0.95,
    wear: { grime: "#14100e", covered: 0.45, patch: 0.14, grain: 0.03, depth: 1, mirrors: 0.25 },
  },
} as const;

/** The mouth's flames: across, back, how wide, seed. */
const FLAMES = [
  [0, 0, 0.2, 1],
  [-0.07, 0.03, 0.13, 5],
  [0.075, 0.02, 0.14, 9],
] as const;
const EMBERS = 46;
const EMBER_TOP = 1.3;
const EMBER = new Color("#ff8a3d").multiplyScalar(2.4);

/** A small volcano that never sleeps: lava creeping down it, fire in its mouth, and the bird born of it. */
export function Volcano({ struck }: { struck: Struck }) {
  const { slag } = useWorn(BASALT);
  const parts = useMemo(() => ({ cone: cone(0), veins: cone(0.004), lava: lavaMaterial() }), []);
  useDisposables(parts);
  const mouth = useRef<Group>(null);
  useFrame(({ clock }) => {
    const surge = surgeOf("fire", struck());
    uniform(parts.lava, "uTime").value = clock.elapsedTime;
    uniform(parts.lava, "uSurge").value = surge;
    mouth.current?.scale.setScalar(1 + 1.3 * surge);
  });
  return (
    <>
      <group position={[VOLCANO.x, GROUND - 0.02, VOLCANO.z]}>
        <mesh geometry={parts.cone} material={slag} castShadow receiveShadow />
        <mesh geometry={parts.veins} material={parts.lava} renderOrder={1} />
        <group ref={mouth} position-y={VOLCANO.height * 0.86}>
          {FLAMES.map(([x, z, width, seed]) => (
            <FlameCard key={seed} position={[x, 0, z]} width={width} seed={seed} />
          ))}
        </group>
        <Embers struck={struck} />
      </group>
      <Firebird struck={struck} />
    </>
  );
}

/** The cone, gullied, its mouth sunk in; `proud` lifts the lava's own copy off the rock. */
function cone(proud: number): BufferGeometry {
  const { height, base } = VOLCANO;
  const shape = turned(
    [
      ...Array.from({ length: 22 }, (_, step) => {
        const up = step / 21;
        return [base * (1 - up) ** 1.55 + 0.13, up * height] as const;
      }),
      [0.09, height * 0.97],
      [0.05, height * 0.86],
      [0.001, height * 0.84],
    ],
    128,
  );
  const at = shape.getAttribute("position");
  for (let index = 0; index < at.count; index++) {
    const [x, y, z] = [at.getX(index), at.getY(index), at.getZ(index)];
    const turn = Math.atan2(z, x);
    const gully =
      Math.abs(Math.sin(turn * 2.5 + y * 2.6 + 0.4)) * 0.2 +
      Math.abs(Math.sin(turn * 6 - y * 5)) * 0.1 +
      Math.abs(Math.sin(turn * 13 + y * 11)) * 0.05 +
      Math.sin(y * 26 + turn * 2) * 0.025;
    const out = 1 - gully * (1 - y / height) + proud * 6;
    at.setXYZ(
      index,
      x * out,
      y + (0.035 * Math.sin(turn * 3 + 1) + 0.02 * Math.sin(turn * 7)) * (y / height) + proud,
      z * out,
    );
  }
  shape.computeVertexNormals();
  return shape;
}

function lavaMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uSurge: { value: 0 }, uHeight: { value: VOLCANO.height } },
    vertexShader: /* glsl */ `
      varying vec3 vAt;
      void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uSurge, uHeight;
      varying vec3 vAt;
      ${GLSL_NOISE}
      void main() {
        float up = vAt.y / uHeight;
        vec2 way = normalize(vAt.xz + 0.0001);
        // Rivers that wander as they come down, thinning towards the foot.
        vec2 wander = vec2(noise(vec2(vAt.y * 8.0, way.x * 2.0)), noise(vec2(way.y * 2.0, vAt.y * 8.0 + 5.0))) - 0.5;
        float river = noise(way * 2.8 + wander * 1.1 + vec2(vAt.y * 1.6, -vAt.y * 1.2));
        float vein = smoothstep(0.1 + 0.05 * uSurge, 0.0, abs(river - 0.5)) * smoothstep(-0.05, 0.75, up + 0.35 * uSurge);
        float run = 0.55 + 0.45 * noise(vec2(river * 9.0, vAt.y * 16.0 + uTime * 0.9));
        float mouth = smoothstep(0.9, 1.0, up);
        float heat = clamp(vein * run + mouth * (0.7 + 0.3 * sin(uTime * 2.0)), 0.0, 1.0) * (1.0 + uSurge * 0.8);
        vec3 color = mix(vec3(0.75, 0.06, 0.0), vec3(1.0, 0.5, 0.08), smoothstep(0.3, 1.0, heat));
        gl_FragColor = vec4(color * 1.25, heat);
      }`,
  });
}

/** Sparks climbing off the mouth on the heat. */
function Embers({ struck }: { struck: Struck }) {
  const disc = useSoftDisc();
  const geometry = usePointBuffers(EMBERS, false);
  const sparks = useRef<Float32Array | null>(null);
  useFrame(({ clock }) => {
    const at = geometry.getAttribute("position");
    sparks.current ??= at.array as Float32Array;
    const surge = surgeOf("fire", struck());
    for (let index = 0; index < EMBERS; index++) {
      const up = (noise(index) + clock.elapsedTime * (0.16 + noise(index + 60) * 0.18)) % 1;
      const sway = Math.sin(clock.elapsedTime * 1.6 + index * 2.1) * 0.12 * up;
      const turn = noise(index + 30) * Math.PI * 2;
      const out = 0.06 + up * (0.18 + 0.4 * surge);
      at.setXYZ(
        index,
        Math.cos(turn) * out + sway,
        VOLCANO.height * 0.9 + up * EMBER_TOP * (1 + surge * 0.4),
        Math.sin(turn) * out,
      );
    }
    at.needsUpdate = true;
  });
  return <GlowPoints geometry={geometry} map={disc} size={0.032} colour={EMBER} />;
}

/** Feathers of flame: gold along the bones, red at the fingers, where they lick away to nothing. */
function plumage(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    toneMapped: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vAt;
      void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vAt;
      ${GLSL_NOISE}
      void main() {
        // How far out along the wing, and back from its leading edge.
        float out_ = smoothstep(0.02, 0.2, abs(vAt.x));
        float back = smoothstep(0.035, -0.07, vAt.z);
        float lick = noise(vec2(vAt.x * 60.0, vAt.z * 26.0 + uTime * 5.0));
        float feather = 0.75 + 0.25 * sin(vAt.x * 260.0 + vAt.z * 60.0);
        float heat = clamp(1.1 - out_ * 0.55 - back * 0.65 * step(0.001, out_) + (lick - 0.5) * 0.7, 0.0, 1.0) * feather;
        if (out_ > 0.0 && heat < 0.14 + 0.2 * back) discard;
        vec3 color = mix(vec3(0.5, 0.02, 0.0), vec3(0.98, 0.3, 0.02), smoothstep(0.1, 0.5, heat));
        color = mix(color, vec3(1.0, 0.78, 0.3), smoothstep(0.62, 1.0, heat));
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
}

const TAIL_NODES = 26;
const TAIL = { spacing: 0.035, swirl: 0, rise: 0.12, radius: 0.055 };
const BIRD_SIZE = 1.7;

/** A bird of fire on its round over the summit, its wings beating slow and a long tail of flame behind it. */
function Firebird({ struck }: { struck: Struck }) {
  const bird = useRef<Group>(null);
  const wings = useRef<Group>(null);
  const tail = useRef<Mesh>(null);
  const parts = useMemo(() => {
    const { wing, body, material } = birdParts("#ff7a1f");
    material.dispose();
    return { wing, body, material: plumage(), tail: tubeGeometry(TAIL_NODES), fire: elementMaterial("fire", 0.03) };
  }, []);
  useDisposables(parts);
  const chain = useRef<ReturnType<typeof createChain> | null>(null);

  useFrame(({ clock }, delta) => {
    if (!bird.current || !wings.current) return;
    const t = clock.elapsedTime;
    const surge = surgeOf("fire", struck());
    const [x, y, z] = firebirdAt(t, surge);
    const [nextX, nextY, nextZ] = firebirdAt(t + 0.05, surge);
    const [dx, dy, dz] = [nextX - x, nextY - y, nextZ - z];
    bird.current.position.set(x, y, z);
    // It banks into its turn, on the inside wing.
    bird.current.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), -0.35, "YXZ");
    // Three strong beats, then a glide.
    const gliding = Math.max(0, Math.sin(t * 0.9)) ** 0.5;
    const beat = Math.sin(t * 8.5) * 0.7 * (1 - gliding * 0.85) + 0.12;
    wings.current.children.forEach((wing, side) => wing.rotation.set(0, 0, side ? -beat : beat));

    if (!chain.current) {
      chain.current = createChain(TAIL_NODES);
      gather(chain.current, x, y, z);
    }
    chase(chain.current, [x, y, z], TAIL, Math.min(delta, 0.05));
    wrap(parts.tail, chain.current, (along) => TAIL.radius * (1 + surge) * thickness(along));
    uniform(parts.fire, "uTime").value = t;
    uniform(parts.material, "uTime").value = t;
  });

  return (
    <>
      <group ref={bird} scale={BIRD_SIZE}>
        <mesh geometry={parts.body} material={parts.material} />
        <group ref={wings} position-y={0.012}>
          <group>
            <mesh geometry={parts.wing} material={parts.material} position-x={0.012} />
          </group>
          <group>
            <mesh geometry={parts.wing} material={parts.material} position-x={-0.012} scale-x={-1} />
          </group>
        </group>
      </group>
      <mesh ref={tail} geometry={parts.tail} material={parts.fire} frustumCulled={false} renderOrder={3} />
    </>
  );
}
