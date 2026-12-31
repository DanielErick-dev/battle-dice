/** The Susanoo's body: lit by the scene like flesh and bone, burning along its veins, its cloak flowing like fire. */
import {
  Color,
  FrontSide,
  LessEqualDepth,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Material,
  type WebGLProgramParametersWithUniforms,
} from "three";

/** Heights of the bust in its own model, bottom to top: it takes form from one to the other. */
const FOOT = -0.75;
const TOP = 1;

export interface SpiritUniforms {
  uTime: { value: number };
  /** How much of it has taken form (0 to 1), from the ribs up. */
  uFormed: { value: number };
  /** Its light (1 at rest, more as it roars). */
  uHeat: { value: number };
}

export const spiritUniforms = (): SpiritUniforms => ({
  uTime: { value: 0 },
  uFormed: { value: 0 },
  uHeat: { value: 1 },
});

const NOISE = /* glsl */ `
  uniform float uTime;
  uniform float uFormed;
  uniform float uHeat;
  varying vec3 vBody;
  varying float vCloak;
  float spiritHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float spiritNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(spiritHash(i), spiritHash(i + vec2(1.0, 0.0)), f.x),
               mix(spiritHash(i + vec2(0.0, 1.0)), spiritHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
`;

/** The cloak of flames at its back flows; both passes must bend alike, or the depth pass would cut holes in the colour. */
const FLOW = /* glsl */ `
  #include <skinning_vertex>
  vCloak = smoothstep(-0.5, -0.72, transformed.z);
  float lift = vCloak * clamp((transformed.y + 0.35) * 0.9, 0.0, 1.4);
  transformed.x += (sin(uTime * 2.3 - transformed.y * 5.0) * 0.05 + sin(uTime * 3.7 - transformed.y * 9.0 + transformed.x * 4.0) * 0.025) * lift;
  transformed.y += sin(uTime * 2.9 + transformed.x * 6.0) * 0.045 * lift;
  transformed.z += cos(uTime * 2.0 - transformed.y * 4.0 + transformed.x * 2.0) * 0.05 * lift;
  vBody = transformed;
`;

/** Nothing above the line it has formed up to; the line itself burns. */
const FORMING = /* glsl */ `
  float formLine = mix(${FOOT.toFixed(2)}, ${(TOP + 0.35).toFixed(2)}, uFormed)
    + (spiritNoise(vBody.xy * 7.0 - vec2(0.0, uTime * 1.6)) - 0.5) * 0.3;
  if (vBody.y > formLine) discard;
  // Its lower end has no edge: it thins out into the fire it stands in.
  float root = smoothstep(${FOOT.toFixed(2)}, ${(FOOT + 0.42).toFixed(2)}, vBody.y + (spiritNoise(vBody.xz * 6.0 + uTime) - 0.5) * 0.16);
  float ash = vCloak * smoothstep(0.62, 0.9, spiritNoise(vec2(vBody.x * 5.0, vBody.y * 3.4 - uTime * 1.5)) + max(vBody.y, 0.0) * 0.28);
  if (ash > 0.6 || root < 0.12) discard;
`;

const SHADE = /* glsl */ `
  #include <emissivemap_fragment>
  vec3 painted = diffuseColor.rgb;
  float vein = smoothstep(0.03, 0.4, painted.r - max(painted.g, painted.b) * 1.3);
  float pulse = 0.72 + 0.28 * sin(uTime * 2.1 - vBody.y * 5.0);
  float facing = abs(dot(normalize(vViewPosition), normal));
  float rim = pow(1.0 - facing, 3.0);
  // Lit from below by the fire it rises from: what turns down glows, what turns up stays dark.
  vec3 upInView = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float below = max(-dot(normal, upInView), 0.0) * smoothstep(0.75, -0.6, vBody.y);
  float flow = spiritNoise(vec2(vBody.x * 4.0, vBody.y * 3.0 - uTime * 1.9));
  totalEmissiveRadiance += painted * vein * mix(1.5 * pulse, 0.7 + 1.5 * flow * flow, vCloak) * uHeat;
  totalEmissiveRadiance += vec3(1.0, 0.07, 0.09) * rim * 0.75 * uHeat;
  totalEmissiveRadiance += vec3(0.6, 0.025, 0.03) * below * 0.55 * uHeat;
  // The line it forms along smoulders: embers in it, or a wide bright band would look like molten wax.
  float ember = 0.25 + 0.75 * smoothstep(0.35, 0.8, spiritNoise(vBody.xy * 26.0 - vec2(0.0, uTime * 4.0)));
  totalEmissiveRadiance += vec3(1.5, 0.11, 0.03) * smoothstep(0.055, 0.0, formLine - vBody.y) * ember * step(uFormed, 0.995);
  diffuseColor.rgb = mix(painted * 1.5 + vec3(0.012, 0.007, 0.011), painted * 0.6, vCloak);
  diffuseColor.a *= mix(0.8, 0.5, vCloak) * root + rim * 0.3;
`;

function spliced(material: Material, uniforms: SpiritUniforms, key: string, shade: boolean): void {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `uniform float uTime;\nvarying vec3 vBody;\nvarying float vCloak;\n${shader.vertexShader.replace("#include <skinning_vertex>", FLOW)}`;
    shader.fragmentShader =
      NOISE +
      shader.fragmentShader
        .replace("#include <map_fragment>", `${FORMING}\n#include <map_fragment>`)
        .replace("#include <emissivemap_fragment>", shade ? SHADE : "#include <emissivemap_fragment>");
  };
  material.customProgramCacheKey = () => key;
}

/** Drawn depth first, then colour on the nearest surface only, so the see-through body doesn't wash out its face. */
export function spiritMaterials(source: MeshStandardMaterial, uniforms: SpiritUniforms) {
  const body = source.clone();
  body.transparent = true;
  body.depthWrite = false;
  body.depthFunc = LessEqualDepth;
  body.side = FrontSide;
  body.emissive = new Color("#000000");
  body.emissiveMap = null;
  body.metalness = 0;
  body.roughness = 0.42;
  body.metalnessMap = null;
  body.roughnessMap = null;
  spliced(body, uniforms, "susanooSpirit", true);
  const depth = new MeshBasicMaterial({ colorWrite: false, side: FrontSide });
  spliced(depth, uniforms, "susanooDepth", false);
  return { body, depth };
}
