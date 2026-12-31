"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
  type IUniform,
  type PointLight,
} from "three";
import { useCanvasTexture } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import { Prop, usePropMesh } from "../kit/matchAssets";
import { flicker, wave } from "../kit/motion";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { joined, turned } from "../kit/turned";
import { useWorn } from "../kit/worn";
import { GATE, GONG, LANTERNS, STREAMER, STREAMERS } from "./layout";
import { BEATEN_BRONZE, PAPER } from "./painting";
import { gongAt, windAt } from "./storm";

/** The gong's trembling as it rings: times a second, and radians. */
const TREMBLE = { rate: 55, reach: 0.012 };

/** Lacquer flaking off old cypress, and gilding rubbed thin. */
const TIMBER = {
  lacquer: {
    color: "#142250",
    roughness: 0.3,
    metalness: 0.1,
    wear: { grime: "#3a2415", covered: 0.26, patch: 0.17, grain: 0.05, depth: 0.07, scratched: 0.5, mirrors: 0.5 },
  },
  gold: {
    color: "#e2aa45",
    roughness: 0.24,
    metalness: 1,
    wear: { grime: "#3a2208", covered: 0.35, patch: 0.1, grain: 0.03, depth: 0.12, scratched: 0.7, mirrors: 0.8 },
  },
};

/** A temple gate behind him, its gong on ropes and its paper streamers in the storm's wind. */
export function Gate({ struck }: { struck: Struck }) {
  const geometries = useMemo(() => gateGeometries(), []);
  useDisposables(geometries);
  const beaten = useCanvasTexture(BEATEN_BRONZE);
  const materials = useMemo(
    () => ({
      rope: new MeshStandardMaterial({ color: "#c9b183", roughness: 0.95 }),
      gong: new MeshStandardMaterial({
        color: "#b57d38",
        bumpMap: beaten,
        bumpScale: 5,
        emissiveMap: beaten,
        emissive: "#ffb637",
        roughness: 0.36,
        metalness: 0.75,
      }),
    }),
    [beaten],
  );
  useDisposables(materials);
  const { lacquer, gold } = useWorn(TIMBER);
  const gong = useRef<Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const { swing, ringing } = gongAt(t, struck());
    gong.current?.rotation.set(swing, Math.sin(t * TREMBLE.rate) * TREMBLE.reach * ringing, 0);
    materials.gong.setValues({ emissiveIntensity: 0.12 + 1.5 * ringing });
  });

  return (
    <group position-z={GATE.z}>
      <mesh geometry={geometries.wood} material={lacquer} />
      <mesh geometry={geometries.fittings} material={gold} />
      <group ref={gong} position-y={GATE.tie}>
        <mesh geometry={geometries.ropes} material={materials.rope} />
        <group position-y={GONG.y - GATE.tie} rotation-x={Math.PI / 2}>
          <mesh geometry={geometries.gong} material={materials.gong} />
        </group>
      </group>
      <Streamers struck={struck} />
      <Lanterns struck={struck} />
    </group>
  );
}

type PaperUniforms = Record<"uTime" | "uWind", IUniform<number>>;

function stream(uniforms: PaperUniforms, t: number, wind: number) {
  uniforms.uTime.value = t;
  uniforms.uWind.value = wind;
}

/** Paper hung along the beam, streaming in the gale and barely stirring after it. */
function Streamers({ struck }: { struck: Struck }) {
  const paper = useCanvasTexture(PAPER);
  const cloth = useMemo(() => {
    const uniforms: PaperUniforms = { uTime: { value: 0 }, uWind: { value: 1 } };
    const material = new MeshStandardMaterial({ map: paper, alphaTest: 0.5, side: DoubleSide, roughness: 0.9 });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime, uWind;")
        .replace(
          "#include <begin_vertex>",
          /* glsl */ `
          vec3 transformed = position;
          float down = -position.y / ${STREAMER.length.toFixed(2)};
          float where = modelMatrix[3].x * 7.0;
          // Blown out from its tie: it lifts towards the wind as well as trailing with it.
          float lift = uWind * (1.05 + 0.25 * sin(uTime * 5.0 + where)) * down;
          float flap = sin(uTime * 6.0 - down * 5.0 + where) * (0.015 + 0.05 * uWind) * down;
          transformed.y = position.y * cos(lift);
          transformed.x += -position.y * sin(lift) * 0.85;
          transformed.z += flap + 0.06 * uWind * down;`,
        );
    };
    return {
      uniforms,
      material,
      geometry: new PlaneGeometry(STREAMER.width, STREAMER.length, 1, 14).translate(0, -STREAMER.length / 2, 0),
    };
  }, [paper]);
  const { uniforms, material, geometry } = cloth;
  useDisposables(useMemo(() => ({ material, geometry }), [material, geometry]));

  useFrame(({ clock }) => {
    stream(uniforms, clock.elapsedTime, windAt(struck()));
  });

  return STREAMERS.map((x) => (
    <mesh key={x} geometry={geometry} material={material} position={[x, GATE.tie - 0.05, 0.07]} frustumCulled={false} />
  ));
}

/** Lanterns hung from the ends of the tie beam, thrown about by the gale. */
function Lanterns({ struck }: { struck: Struck }) {
  const { geometry, material } = usePropMesh("akaneLantern");
  const [hung, bind] = useRefList<Group>();
  const [lights, bindLight] = useRefList<PointLight>();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const wind = windAt(struck());
    LANTERNS.forEach((_, index) => {
      const at = t + index * 1.7;
      hung.current[index]?.rotation.set(
        wave(at, 0.05 + 0.12 * wind, 2.3),
        wave(at, 0.2, 0.7),
        0.3 * wind + wave(at, 0.03 + 0.16 * wind, 2.9),
      );
      const light = lights.current[index];
      if (light) light.intensity = flicker(at, { slow: [0.14, 5], fast: [0.1, 17] }) * 1.1;
    });
  });
  return LANTERNS.map((x, index) => (
    <group key={x} ref={bind(index)} position={[x, GATE.tie - 0.04, 0]}>
      <group position-y={-0.24}>
        <Prop geometry={geometry} material={material} height={0.36} />
        <pointLight ref={bindLight(index)} color="#ff9a45" distance={1.5} decay={2} />
      </group>
    </group>
  ));
}

function gateGeometries() {
  const { x, post, tie, lintel, reach } = GATE;
  const posts = [-1, 1].map((side) =>
    new CylinderGeometry(post * 0.88, post, lintel + 0.08, 28).translate(side * x, lintel / 2 + 0.04, 0),
  );
  const beam = new BoxGeometry(x * 2 + 0.42, 0.11, 0.1).translate(0, tie, 0);
  // Curled up towards its ends, as temple roofs are.
  const curled = (thick: number, deep: number, wide: number, up: number) => {
    const box = new BoxGeometry(wide * 2, thick, deep, 40, 1, 1);
    const position = box.getAttribute("position");
    for (let index = 0; index < position.count; index++)
      position.setY(index, position.getY(index) + up + 0.17 * Math.abs(position.getX(index) / wide) ** 2.6);
    box.computeVertexNormals();
    return box;
  };
  const bands = [-1, 1].flatMap((side) =>
    [0.05, 0.16, tie - 0.13, tie + 0.13].map((y) =>
      new CylinderGeometry(post * 1.07, post * 1.07, 0.035, 28).translate(side * x, y, 0),
    ),
  );
  const { radius } = GONG;
  const eye = new Vector3(radius * 0.52, GONG.y - tie + radius * 0.86, 0);
  const ropes = [-1, 1].map((side) => {
    const rope = new CylinderGeometry(0.014, 0.014, -eye.y, 8);
    return rope.translate(side * eye.x, eye.y / 2, 0);
  });
  return {
    wood: joined([...posts, beam, curled(0.13, 0.17, reach, lintel + 0.04)]),
    fittings: joined([
      ...bands,
      curled(0.035, 0.21, reach + 0.03, lintel + 0.125),
      ...[-1, 1].map((side) => new BoxGeometry(0.03, 0.13, 0.12).translate(side * (x + 0.21), tie, 0)),
    ]),
    ropes: joined(ropes),
    gong: faced(
      joined([
        turned(
          [
            [0, 0.075],
            [0.1, 0.07],
            [0.155, 0.045],
            [0.17, 0.02],
            [radius * 0.9, 0.012],
            [radius * 0.97, 0],
            [radius, -0.03],
            [radius * 0.985, -0.07],
            [radius * 0.95, -0.04],
            [0, -0.02],
          ],
          96,
        ),
        new TorusGeometry(radius * 0.985, 0.014, 10, 96).rotateX(Math.PI / 2).translate(0, -0.015, 0),
      ]),
      radius,
    ),
  };
}

/** Lays the texture flat over a disc lying on the XZ plane, in place of a lathe's wrapped one. */
function faced(geometry: BufferGeometry, radius: number): BufferGeometry {
  const [position, uv] = [geometry.getAttribute("position"), geometry.getAttribute("uv")];
  for (let index = 0; index < position.count; index++)
    uv.setXY(index, 0.5 + position.getX(index) / radius / 2, 0.5 - position.getZ(index) / radius / 2);
  return geometry;
}
