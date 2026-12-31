"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import { seededRandom } from "@/game/domain/core/random";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { useWorn } from "../kit/worn";
import { growElder } from "./elderTree";
import { TREE } from "./layout";
import { sapAt } from "./waking";

const LOOKS = {
  bark: {
    color: "#4a3d30",
    roughness: 0.9,
    metalness: 0,
    wear: { grime: "#4d6b22", covered: 0.42, patch: 0.3, grain: 0.05, depth: 0.95, mirrors: 0.25 },
  },
};

/** The elder tree: twined strands with light for sap, and a crown the shot runs through like a gust. */
export function ElderTree({ leaves, struck }: { leaves: number; struck: Struck }) {
  const { bark } = useWorn(LOOKS);
  const parts = useMemo(() => {
    const random = seededRandom(83);
    const elder = growElder(random, leaves);
    return { bark: elder.bark, crown: crown(elder.leaves, random), sap: sapMaterial(), core: sapCore() };
  }, [leaves]);
  useDisposables(parts.bark);
  useDisposables(parts.sap);
  useDisposables(parts.core);
  useDisposables(parts.crown.mesh.geometry);
  useDisposables(parts.crown.material);
  useFrame(({ clock }) => {
    const since = struck();
    uniform(parts.sap, "uTime").value = clock.elapsedTime;
    uniform(parts.sap, "uLit").value = sapAt(since);
    parts.crown.stir(clock.elapsedTime, since ?? 99);
  });
  return (
    <group position={[TREE.x, 0, TREE.z]}>
      <mesh geometry={parts.bark} material={bark} castShadow receiveShadow />
      <mesh geometry={parts.core} material={parts.sap} />
      <primitive object={parts.crown.mesh} />
    </group>
  );
}

/** What shines out between the strands. */
function sapCore(): BufferGeometry {
  return new CylinderGeometry(0.05, 0.1, 0.85, 14, 8, true).translate(-0.045, 0.5, 0.025);
}

function sapMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    toneMapped: false,
    uniforms: { uTime: { value: 0 }, uLit: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uLit;
      varying vec2 vAt;
      ${GLSL_NOISE}
      void main() {
        float rising = noise(vec2(sin(vAt.x * 6.2832) * 2.0, vAt.y * 7.0 - uTime * 0.8));
        vec3 sap = mix(vec3(0.05, 0.2, 0.01), vec3(0.62, 1.0, 0.22), rising * rising);
        gl_FragColor = vec4(sap * uLit * (0.5 + 1.3 * rising), 1.0);
      }`,
  });
}

/** Every leaf of the crown in one draw, each bent along its rib. */
function crown(spots: Float32Array, random: () => number) {
  const count = spots.length / 4;
  const material = new MeshStandardMaterial({ side: DoubleSide, roughness: 0.62 });
  const [time, since] = [{ value: 0 }, { value: 99 }];
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: time, uSince: since });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        attribute vec4 leaf;
        uniform float uTime, uSince;
        varying float vPale, vAlong, vLit;`,
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `
        vPale = leaf.w;
        vAlong = position.y;
        // The shot's gust and its light run out from the trunk's fork.
        float reach = distance(leaf.xyz, vec3(-0.2, 1.25, 0.1));
        float gust = exp(-pow((reach - (uSince - 0.1) * 0.85) * 4.5, 2.0));
        vLit = 0.6 * gust * step(uSince, 90.0) + 0.16 * exp(-uSince * 0.25);
        float breeze = sin(uTime * 1.1 + leaf.x * 3.0 + leaf.z * 2.0);
        vec3 stir = vec3(0.022 * breeze, 0.012 * sin(uTime * 1.7 + leaf.x * 7.0), 0.018 * sin(uTime * 0.9 + leaf.y * 4.0)) * leaf.y;
        stir += vec3(leaf.x + 0.2, 0.25, leaf.z - 0.1) * gust * 0.16;
        // Each one flutters on its own stalk.
        float quiver = sin(uTime * (3.0 + 4.0 * leaf.w) + leaf.w * 60.0) * (0.12 + 0.7 * gust) * position.y;
        vec4 mvPosition = instanceMatrix * vec4(transformed + vec3(0.0, 0.0, quiver), 1.0);
        mvPosition.xyz += stir;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vPale, vAlong, vLit;")
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec3 green = mix(vec3(0.03, 0.115, 0.012), vec3(0.2, 0.36, 0.03), vPale * vPale);
        green = mix(green, vec3(0.5, 0.42, 0.05), smoothstep(0.93, 1.0, vPale));
        diffuseColor.rgb = green * (0.55 + 0.6 * vAlong);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        // Some of the light behind it comes through a leaf.
        totalEmissiveRadiance += diffuseColor.rgb * 0.22 + vec3(0.5, 0.95, 0.16) * vLit * (0.35 + 0.65 * vAlong);`,
      );
  };
  material.customProgramCacheKey = () => "elder-crown";
  const geometry = leafShape();
  const leaf = new Float32Array(count * 4);
  const mesh = new InstancedMesh(geometry, material, count);
  const [matrix, turn, at, size] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()];
  for (let index = 0; index < count; index++) {
    at.fromArray(spots, index * 4);
    leaf.set([at.x, at.y, at.z, random()], index * 4);
    // Hung more or less outwards and down.
    turn.setFromEuler(new Euler(1.2 + random() * 1.5, random() * Math.PI * 2, (random() - 0.5) * 1.2, "YXZ"));
    mesh.setMatrixAt(index, matrix.compose(at, turn, size.setScalar(0.06 + random() * 0.05)));
  }
  geometry.setAttribute("leaf", new InstancedBufferAttribute(leaf, 4));
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  return {
    mesh,
    material,
    stir: (now: number, shot: number) => {
      time.value = now;
      since.value = shot;
    },
  };
}

/** One leaf, unit long up y, folded along its rib and drooping at the tip. */
function leafShape(): BufferGeometry {
  const geometry = new BufferGeometry();
  const points = [
    0, 0, 0, -0.27, 0.42, 0.09, 0, 0.45, 0, 0.27, 0.42, 0.09, -0.16, 0.76, 0.02, 0, 0.78, -0.06, 0.16, 0.76, 0.02, 0,
    1.05, -0.16,
  ];
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  geometry.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 5, 4, 2, 3, 5, 3, 6, 5, 4, 5, 7, 5, 6, 7]);
  geometry.computeVertexNormals();
  return geometry;
}
