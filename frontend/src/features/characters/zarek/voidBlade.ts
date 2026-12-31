import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, FrontSide, ShaderMaterial } from "three";

/** Blade length, in model units (Meshy figures stand 1.7). */
export const BLADE_LENGTH = 0.85;
/** Shares of the length: where it is widest, just past the hand, and where it starts closing to its point. */
const PROFILE: readonly (readonly [up: number, wide: number])[] = [
  [0, 0.35],
  [0.06, 1],
  [0.3, 0.82],
  [0.72, 0.66],
  [0.88, 0.45],
  [1, 0],
];
const SIDES = 12;

/** A blade up +Y, `half` wide and `flat` times as thick; uv.y runs from the hand to the point. */
export function bladeShape(half: number, flat: number): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const faces: number[] = [];
  PROFILE.forEach(([up, wide]) => {
    for (let side = 0; side <= SIDES; side++) {
      const angle = (side / SIDES) * Math.PI * 2;
      const [x, z] = [Math.cos(angle), Math.sin(angle)];
      positions.push(x * half * wide, up * BLADE_LENGTH, z * half * wide * flat);
      const long = Math.hypot(x * flat, z);
      normals.push((x * flat) / long, 0, z / long);
      uvs.push(side / SIDES, up);
    }
  });
  for (let ring = 0; ring < PROFILE.length - 1; ring++) {
    for (let side = 0; side < SIDES; side++) {
      const here = ring * (SIDES + 1) + side;
      const above = here + SIDES + 1;
      faces.push(here, above, here + 1, here + 1, above, above + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(faces);
  return geometry;
}

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalSeen, vSeen;
  void main() {
    vUv = uv;
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    vNormalSeen = normalMatrix * normal;
    vSeen = -seen.xyz;
    gl_Position = projectionMatrix * seen;
  }
`;

/** Both layers share the light running up the blade. */
const HEAD = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime, uStrength;
  varying vec2 vUv;
  varying vec3 vNormalSeen, vSeen;
  float facing() { return clamp(abs(dot(normalize(vNormalSeen), normalize(vSeen))), 0.0, 1.0); }
  float runner() {
    float wave = sin(vUv.y * 21.0 - uTime * 9.0) * sin(vUv.y * 8.0 - uTime * 5.3 + 1.7);
    return 0.75 + 0.35 * wave;
  }
`;

const CORE = /* glsl */ `
  ${HEAD}
  void main() {
    float edge = pow(1.0 - facing(), 1.6);
    float point = smoothstep(0.7, 1.0, vUv.y);
    vec3 colour = vec3(0.012, 0.004, 0.03) + uColor * (edge * 1.6 + point * 0.8) * runner();
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }
`;

const HALO = /* glsl */ `
  ${HEAD}
  void main() {
    float soft = pow(facing(), 3.0);
    float ends = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.8, 1.0, vUv.y));
    gl_FragColor = vec4(uColor * soft * ends * runner() * 0.55 * uStrength, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The blade and the light round it; they share their uniforms, so writing to one moves both. */
export function bladeMaterials(color: Color) {
  const uniforms = { uColor: { value: color }, uTime: { value: 0 }, uStrength: { value: 0 } };
  const core = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: CORE, toneMapped: false });
  const halo = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: HALO,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    side: FrontSide,
    blending: AdditiveBlending,
  });
  return { core, halo };
}
