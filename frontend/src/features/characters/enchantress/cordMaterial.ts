import {
  AdditiveBlending,
  Color,
  MeshStandardMaterial,
  ShaderMaterial,
  type IUniform,
  type WebGLProgramParametersWithUniforms,
} from "three";

/** What both of the cord's materials read, shared so one write moves them together. */
export interface CordUniforms {
  uTime: IUniform<number>;
  uTension: IUniform<number>;
  [name: string]: IUniform;
}

export function cordUniforms(): CordUniforms {
  return { uTime: { value: 0 }, uTension: { value: 0 } };
}

/** Light running from her hand into the charmed one, quicker and closer together when she pulls. */
const PULSE = /* glsl */ `
uniform float uTime;
uniform float uTension;
varying float vLength;
varying float vRound;
float cordPulse() {
  float beat = fract(vLength * 0.42 - uTime * mix(0.35, 1.5, uTension));
  float slow = smoothstep(0.45, 0.85, beat) * (1.0 - smoothstep(0.85, 1.0, beat));
  float shimmer = 0.5 + 0.5 * sin(vLength * 9.0 - uTime * 7.0);
  return slow * mix(0.7, 1.5, uTension) + shimmer * 0.25 * uTension;
}
`;

const VERTEX_HEAD = /* glsl */ `
attribute float aLength;
attribute float aRound;
varying float vLength;
varying float vRound;
`;

const STRANDS = /* glsl */ `
${PULSE}
// Three strands wound round each other: x across a strand (-1 to 1), y which one.
vec2 cordStrand() {
  float wound = (vRound + vLength * 6.0) * 3.0;
  return vec2(fract(wound) * 2.0 - 1.0, mod(floor(wound), 3.0));
}
`;

const COLOUR = /* glsl */ `
vec2 strand = cordStrand();
float groove = 1.0 - strand.x * strand.x;
{
  // Dark silk, its threads running slightly across the winding, with one fine gold thread laid along a strand.
  float silk = 0.5 + 0.5 * sin(strand.x * 13.0 + vLength * 60.0);
  float gold = step(1.5, strand.y) * (1.0 - smoothstep(0.1, 0.2, abs(strand.x - 0.25)));
  vec3 dye = vec3(0.24, 0.006, 0.022) * (0.75 + 0.22 * strand.y) * (0.65 + 0.6 * silk);
  diffuseColor.rgb = mix(dye, vec3(0.62, 0.3, 0.07), gold) * mix(0.12, 1.0, smoothstep(0.0, 0.7, groove));
}
`;

const RELIEF = /* glsl */ `
{
  // Each strand is round of its own: its flanks lean away across the winding, which runs at 45 degrees.
  vec3 seen = -vViewPosition;
  vec3 along = cross(dFdy(seen), normal) * dFdx(vLength) + cross(normal, dFdx(seen)) * dFdy(vLength);
  along /= max(length(along), 1e-9);
  normal = normalize(normal + (along + cross(along, normal)) * strand.x * 0.7);
}
`;

const GLOW = /* glsl */ `
{
  float pulse = cordPulse();
  // Caught between the strands, so the light seems to come from inside.
  float inside = 1.0 - smoothstep(0.0, 0.55, groove);
  float rim = pow(max(1.0 - abs(dot(normal, normalize(vViewPosition))), 0.0), 3.0);
  totalEmissiveRadiance += vec3(1.6, 0.05, 0.13) * (inside * (0.3 + pulse * 2.0 + uTension * 0.5) + pulse * 0.3 + rim * 0.12);
}
`;

/** Wound silk, crimson with a gold strand, lit by the scene; the spell shows between the strands. */
export function cordMaterial(uniforms: CordUniforms): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.42, metalness: 0.08 });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX_HEAD}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLength = aLength;\nvRound = aRound;");
    const after = (step: string, added: string) => {
      shader.fragmentShader = shader.fragmentShader.replace(`#include <${step}>`, `#include <${step}>\n${added}`);
    };
    after("common", STRANDS);
    after("map_fragment", COLOUR);
    after("normal_fragment_maps", RELIEF);
    after("emissivemap_fragment", GLOW);
  };
  material.customProgramCacheKey = () => "charmCord";
  return material;
}

/** How far the aura stands off the cord, in world units. */
const AURA_REACH = 0.1;

/** A soft crimson aura round the cord: the same mesh grown along its normals, brightest through its middle. */
export function auraMaterial(uniforms: CordUniforms): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...uniforms, uColor: { value: new Color("#e11d48").multiplyScalar(1.5) } },
    vertexShader: /* glsl */ `
      ${VERTEX_HEAD}
      varying vec3 vNormalView;
      varying vec3 vToEye;
      void main() {
        vLength = aLength;
        vRound = aRound;
        vec4 seen = modelViewMatrix * vec4(position + normal * ${AURA_REACH.toFixed(3)}, 1.0);
        vNormalView = normalMatrix * normal;
        vToEye = -seen.xyz;
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec3 vNormalView;
      varying vec3 vToEye;
      ${PULSE}
      void main() {
        float facing = max(dot(normalize(vNormalView), normalize(vToEye)), 0.0);
        float strength = facing * facing * facing * (0.08 + 0.16 * uTension + 0.4 * cordPulse());
        gl_FragColor = vec4(uColor * strength, strength);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
}

/** Sparks round the cord: soft points, each as bright as its `aGlow`. */
export function sparkMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uColor: { value: new Color("#ff8fa3").multiplyScalar(1.9) } },
    vertexShader: /* glsl */ `
      attribute float aGlow;
      varying float vGlow;
      void main() {
        vGlow = aGlow;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = min(26.0, (60.0 + 70.0 * aGlow) / -seen.z);
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vGlow;
      void main() {
        float off = length(gl_PointCoord - 0.5) * 2.0;
        float light = pow(max(0.0, 1.0 - off), 2.2) * vGlow;
        gl_FragColor = vec4(uColor * light, light);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
}
