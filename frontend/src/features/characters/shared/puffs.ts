import {
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";

const VERTEX = /* glsl */ `
attribute vec4 aAt;
attribute vec2 aLook;
uniform float uLow;
varying float vAbove;
varying vec2 vUv;
varying vec2 vLook;
void main() {
  vUv = position.xy * 2.0;
  vLook = aLook;
  vec4 seen = modelViewMatrix * vec4(aAt.xyz, 1.0);
  seen.xy += position.xy * aAt.w * length(modelMatrix[0].xyz);
  vAbove = (inverse(viewMatrix) * seen).y - (modelMatrix * vec4(aAt.xyz, 1.0)).y + uLow;
  gl_Position = projectionMatrix * seen;
}
`;

/** A ragged ball of smoke, lit from above; its own noise turns slowly, so none is a flat disc. */
const FRAGMENT = /* glsl */ `
uniform vec3 uLit, uDark;
uniform float uTime, uLow;
varying float vAbove;
varying vec2 vUv;
varying vec2 vLook;
${GLSL_NOISE}
void main() {
  float seed = vLook.y * 37.0;
  float turn = seed + uTime * (fract(seed) - 0.5) * 0.7;
  mat2 spin = mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
  vec2 p = spin * vUv;
  float rough = noise(p * 2.1 + seed) * 0.62 + noise(p * 4.7 - seed + uTime * 0.25) * 0.38;
  float body = smoothstep(1.0, 0.15, length(vUv) + (rough - 0.5) * 0.9);
  float light = clamp(0.35 + vUv.y * 0.4 + (rough - 0.5) * 1.3, 0.0, 1.0);
  // Lying on the ground, it thins out towards it rather than being cut by it.
  float off = uLow > 0.0 ? smoothstep(0.0, uLow * 1.6, vAbove) : 1.0;
  gl_FragColor = vec4(mix(uDark, uLit, light), body * body * vLook.x * off);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** A pool of smoke puffs drawn in one call: place each with `set`, then `commit` once a frame. */
export class Puffs {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly at: InstancedBufferAttribute;
  private readonly look: InstancedBufferAttribute;

  constructor(
    readonly count: number,
    lit: Color,
    dark: Color,
    /** How far over the ground their middles are, for big ones that reach down to it. */
    low = 0,
  ) {
    const geometry = new InstancedBufferGeometry();
    const plane = new PlaneGeometry(1, 1);
    geometry.setIndex(plane.getIndex());
    geometry.setAttribute("position", plane.getAttribute("position"));
    this.at = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage);
    this.look = new InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(DynamicDrawUsage);
    geometry.setAttribute("aAt", this.at);
    geometry.setAttribute("aLook", this.look);
    geometry.instanceCount = count;
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { uLit: { value: lit }, uDark: { value: dark }, uTime: { value: 0 }, uLow: { value: low } },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
  }

  /** `alpha` 0 hides it. */
  set(index: number, x: number, y: number, z: number, size: number, alpha: number): void {
    this.at.setXYZW(index, x, y, z, alpha > 0.003 ? size : 0);
    this.look.setXY(index, alpha, ((index * 0.618034) % 1) + 0.01);
  }

  commit(now: number): void {
    this.mesh.material.uniforms.uTime!.value = now;
    this.at.needsUpdate = true;
    this.look.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
