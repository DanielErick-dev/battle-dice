import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import {
  MeshStandardMaterial,
  PMREMGenerator,
  type MeshStandardMaterialParameters,
  type Texture,
  type WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { SKIN_GRAINS, wornSkin } from "./wornSkin";
import { useDisposables } from "@/features/characters/shared/disposal";

/** How a surface has aged. Lengths are in the model's own units. */
export interface Wear {
  /** What has settled on it: tarnish, moss, soot. */
  grime: string;
  /** How much of it the grime covers, 0 to 1. */
  covered: number;
  /** Size of a patch of grime, and of the grain it's pitted with. */
  patch: number;
  grain: number;
  /** How deep the pits look, 0 to about 1. */
  depth: number;
  /** How marked it is with fine scratches, 0 to 1: polished things show them. */
  scratched?: number;
  /** How much of the room it mirrors. */
  mirrors?: number;
}

/** A lit room for metal and wet stone to mirror; one per renderer, kept as long as it lives. */
const rooms = new WeakMap<WebGLRenderer, Texture>();
function roomOf(renderer: WebGLRenderer): Texture {
  const known = rooms.get(renderer);
  if (known) return known;
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const { texture } = generator.fromScene(room, 0.03);
  room.dispose();
  generator.dispose();
  rooms.set(renderer, texture);
  return texture;
}

/** A lit room to set as a shiny material's `envMap`; shared, so never dispose of it. */
export function useRoom(): Texture {
  const renderer = useThree(({ gl }) => gl);
  return useMemo(() => roomOf(renderer), [renderer]);
}

/** Materials that look used: pitted, scratched, tarnished in patches, mirroring a room. `looks` must be constant. */
export function useWorn<Name extends string>(
  looks: Record<Name, MeshStandardMaterialParameters & { wear: Wear }>,
): Record<Name, MeshStandardMaterial> {
  const renderer = useThree(({ gl }) => gl);
  const materials = useMemo(
    () =>
      Object.fromEntries(
        (Object.keys(looks) as Name[]).map((name) => [name, wornMaterial(looks[name], roomOf(renderer))]),
      ) as Record<Name, MeshStandardMaterial>,
    [looks, renderer],
  );
  useDisposables(materials);
  return materials;
}

function wornMaterial(
  { wear, ...look }: MeshStandardMaterialParameters & { wear: Wear },
  room: Texture,
): MeshStandardMaterial {
  const { grime, covered, patch, grain, depth, scratched = 0, mirrors = 1 } = wear;
  const material = new MeshStandardMaterial({ envMap: room, envMapIntensity: mirrors, ...look });
  const number = (value: number) => value.toFixed(4);
  const settled = new MeshStandardMaterial({ color: grime }).color;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWornSkin = { value: wornSkin() };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWornAt;\nvarying vec3 vWornFacing;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWornAt = position;\nvWornFacing = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        varying vec3 vWornAt;
        varying vec3 vWornFacing;
        uniform sampler2D uWornSkin;
        uniform mat3 normalMatrix;
        // The skin laid over it from whichever sides it faces, so nothing stretches and no uv is needed.
        vec3 wornSides() {
          vec3 sides = pow(abs(normalize(vWornFacing)), vec3(4.0));
          return sides / (sides.x + sides.y + sides.z);
        }
        vec4 wornSkin(vec3 at, vec3 sides, out vec3 slope) {
          vec4 x = texture2D(uWornSkin, at.yz), y = texture2D(uWornSkin, at.zx), z = texture2D(uWornSkin, at.xy);
          slope = vec3(0.0, x.ba - 0.5) * sides.x + vec3(y.a - 0.5, 0.0, y.b - 0.5) * sides.y + vec3(z.ba - 0.5, 0.0) * sides.z;
          return x * sides.x + y * sides.y + z * sides.z;
        }
        vec3 wornSlope;
        float wornGrime, wornScratch, wornPit;`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec3 wornFaces = wornSides(), wornBroad;
        vec4 wornFine = wornSkin(vWornAt / ${number(grain * SKIN_GRAINS)}, wornFaces, wornSlope);
        float wornCloud = wornSkin(vWornAt / ${number(patch * SKIN_GRAINS)} + 0.37, wornFaces, wornBroad).r;
        wornPit = wornFine.r;
        wornGrime = smoothstep(${number(1 - covered)} - 0.16, ${number(1 - covered)} + 0.16, wornCloud + (0.5 - wornPit) * 0.4);
        wornScratch = wornFine.g * ${number(scratched)};
        diffuseColor.rgb *= 0.72 + 0.5 * wornPit;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${number(settled.r)}, ${number(settled.g)}, ${number(settled.b)}) * (0.6 + 0.8 * wornPit), wornGrime * 0.85);
        diffuseColor.rgb *= 1.0 + 0.7 * wornScratch * (1.0 - wornGrime);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + 0.42 * wornGrime + 0.22 * (0.5 - wornPit) - 0.1 * wornScratch, 0.06, 1.0);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - 0.6 * wornGrime;",
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        normal = normalize(normal - normalMatrix * wornSlope * ${number(depth * 2)} * (1.0 + 0.6 * wornGrime) * faceDirection);`,
      );
  };
  // Every look compiles its own numbers in.
  material.customProgramCacheKey = () => JSON.stringify(wear);
  return material;
}
