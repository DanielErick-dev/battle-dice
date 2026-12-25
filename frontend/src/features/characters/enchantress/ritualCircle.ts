import { AdditiveBlending, Color, ShaderMaterial } from "three";

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Rings, a hexagram and turning rune ticks from distances to lines, antialiased by their screen size: no texture.
const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uStrength;
  uniform vec3 uColor;
  varying vec2 vUv;
  float line(float d, float width) {
    float aa = fwidth(d);
    return 1.0 - smoothstep(width, width + aa * 1.5, abs(d));
  }
  float side(vec2 p, float angle, float offset) { return dot(p, vec2(cos(angle), sin(angle))) - offset; }
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);
    float rings = line(r - 0.94, 0.008) + line(r - 0.8, 0.005) + line(r - 0.36, 0.005);
    float ticks = line(r - 0.87, 0.04) * step(0.5, fract((a + uTime * 0.25) * 24.0 / 6.2832)) * 0.6;
    float star = 0.0;
    for (int i = 0; i < 6; i++) {
      float angle = float(i) * 1.0472 - uTime * 0.15;
      star += line(side(p, angle, 0.4), 0.005) * step(r, 0.8);
    }
    float shape = clamp(rings + ticks + star, 0.0, 1.0) + smoothstep(1.0, 0.0, r) * 0.12;
    float pulse = 0.8 + 0.2 * sin(uTime * 3.0);
    gl_FragColor = vec4(uColor * shape * pulse, shape * uStrength);
  }
`;

/** Her spells' rune circle, for a plane: `uStrength` lights it, `uTime` turns it. */
export function ritualCircleMaterial(color: Color): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uTime: { value: 0 }, uStrength: { value: 0 }, uColor: { value: color.clone() } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
}
