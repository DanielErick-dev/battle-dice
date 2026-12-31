import {
  AdditiveBlending,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
  ShaderMaterial,
  Sphere,
  Vector3,
} from "three";
import { uniform } from "@/features/shared/three/uniform";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";

/** Noise shared by the flame and its embers. */
const NOISE = /* glsl */ `
${GLSL_NOISE}
  float fbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      sum += amp * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return sum;
  }
`;

const FLAME_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uGlow;
  uniform float uLean;
  uniform float uStretch;
  #ifdef MANY
    attribute vec3 aFoot;
    attribute vec3 aFlame;
  #endif
  varying vec2 vUv;
  varying float vTime;
  varying float vGlow;
  void main() {
    vUv = uv;
    vTime = uTime;
    vGlow = uGlow;
    #ifdef MANY
      vTime += aFlame.y * SEED_SECONDS;
      vGlow *= aFlame.z;
    #endif
    vec3 p = position;
    // The tip bends most: it trails behind when the hand moves and sways on its own.
    float bend = pow(uv.y, 1.6);
    p.x += (uLean + sin(vTime * 2.7) * 0.03 + sin(vTime * 4.3) * 0.02) * bend;
    p.y *= 1.0 + uStretch;
    #ifdef MANY
      vec3 foot = (modelMatrix * vec4(aFoot, 1.0)).xyz;
      vec2 facing = normalize(cameraPosition.xz - foot.xz);
      foot.xz += vec2(facing.y, -facing.x) * p.x * aFlame.x * length(modelMatrix[0].xyz);
      foot.y += p.y * aFlame.x * length(modelMatrix[1].xyz);
      gl_Position = projectionMatrix * viewMatrix * vec4(foot, 1.0);
    #else
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    #endif
  }
`;

const FLAME_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying float vTime;
  varying float vGlow;
  ${NOISE}
  void main() {
    vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float slow = fbm(vec2(p.x * 1.8, p.y * 2.2 - vTime * 1.9));
    float fast = fbm(vec2(p.x * 3.6 + 4.0, p.y * 4.6 - vTime * 3.3));
    // Turbulence grows with height, so the base holds still and the tongues lick about.
    float x = p.x + ((slow - 0.5) * 0.7 + (fast - 0.5) * 0.35) * p.y;
    float width = 0.58 * pow(max(1.0 - p.y, 0.0), 0.85) * smoothstep(0.0, 0.16, p.y + 0.03);
    float body = 1.0 - smoothstep(width * 0.45, width, abs(x));
    // Tongues tear loose near the top instead of the flame ending in a clean point.
    float torn = smoothstep(0.3, 0.7, fast + (1.0 - p.y) * 0.75 - 0.15);
    float shape = body * torn;
    float heat = shape * (1.05 - p.y * 0.9) * (1.0 - 0.55 * abs(x) / max(width, 0.001));

    vec3 color = vec3(0.45, 0.03, 0.0);
    color = mix(color, vec3(1.0, 0.28, 0.02), smoothstep(0.08, 0.35, heat));
    color = mix(color, vec3(1.0, 0.72, 0.22), smoothstep(0.35, 0.65, heat));
    color = mix(color, vec3(1.0, 0.95, 0.82), smoothstep(0.7, 0.95, heat));
    float alpha = smoothstep(0.02, 0.22, heat);
    // Only the white core crosses bloom's 1.0, so it glows without swallowing the figure.
    gl_FragColor = vec4(color * alpha * vGlow * (0.85 + heat * 0.4), alpha);
  }
`;

/** A camera-facing flame card, 1 wide and FLAME_ASPECT tall with its foot at the origin: a live fire, not a sprite. */
const FLAME_ASPECT = 1.7;

/** How far apart in time each step of seed sets two flames, so neighbours never lick in step. */
export const SEED_SECONDS = 17.3;

/** One flame of many: its foot, how wide it burns, and how bright. */
export interface Flame {
  at: readonly [number, number, number];
  width: number;
  seed: number;
  glow?: number;
}

/** Every flame of a place in one geometry, for `createFlameMaterial(true)`. */
export function createFlames(flames: readonly Flame[]): InstancedBufferGeometry {
  const card = createFlameGeometry();
  const geometry = new InstancedBufferGeometry();
  geometry.index = card.index;
  geometry.setAttribute("position", card.getAttribute("position"));
  geometry.setAttribute("uv", card.getAttribute("uv"));
  const feet = new Float32Array(flames.flatMap(({ at }) => [...at]));
  const each = new Float32Array(flames.flatMap(({ width, seed, glow = 1 }) => [width, seed, glow]));
  geometry.setAttribute("aFoot", new InstancedBufferAttribute(feet, 3));
  geometry.setAttribute("aFlame", new InstancedBufferAttribute(each, 3));
  geometry.instanceCount = flames.length;
  const reach = Math.max(0, ...flames.map(({ at, width }) => Math.hypot(...at) + width * (FLAME_ASPECT + 1)));
  geometry.boundingSphere = new Sphere(new Vector3(), reach);
  return geometry;
}

export function createFlameGeometry(): PlaneGeometry {
  const geometry = new PlaneGeometry(1, FLAME_ASPECT, 8, 16);
  geometry.translate(0, FLAME_ASPECT / 2, 0);
  return geometry;
}

/** `many` draws every flame of createFlames, each turned to the camera, instead of a single card. */
export function createFlameMaterial(many = false): ShaderMaterial {
  return new ShaderMaterial({
    defines: many ? { MANY: "", SEED_SECONDS: SEED_SECONDS.toFixed(1) } : {},
    vertexShader: FLAME_VERTEX,
    fragmentShader: FLAME_FRAGMENT,
    uniforms: { uTime: { value: 0 }, uLean: { value: 0 }, uStretch: { value: 0 }, uGlow: { value: 1 } },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  });
}

const EMBER_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uLean;
  uniform float uSize;
  attribute float aSeed;
  varying float vLife;
  void main() {
    float life = fract(uTime * (0.45 + aSeed * 0.35) + aSeed * 7.0);
    vLife = life;
    vec3 p = vec3(
      (aSeed - 0.5) * 0.35 + sin(uTime * 3.0 + aSeed * 20.0) * 0.08 * life + uLean * life * 1.4,
      0.4 + life * 1.6,
      cos(uTime * 2.0 + aSeed * 11.0) * 0.08 * life
    );
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * (1.0 - life * 0.6) / -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

const EMBER_FRAGMENT = /* glsl */ `
  varying float vLife;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float dot = smoothstep(0.5, 0.1, d);
    // Each spark flares as it leaves the flame and dies out cooling to red.
    float fade = smoothstep(0.0, 0.1, vLife) * (1.0 - smoothstep(0.55, 1.0, vLife));
    vec3 color = mix(vec3(1.0, 0.75, 0.3), vec3(0.9, 0.15, 0.0), vLife);
    gl_FragColor = vec4(color * dot * fade, dot * fade);
  }
`;

export function createEmberMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: EMBER_VERTEX,
    fragmentShader: EMBER_FRAGMENT,
    uniforms: { uTime: { value: 0 }, uLean: { value: 0 }, uSize: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

/** Writes the frame's values into a flame or ember material's uniforms. */
export function setUniforms(material: ShaderMaterial, values: Record<string, number>): void {
  for (const [name, value] of Object.entries(values)) uniform(material, name).value = value;
}
