import { Color, DoubleSide, MeshPhysicalMaterial, type IUniform } from "three";
import { gustAt } from "./petalWind";

export interface CurtainUniforms {
  [name: string]: IUniform<number>;
  uTime: IUniform<number>;
  uWind: IUniform<number>;
  /** 0 drawn across the arch, 1 gathered to its side by the cord. */
  uOpen: IUniform<number>;
}

/** How it hangs this frame. */
export function hang(uniforms: CurtainUniforms, t: number, open: number) {
  uniforms.uTime.value = t;
  uniforms.uWind.value = gustAt(t);
  uniforms.uOpen.value = open;
}

/** Where the cord gathers it, up from the hem. */
const DRAPE = /* glsl */ `
  uniform float uTime, uWind, uOpen;
  uniform vec4 uCut; // width, spring of the arch, its top, folds
  uniform float uSide;
  const float CORD = 0.42;
  // u: 0 at the column, 1 at the middle of the arch; v: 0 at the hem.
  vec3 drape(vec2 at) {
    float above = smoothstep(CORD, 1.0, at.y);
    float below = smoothstep(CORD, 0.0, at.y);
    float tied = 0.17 + 0.83 * pow(above, 1.35) + 0.2 * below;
    float wide = mix(1.0, tied, uOpen);
    float top = mix(uCut.y, uCut.z, sin(at.x * 1.5708));
    float loose = 1.0 - at.y;
    float fold = at.x * uCut.w * 6.2832;
    float deep = mix(0.028, 0.045, uOpen) * (0.55 + 0.45 * loose);
    float sway = sin(uTime * 0.8 + at.x * 3.0 + uSide * 1.3) * 0.02 + uWind * (0.2 + 0.07 * sin(uTime * 5.0 + at.x * 7.0 - at.y * 5.0));
    float free = mix(loose * loose, below * 0.7 + 0.12 * (1.0 - above) * above, uOpen);
    float sag = uOpen * at.x * above * (1.0 - above) * 0.35;
    return vec3(
      uSide * (at.x * wide * uCut.x + 0.012 * sin(fold * 0.5 + at.y * 4.0)),
      at.y * top - sag,
      deep * (sin(fold + sin(at.y * 3.0) * 0.5) + 0.3 * sin(fold * 2.0 + 1.0)) + sway * free
    );
  }
`;

/** Velvet hung in one side of an arch, its folds, cord and wind all in the vertex shader. `side`: 1 or -1, the way it draws across. */
export function curtainMaterial(cut: readonly [number, number, number, number], side: number, open: number) {
  const uniforms: CurtainUniforms = { uTime: { value: 0 }, uWind: { value: 0 }, uOpen: { value: open } };
  const material = new MeshPhysicalMaterial({
    color: "#7a0a1e",
    roughness: 0.82,
    sheen: 1,
    sheenRoughness: 0.35,
    sheenColor: new Color("#ff4a5e"),
    side: DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uCut: { value: [...cut] }, uSide: { value: side } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${DRAPE}\nvarying vec2 vCloth;`)
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `
        vCloth = uv;
        // Drawn the other way its faces wind backwards, and three turns their normals over again.
        vec3 hung = drape(uv);
        vec3 along = drape(uv + vec2(0.004, 0.0)) - hung;
        vec3 up = drape(uv + vec2(0.0, 0.004)) - hung;
        vec3 objectNormal = normalize(cross(along, up));`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed = hung;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vCloth;\nuniform float uOpen;")
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        float hem = step(vCloth.y, 0.045) * step(0.012, vCloth.y);
        float edge = step(0.965, vCloth.x);
        float cord = step(abs(vCloth.y - 0.42), 0.012) * step(0.5, uOpen);
        float gold = max(max(hem, edge), cord);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.5, 0.17), gold);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.35, gold);",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.7, gold);",
      );
  };
  // Same program for every curtain: only the uniforms differ.
  material.customProgramCacheKey = () => "crimson-curtain";
  return { material, uniforms };
}
