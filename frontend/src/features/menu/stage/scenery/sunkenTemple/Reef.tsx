"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { DoubleSide, MeshStandardMaterial, PlaneGeometry, type BufferGeometry, type IUniform } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { preloadProps, useFittedProp } from "../kit/matchAssets";
import { joined } from "../kit/turned";
import { CORALS, KELP } from "./layout";

preloadProps(["auricCoral"]);

/** Coral and kelp grown over the edge of the dais, the kelp swaying in a swell that isn't there. */
export function Reef() {
  const coral = useFittedProp("auricCoral");
  const { kelp, weed, time } = useMemo(() => {
    const time: IUniform<number> = { value: 0 };
    return { kelp: joined(KELP.map(strand)), weed: weedMaterial(time), time };
  }, []);
  useDisposables(kelp);
  useDisposables(weed);
  useFrame(({ clock }) => tell(time, clock.elapsedTime));
  return (
    <>
      {CORALS.map(({ x, z, height, turn }) => (
        <mesh
          key={x}
          geometry={coral.geometry}
          material={coral.material}
          position={[x, -0.04, z]}
          rotation-y={turn}
          scale={height}
        />
      ))}
      <mesh geometry={kelp} material={weed} position-y={-0.05} frustumCulled={false} />
    </>
  );
}

function tell(time: IUniform<number>, now: number) {
  time.value = now;
}

/** One plant: a few ribbons from one foot, ruffled along their edges and leaning apart. */
function strand({ x, z, height }: (typeof KELP)[number], plant: number): BufferGeometry {
  return joined(
    [0, 1, 2].map((ribbon) => {
      const tall = height * (1 - ribbon * 0.17);
      const leaf = new PlaneGeometry(0.075, tall, 2, 22).translate(0, tall / 2, 0);
      const position = leaf.getAttribute("position");
      for (let index = 0; index < position.count; index++) {
        const [side, y] = [Math.sign(Math.round(position.getX(index) * 100)), position.getY(index)];
        const share = y / tall;
        const wide = 0.037 * Math.sin(Math.PI * Math.min(1, 0.12 + share * 0.86)) ** 0.6;
        position.setXYZ(index, side * wide, y, Math.sin(y * 26 + side * 1.6 + plant) * 0.014 + share ** 2 * 0.13);
      }
      leaf.computeVertexNormals();
      return leaf.rotateY(ribbon * 2.1 + plant).translate(x, 0, z);
    }),
  );
}

function weedMaterial(time: IUniform<number>): MeshStandardMaterial {
  const weed = new MeshStandardMaterial({ color: "#3f7d3a", emissive: "#0c2a16", roughness: 0.45, side: DoubleSide });
  weed.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;\nvarying float vUp;")
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `
        vec3 transformed = position;
        vUp = position.y;
        // A swell passing up each plant, wider the further up it goes.
        float loose = position.y * position.y * 0.16;
        transformed.x += sin(uTime * 1.1 - position.y * 3.2 + position.x * 2.0) * loose;
        transformed.z += cos(uTime * 0.8 - position.y * 2.6 + position.x * 3.0) * loose * 0.6;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vUp;")
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.3, 0.42, 0.4), diffuseColor.rgb * vec3(1.7, 1.45, 0.75), smoothstep(0.0, 1.2, vUp));`,
      );
  };
  return weed;
}
