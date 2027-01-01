"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { MeshStandardMaterial, Object3D, type InstancedMesh, type WebGLProgramParametersWithUniforms } from "three";
import { TILE_HEIGHT, TILE_SIZE, type Vec3 } from "@/features/shared/board/boardLayout";
import { glslValueNoise } from "@/features/shared/three/glslNoise";
import { useDisposable } from "../shared/disposal";
import { jitter } from "../shared/hash";

/** How far the water stands over the tile's top (clear of one raised for being in reach, see TileMesh), and the sheet it's cut from (the ragged edge stays on the slab). */
const WATER_RISE = 0.07;
const WATER_SIZE = TILE_SIZE;
/** Room for the whole board's water in one draw. */
const MAX_TILES = 256;

const HEAD = /* glsl */ `
uniform float floodTime;
varying vec2 vFloodUv;
varying vec3 vFloodWorld;
varying vec2 vFloodSeed;
${glslValueNoise("flood", [23.7, 157.3])}
// The puddle's outline: a squarish blob (it fills a slab) with a ragged, per-tile edge; 1 inside, 0 outside.
float floodShape(vec2 uv, vec2 seed, out float depth) {
  vec2 p = (uv - 0.5) * 2.0;
  float r = pow(pow(abs(p.x), 3.0) + pow(abs(p.y), 3.0), 1.0 / 3.0);
  float wobble = floodNoise(p * 2.3 + seed) * 0.14 + floodNoise(p * 6.1 + seed * 1.7) * 0.05;
  float edge = min(0.8 + wobble, 0.97);
  depth = smoothstep(edge, edge - 0.45, r);
  return smoothstep(edge, edge - 0.04, r);
}
// Wind ripples over a slow swell.
float floodHeight(vec2 p, float t) {
  return floodNoise(p * 2.2 + vec2(t * 0.35, t * 0.2)) + floodNoise(p * 5.3 - vec2(t * 0.5, -t * 0.3)) * 0.45;
}
vec2 floodSlope(vec2 p, float t) {
  float e = 0.05;
  float h = floodHeight(p, t);
  return vec2(floodHeight(p + vec2(e, 0.0), t) - h, floodHeight(p + vec2(0.0, e), t) - h) / e;
}
`;

/** The ripples' clock, shared by every flood sheet (there is one at a time). */
const floodTime = { value: 0 };

/** Lit like the rest of the scene (sky reflections, lamps, sun glints) with a pooled shape, ripples and depth. */
function floodMaterial(wet: boolean): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: wet ? "#000000" : "#0f3442",
    roughness: wet ? 0.22 : 0.06,
    metalness: 0,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    envMapIntensity: 1.3,
  });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.floodTime = floodTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vFloodUv;\nvarying vec3 vFloodWorld;\nvarying vec2 vFloodSeed;",
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vFloodUv = uv;
        vFloodWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        vFloodSeed = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz * 1.37;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace(
        "#include <alphamap_fragment>",
        `#include <alphamap_fragment>
        float floodDepth;
        float floodMask = floodShape(vFloodUv, vFloodSeed, floodDepth);
        ${
          wet
            ? `// Wet stone round the puddle: a darker, glossier band that dries out in a ragged edge.
        float floodWater = floodMask;
        floodMask = floodShape(vFloodUv * 0.86 + 0.07, vFloodSeed, floodDepth) * (1.0 - floodWater * 0.6);
        if (floodMask < 0.01) discard;
        diffuseColor.a = floodMask * 0.42;`
            : `if (floodMask < 0.01) discard;
        // Shallow at the rim (the stone shows through, silty), deep and dark in the middle.
        diffuseColor.rgb = mix(vec3(0.16, 0.22, 0.2), diffuseColor.rgb, floodDepth);
        diffuseColor.a = floodMask * mix(0.38, 0.9, floodDepth);`
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        vec2 floodTilt = floodSlope(vFloodWorld.xz * 1.6, floodTime) * ${wet ? "0.0" : "0.05"};
        normal = normalize((viewMatrix * vec4(normalize(vec3(-floodTilt.x, 1.0, -floodTilt.y)), 0.0)).xyz);`,
      )
      // Premultiplied: the body of the water fades at the rim, its reflections (sky, lamps, sun) stay whole.
      .replace(
        "#include <opaque_fragment>",
        `float floodFresnel = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.0);
        float floodAlpha = clamp(diffuseColor.a + floodFresnel * 0.4 * floodMask, 0.0, 1.0);
        vec3 floodBody = (totalDiffuse + totalEmissiveRadiance) * floodAlpha;
        gl_FragColor = vec4(floodBody + totalSpecular * floodMask, floodAlpha);`,
      )
      // Already premultiplied above: three's own pass would scale it by alpha a second time.
      .replace("#include <premultiplied_alpha_fragment>", "");
  };
  material.customProgramCacheKey = () => (wet ? "flood-wet" : "flood-water");
  return material;
}

/** Auric's flooded tiles, a pooled rippling sheet over each, in one draw; mounted empty too, to compile early. */
export function FloodWater({ positions }: { positions: readonly Vec3[] }) {
  const mesh = useRef<InstancedMesh>(null);
  const material = useDisposable(useMemo(() => floodMaterial(false), []));
  const wetMaterial = useDisposable(useMemo(() => floodMaterial(true), []));
  const wet = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const node = mesh.current;
    if (!node) return;
    const place = new Object3D();
    positions.slice(0, MAX_TILES).forEach(([x, y, z], index) => {
      place.position.set(x, y + TILE_HEIGHT / 2 + WATER_RISE, z);
      // Each puddle turned its own way, so no two look stamped from the same mould.
      place.rotation.set(-Math.PI / 2, 0, jitter(x, z) * Math.PI * 2);
      place.updateMatrix();
      node.setMatrixAt(index, place.matrix);
    });
    node.count = Math.min(positions.length, MAX_TILES);
    node.instanceMatrix.needsUpdate = true;
    // The wet stone shares each puddle's place, just under the water.
    const band = wet.current;
    if (!band) return;
    band.instanceMatrix.copy(node.instanceMatrix);
    band.count = node.count;
    band.instanceMatrix.needsUpdate = true;
  }, [positions]);
  useFrame(({ clock }) => {
    floodTime.value = clock.elapsedTime;
  });
  return (
    <>
      <instancedMesh
        ref={wet}
        args={[undefined, wetMaterial, MAX_TILES]}
        frustumCulled={false}
        renderOrder={0}
        position-y={-WATER_RISE * 0.6}
        receiveShadow
      >
        <planeGeometry args={[WATER_SIZE, WATER_SIZE]} />
      </instancedMesh>
      <instancedMesh
        ref={mesh}
        args={[undefined, material, MAX_TILES]}
        frustumCulled={false}
        renderOrder={1}
        receiveShadow
      >
        <planeGeometry args={[WATER_SIZE, WATER_SIZE]} />
      </instancedMesh>
    </>
  );
}
