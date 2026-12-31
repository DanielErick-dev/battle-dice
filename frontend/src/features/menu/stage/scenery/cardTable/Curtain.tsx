"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshPhysicalMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { useWorn } from "../kit/worn";
import { CURTAIN } from "./layout";
import { drawnAt } from "./show";

const TALL = CURTAIN.top - CURTAIN.foot;
/** Pleats across one half, and scallops along the pelmet. */
const PLEATS = 8;
const SWAGS = 5;
const SWAG = { width: (CURTAIN.side * 2.12) / SWAGS, drop: 0.3, least: 0.13 };

const GILT = {
  brass: {
    color: "#b98a34",
    roughness: 0.32,
    metalness: 0.9,
    wear: { grime: "#2a1608", covered: 0.35, patch: 0.12, grain: 0.02, depth: 0.5, scratched: 0.5 },
  },
} as const;

/** Her theatre's velvet: two halves that fly apart as she strikes her pose, under a swagged pelmet fringed in gold. */
export function Curtain({ struck }: { struck: Struck }) {
  const { brass } = useWorn(GILT);
  const parts = useMemo(() => {
    const drawn = { value: 0 };
    const time = { value: 0 };
    return {
      move: (open: number, now: number) => {
        drawn.value = open;
        time.value = now;
      },
      gpu: {
        half: new PlaneGeometry(1, 1, 150, 28),
        velvet: hung(velvet(), drawn, time),
        pelmet: pelmet(),
        swagged: velvet(),
        fringe: fringe(),
        rod: joined([
          new CylinderGeometry(0.028, 0.028, CURTAIN.side * 2.2, 16).rotateZ(Math.PI / 2),
          ...[-1, 1].flatMap((side) => [
            new SphereGeometry(0.065, 20, 14).translate(side * CURTAIN.side * 1.12, 0, 0),
            new TorusGeometry(0.036, 0.014, 10, 24).rotateY(Math.PI / 2).translate(side * CURTAIN.side * 1.075, 0, 0),
          ]),
        ]),
      },
    };
  }, []);
  useDisposables(parts.gpu);
  useFrame(({ clock }) => {
    parts.move(drawnAt(struck()), clock.elapsedTime);
  });
  const { half, velvet: cloth, pelmet: swags, swagged, fringe: gold, rod } = parts.gpu;
  return (
    <group position-z={CURTAIN.z}>
      {[-1, 1].map((side) => (
        <mesh key={side} geometry={half} material={cloth} scale-x={side} frustumCulled={false} receiveShadow />
      ))}
      <mesh geometry={swags} material={swagged} position={[0, CURTAIN.top + 0.02, 0.07]} />
      <mesh geometry={gold} material={brass} position={[0, CURTAIN.top + 0.02, 0.075]} />
      <mesh geometry={rod} material={brass} position={[0, CURTAIN.top + 0.03, 0.06]} />
    </group>
  );
}

function velvet(): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: "#4d0410",
    roughness: 0.95,
    sheen: 0.55,
    sheenRoughness: 0.45,
    sheenColor: "#b01226",
    side: DoubleSide,
  });
}

/** Hangs a unit sheet as half a curtain: pleated, gathered to its side as `drawn` grows, held there by a tie. */
function hung(material: MeshPhysicalMaterial, drawn: { value: number }, time: { value: number }) {
  const number = (value: number) => value.toFixed(4);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDrawn = drawn;
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform float uDrawn, uTime;
        varying float vFold;
        varying float vDown;
        // u runs from the side in to the middle, v from the foot up.
        vec3 cloth(float u, float v, out float fold) {
          float y = v * ${number(TALL)};
          float tied = exp(-pow((y - ${number(CURTAIN.tie)}) / 0.3, 2.0));
          float open = clamp(uDrawn, 0.0, 1.15);
          float inner = mix(-0.02, ${number(CURTAIN.gap)} - 0.1 * v + 0.2 * tied, open);
          float width = ${number(CURTAIN.side)} - inner;
          float phase = u * ${number(PLEATS * Math.PI * 2)} + 1.1 * sin(u * 7.0) + 0.7 * sin(u * 17.0 + 2.0) + 0.25 * sin(y * 2.0 + u * 7.0);
          fold = sin(phase) * 0.8 + 0.2 * sin(phase * 2.0 + 1.0);
          float sway = sin(uTime * 0.9 + u * 5.0 + y) * 0.012 * (1.0 - v) + (1.0 - v) * (1.0 - v) * 0.12 * open * (1.0 - open) * 4.0;
          float deep = mix(0.045, 0.08, open) * (1.0 - 0.45 * tied * open);
          return vec3(${number(CURTAIN.side)} - u * width, ${number(CURTAIN.foot)} + y, fold * deep + sway);
        }`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `
        float aside_;
        vec3 here_ = cloth(uv.x, uv.y, vFold);
        vec3 along_ = cloth(uv.x + 0.002, uv.y, aside_) - here_;
        vec3 up_ = cloth(uv.x, uv.y + 0.004, aside_) - here_;
        vec3 objectNormal = normalize(cross(up_, along_));
        vDown = uv.y;`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed = here_;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vFold;\nvarying float vDown;")
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        diffuseColor.rgb *= mix(0.06, 1.1, pow(smoothstep(-0.95, 0.95, vFold), 1.5)) * mix(0.55, 1.0, smoothstep(0.0, 0.25, vDown));
        // A gold braid along the hem.
        float braid = smoothstep(0.004, 0.0, abs(vDown - 0.045) - 0.009);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.4, 0.1) * (0.4 + 0.6 * smoothstep(-0.9, 0.8, vFold)), braid);`,
      );
  };
  material.customProgramCacheKey = () => "jester-curtain";
  return material;
}

/** The pelmet's lower edge and how far it bellies out, `across` in swags from its left end. */
function swagAt(across: number): { drop: number; belly: number } {
  const within = across - Math.floor(across);
  const hang = Math.sin(within * Math.PI);
  return { drop: SWAG.least + (SWAG.drop - SWAG.least) * hang ** 0.8, belly: 0.09 * hang };
}

function pelmet(): BufferGeometry {
  const sheet = new PlaneGeometry(1, 1, SWAGS * 24, 22);
  const at = sheet.getAttribute("position");
  const shades: number[] = [];
  for (let index = 0; index < at.count; index++) {
    const across = Math.min((at.getX(index) + 0.5) * SWAGS, SWAGS - 1e-6);
    const down = 0.5 - at.getY(index);
    const { drop, belly } = swagAt(across);
    // Its folds hang in curves from the swag's two ends.
    const fold = Math.sin(down * 26) * 0.014 * Math.sin((across % 1) * Math.PI);
    at.setXYZ(index, (across - SWAGS / 2) * SWAG.width, -down * drop, belly * Math.sin(down * Math.PI * 0.75) + fold);
    shades.push(...Array<number>(3).fill(0.55 + 0.45 * Math.sin(down * 26)));
  }
  sheet.setAttribute("color", new Float32BufferAttribute(shades, 3));
  sheet.computeVertexNormals();
  return sheet;
}

/** The cord along the pelmet's edge and the bullion hanging off it. */
function fringe(): BufferGeometry {
  const edge = Array.from({ length: SWAGS * 24 + 1 }, (_, step) => {
    const across = Math.min(step / 24, SWAGS - 1e-6);
    const { drop, belly } = swagAt(across);
    return new Vector3((across - SWAGS / 2) * SWAG.width, -drop, belly * Math.sin(Math.PI * 0.75));
  });
  return joined([
    new TubeGeometry(new CatmullRomCurve3(edge), edge.length * 2, 0.009, 7),
    ...edge.map(({ x, y, z }) => new CylinderGeometry(0.0065, 0.009, 0.055, 5).translate(x, y - 0.032, z)),
  ]);
}
