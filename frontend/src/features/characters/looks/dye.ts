import {
  Box3,
  Vector4,
  type BufferAttribute,
  type Mesh,
  type MeshStandardMaterial,
  type WebGLProgramParametersWithUniforms,
} from "three";

type Range = readonly [number, number];

/** One colour of a body's own paint turned into another; folds, stitching and wear stay as they were painted. */
export interface Stain {
  /** Which paint: the hue and how far to each side of it (degrees), how vivid, how bright, and how high on the body (0 the soles, 1 the top). */
  from: { hue?: Range; vivid?: Range; bright?: Range; height?: Range };
  /** What it becomes: a hue (degrees), and its vividness and brightness times these, plus `tint` for cloth with no colour of its own. */
  to: { hue: number; vivid?: number; tint?: number; bright?: number; lift?: number };
}

/** More stains than this don't fit the shader. */
export const MAX_STAINS = 5;

const DYE_GLSL = /* glsl */ `
  varying float vDyeHeight;
  uniform vec4 dyePaint[${MAX_STAINS}];
  uniform vec4 dyeWhere[${MAX_STAINS}];
  uniform vec4 dyeTurn[${MAX_STAINS}];
  uniform float dyeLift[${MAX_STAINS}];
  vec3 dyeToHsv(vec3 c) {
    vec4 p = c.g < c.b ? vec4(c.bg, -1.0, 2.0 / 3.0) : vec4(c.gb, 0.0, -1.0 / 3.0);
    vec4 q = c.r < p.x ? vec4(p.xyw, c.r) : vec4(c.r, p.yzx);
    float d = q.x - min(q.w, q.y);
    return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-4)), d / (q.x + 1e-4), q.x);
  }
  vec3 dyeToRgb(vec3 c) {
    vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
    return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
  }
  float dyeWithin(float value, vec2 range, float soft) {
    return smoothstep(range.x - soft, range.x + soft, value) * (1.0 - smoothstep(range.y - soft, range.y + soft, value));
  }
  vec3 dyed(vec3 linear) {
    vec3 painted = pow(max(linear, vec3(0.0)), vec3(1.0 / 2.2));
    vec3 hsv = dyeToHsv(painted);
    vec3 result = painted;
    float free = 1.0;
    for (int i = 0; i < ${MAX_STAINS}; i++) {
      float away = abs(fract(hsv.x - dyePaint[i].x + 0.5) - 0.5);
      float share = free * (1.0 - smoothstep(dyePaint[i].y - 0.02, dyePaint[i].y + 0.02, away));
      share *= dyeWithin(hsv.y, dyePaint[i].zw, 0.05) * dyeWithin(hsv.z, dyeWhere[i].xy, 0.05);
      share *= dyeWithin(vDyeHeight, dyeWhere[i].zw, 0.012);
      vec3 turned = vec3(
        dyeTurn[i].x,
        clamp(hsv.y * dyeTurn[i].y + dyeTurn[i].z, 0.0, 1.0),
        clamp(pow(hsv.z, dyeLift[i]) * dyeTurn[i].w, 0.0, 1.0));
      result = mix(result, dyeToRgb(turned), share);
      free *= 1.0 - share;
    }
    return pow(result, vec3(2.2));
  }`;

/** Past every value a texel can have, so the soft edge of the range never bites into it. */
const ALL: Range = [-1, 2];

/** Dyes the clothes of a figure's own material (see Stain); the first stain a texel matches wins. */
export function withDye(mesh: Mesh, material: MeshStandardMaterial, stains: readonly Stain[]): void {
  const all = Array.from({ length: MAX_STAINS }, (_, index) => stains[index]);
  const uniforms = {
    dyePaint: { value: all.map((stain) => paintOf(stain)) },
    dyeWhere: {
      value: all.map((stain) => new Vector4(...(stain?.from.bright ?? ALL), ...(stain?.from.height ?? ALL))),
    },
    dyeTurn: {
      value: all.map((stain) => {
        const { hue = 0, vivid = 1, tint = 0, bright = 1 } = stain?.to ?? {};
        return new Vector4(hue / 360, vivid, tint, bright);
      }),
    },
    dyeLift: { value: all.map((stain) => stain?.to.lift ?? 1) },
    dyeBody: { value: heightOf(mesh) },
  };
  const previous = material.onBeforeCompile;
  // Read now: the default key is made of `onBeforeCompile`, about to change.
  const key = `${material.customProgramCacheKey()}|dye`;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `uniform vec2 dyeBody;\nvarying float vDyeHeight;\n${shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvDyeHeight = (position.y - dyeBody.x) / dyeBody.y;",
    )}`;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${DYE_GLSL}`)
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = dyed(diffuseColor.rgb);")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        #ifdef USE_EMISSIVEMAP
          totalEmissiveRadiance = dyed(totalEmissiveRadiance);
        #endif`,
      );
  };
  material.customProgramCacheKey = () => key;
}

/** The stain's hue, its reach and its vividness as the shader reads them; a missing stain matches nothing. */
function paintOf(stain: Stain | undefined): Vector4 {
  if (!stain) return new Vector4(0, -1, 2, 2);
  const [hue, reach] = stain.from.hue ?? [0, 360];
  return new Vector4(hue / 360, reach / 360, ...(stain.from.vivid ?? ALL));
}

/** The soles' height and the whole height, in the geometry's own units. */
function heightOf(mesh: Mesh): [number, number] {
  const { min, max } = new Box3().setFromBufferAttribute(mesh.geometry.getAttribute("position") as BufferAttribute);
  return [min.y, max.y - min.y || 1];
}
