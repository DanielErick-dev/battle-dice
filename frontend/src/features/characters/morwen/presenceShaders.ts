export const SIGIL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Her circle: thorns turning one way, the moon's phases the other, a web of chords between them. */
export const SIGIL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  varying vec2 vUv;
  const float TAU = 6.28318;
  float line(float d, float width) { return 1.0 - smoothstep(width * 0.35, width, abs(d)); }
  vec2 turned(vec2 p, float a) { return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
  // Distance to a star polygon's nearest chord: corners on radius r, n of them, each joined to the kth next.
  float chords(vec2 p, float n, float k, float r) {
    float inner = r * cos(3.14159 * k / n);
    float a = length(p) > 0.001 ? atan(p.y, p.x) : 0.0;
    float d = 1.0;
    float base = floor(a / TAU * n + 0.5);
    for (float i = -3.0; i <= 3.0; i += 1.0) {
      float at = (base + i + 0.5 * mod(k, 2.0)) * TAU / n;
      d = min(d, abs(dot(p, vec2(cos(at), sin(at))) - inner));
    }
    return d;
  }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    vec2 web = turned(p, uTime * 0.12);
    float star = line(chords(web, 7.0, 3.0, 0.62), 0.014) * step(d, 0.62);
    float rings = line(d - 0.62, 0.014) + line(d - 0.66, 0.008) + line(d - 0.88, 0.016);
    // Eight moons between the rings, waxing and waning round the circle.
    vec2 q = turned(p, -uTime * 0.08);
    float a = d > 0.001 ? atan(q.y, q.x) : 0.0;
    float cell = floor(a / TAU * 8.0 + 0.5);
    float at = cell * TAU / 8.0;
    vec2 m = turned(q, -at) - vec2(0.77, 0.0);
    float phase = mod(cell + 8.0, 8.0) / 8.0 * 2.0 - 1.0;
    float disc = 1.0 - smoothstep(0.048, 0.056, length(m));
    float bite = 1.0 - smoothstep(0.048, 0.056, length(m - vec2(0.0, phase * 0.11)));
    float moons = disc * (1.0 - bite * 0.92) + line(length(m) - 0.056, 0.008);
    float thorn = abs(fract(a / TAU * 28.0 + uTime * 0.05) - 0.5) * 2.0;
    float thorns = step(0.88, d) * (1.0 - smoothstep(0.0, 0.10, d - 0.88 + (1.0 - thorn) * 0.10));
    float pulse = 0.85 + 0.15 * sin(uTime * 2.2 - d * 7.0);
    float light = (star * 0.55 + rings + moons * 0.9 + thorns * 0.7) * pulse + exp(-d * 3.5) * 0.35;
    light *= 1.0 - smoothstep(0.96, 1.0, d);
    vec3 color = mix(vec3(0.85, 0.05, 0.10), vec3(1.0, 0.32, 0.42), rings * 0.5) * light * uPower;
    // Its light goes in the alpha: over the menu's see-through canvas a solid one shows as a black square.
    float shown = min(1.0, max(color.r, max(color.g, color.b)));
    gl_FragColor = vec4(color / max(shown, 0.001), shown);
  }
`;

/** Two wings beating about the body (x = 0), each moth at its own moment. */
export const MOTH_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec2 vWing;
  void main() {
    vWing = position.xz;
    float beat = sin(uTime * 17.0 + float(gl_InstanceID) * 1.9) * 0.95 + 0.25;
    float reach = abs(position.x);
    vec3 flapped = vec3(sign(position.x) * reach * cos(beat), reach * sin(beat), position.z);
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(flapped, 1.0);
  }
`;

export const MOTH_FRAGMENT = /* glsl */ `
  uniform float uGlow;
  varying vec2 vWing;
  void main() {
    vec2 w = vec2(abs(vWing.x), vWing.y);
    // A broad fore wing, a rounder hind wing, a thin body.
    float fore = length((w - vec2(0.52, 0.28)) / vec2(0.52, 0.42)) - 1.0;
    float hind = length((w - vec2(0.36, -0.36)) / vec2(0.36, 0.40)) - 1.0;
    float body = length(w / vec2(0.09, 0.62)) - 1.0;
    float shape = min(min(fore, hind), body);
    if (shape > 0.0) discard;
    float rim = smoothstep(-0.28, 0.0, min(fore, hind));
    float eye = 1.0 - smoothstep(0.10, 0.16, abs(length(w - vec2(0.60, 0.30)) - 0.10));
    vec3 color = mix(vec3(0.30, 0.01, 0.04), vec3(1.0, 0.16, 0.22), rim) + vec3(0.9, 0.35, 0.25) * eye;
    gl_FragColor = vec4(color * uGlow, 1.0);
  }
`;
