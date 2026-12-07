"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useEffect, useMemo } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  NormalBlending,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { LowDetailContext } from "../shared/detail";
import { worldNow } from "../world/now";
import { groundAt, WATER_LEVEL, type IslandShape } from "./terrain";

/** Where waves break: rocks at the water's edge (hard bursts) and spots along the waterline (small splashes). */
export interface SprayRock {
  x: number;
  z: number;
  /** How big the rock is: bigger ones throw spray higher. */
  size: number;
}

const DROPS = 40;
const DROPS_LOW = 14;
const WATERLINE_SPOTS = 14;
/** Seconds between a spot's bursts (plus up to the spread) and how long one hangs in the air. */
const EVERY = 4.5;
const SPREAD = 3;
const FLIGHT = 1.6;

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute vec4 aSpot;
  attribute vec3 aFling;
  varying float vFade;
  void main() {
    // Each spot bursts on its own beat; its drops are flung up and out, then fall back.
    float period = ${EVERY.toFixed(1)} + fract(aSpot.w * 7.3) * ${SPREAD.toFixed(1)};
    float since = mod(uTime + aSpot.w * 37.0, period);
    float t = since / ${FLIGHT.toFixed(1)};
    vec3 flight = vec3(aFling.x * since, aFling.y * since - 4.9 * since * since, aFling.z * since) * aSpot.z;
    vec3 world = vec3(aSpot.x, ${WATER_LEVEL.toFixed(2)} + 0.05, aSpot.y) + flight;
    vFade = t < 1.0 ? (1.0 - t) * smoothstep(0.0, 0.08, t) : 0.0;
    vec4 mv = viewMatrix * vec4(world, 1.0);
    gl_PointSize = (40.0 + 60.0 * t) * aSpot.z * uPixelRatio / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uDaylight;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float soft = 1.0 - smoothstep(0.15, 0.5, d);
    vec3 color = mix(vec3(0.35, 0.4, 0.45), vec3(0.95, 0.97, 1.0), uDaylight);
    gl_FragColor = vec4(color, soft * vFade * 0.55);
  }
`;

const RING_VERTEX = /* glsl */ `
  uniform float uTime;
  attribute vec4 aSpot;
  varying vec2 vLocal;
  varying float vFade;
  void main() {
    // The same beat as the spot's spray: a ring of foam spreading out from where the wave struck.
    float period = ${EVERY.toFixed(1)} + fract(aSpot.w * 7.3) * ${SPREAD.toFixed(1)};
    float since = mod(uTime + aSpot.w * 37.0, period);
    float reach = (0.25 + since * 0.9) * aSpot.z;
    vLocal = position.xz;
    vFade = 1.0 - smoothstep(0.0, 2.2, since);
    vec3 world = vec3(aSpot.x + position.x * reach, ${WATER_LEVEL.toFixed(2)} + 0.03, aSpot.y + position.z * reach);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const RING_FRAGMENT = /* glsl */ `
  uniform float uDaylight;
  varying vec2 vLocal;
  varying float vFade;
  void main() {
    float r = length(vLocal);
    float ring = smoothstep(0.7, 0.88, r) * (1.0 - smoothstep(0.9, 1.0, r));
    vec3 color = mix(vec3(0.3, 0.35, 0.4), vec3(0.9, 0.93, 0.95), uDaylight);
    gl_FragColor = vec4(color, ring * vFade * 0.5);
  }
`;

/** Spots along the waterline, seeded: where the ground meets the sea. */
function waterline(shape: IslandShape): SprayRock[] {
  const random = seededRandom(9_091);
  const spots: SprayRock[] = [];
  for (let attempt = 0; attempt < 4000 && spots.length < WATERLINE_SPOTS; attempt++) {
    const x = (random() * 2 - 1) * shape.halfWidth * 1.1;
    const z = shape.centerZ + (random() * 2 - 1) * shape.halfDepth * 1.1;
    const height = groundAt(shape, x, z).height;
    if (Math.abs(height - WATER_LEVEL) < 0.06) spots.push({ x, z, size: 0.45 });
  }
  return spots;
}

/** Spray thrown up where the swell breaks on the shore rocks and the beach, and the foam ring it leaves. */
export function SeaSpray({ shape, rocks }: { shape: IslandShape; rocks: readonly SprayRock[] }) {
  const low = useContext(LowDetailContext);
  const geometry = useMemo(() => {
    const random = seededRandom(4_207);
    const spots = [...rocks.map((rock) => ({ ...rock, size: Math.min(1.4, 0.6 + rock.size) })), ...waterline(shape)];
    const perSpot = low ? DROPS_LOW : DROPS;
    const positions: number[] = [];
    const anchors: number[] = [];
    const flings: number[] = [];
    for (const spot of spots) {
      const seed = random();
      for (let drop = 0; drop < perSpot; drop++) {
        const angle = random() * Math.PI * 2;
        const out = 0.3 + random() * 0.8;
        positions.push(spot.x, WATER_LEVEL, spot.z);
        anchors.push(spot.x, spot.z, spot.size, seed);
        flings.push(Math.cos(angle) * out, 2.5 + random() * 2.5, Math.sin(angle) * out);
      }
    }
    const result = new BufferGeometry();
    result.setAttribute("position", new Float32BufferAttribute(positions, 3));
    result.setAttribute("aSpot", new Float32BufferAttribute(anchors, 4));
    result.setAttribute("aFling", new Float32BufferAttribute(flings, 3));
    // One flat ring per spot, its spot as an instance attribute.
    const plane = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const ring = new InstancedBufferGeometry();
    ring.index = plane.index;
    ring.setAttribute("position", plane.getAttribute("position"));
    const spotEvery = anchors.filter((_, index) => Math.floor(index / 4) % perSpot === 0);
    ring.instanceCount = spots.length;
    ring.setAttribute("aSpot", new InstancedBufferAttribute(new Float32Array(spotEvery), 4));
    return { drops: result, ring };
  }, [rocks, shape, low]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uDaylight: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: NormalBlending,
      }),
    [],
  );
  const ringMaterial = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: RING_VERTEX,
        fragmentShader: RING_FRAGMENT,
        uniforms: { uTime: { value: 0 }, uDaylight: { value: 0 } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.drops.dispose();
      geometry.ring.dispose();
    },
    [geometry],
  );
  useEffect(
    () => () => {
      material.dispose();
      ringMaterial.dispose();
    },
    [material, ringMaterial],
  );
  useFrame(({ clock, gl }) => {
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uPixelRatio").value = gl.getPixelRatio();
    uniform(material, "uDaylight").value = worldNow.daylight;
    uniform(ringMaterial, "uTime").value = clock.elapsedTime;
    uniform(ringMaterial, "uDaylight").value = worldNow.daylight;
  });
  return (
    <group>
      <points name="borrifo do mar" geometry={geometry.drops} material={material} frustumCulled={false} />
      <mesh name="anéis de espuma" geometry={geometry.ring} material={ringMaterial} frustumCulled={false} />
    </group>
  );
}
