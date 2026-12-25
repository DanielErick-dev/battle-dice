import { BufferGeometry, Float32BufferAttribute, ShaderMaterial, Color } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { glslValueNoise } from "@/features/shared/three/glslNoise";

/** The hole's mean radius fully open, and how far its cracks run (effect units). */
export const PIT_RADIUS = 0.66;
export const PIT_REACH = 1.25;
/** Crumbs of the floor strewn round it. */
const RUBBLE = 46;

const VERTEX = /* glsl */ `
varying vec3 vSpot;
varying vec3 vEye;
void main() {
  // The disc lies in x-y: seen as the ground, in the pit's own frame.
  vSpot = vec3(position.x, 0.0, -position.y);
  vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vEye = vec3(eye.x, eye.z, -eye.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** A shaft marched into the ground through a flat disc: torn rock walls going down to a boiling floor. */
const FRAGMENT = /* glsl */ `
uniform float uOpen;
uniform float uArm;
uniform float uTime;
varying vec3 vSpot;
varying vec3 vEye;
${glslValueNoise("pit", [83.7, 197.3])}

const float RADIUS = ${PIT_RADIUS.toFixed(2)};
const float REACH = ${PIT_REACH.toFixed(2)};
const float FLOOR_AT = 2.7;

float mouth(vec2 way) {
  // Torn, not round; whole turns, so it closes on itself.
  return RADIUS * uOpen * (0.8 + 0.3 * pitNoise(way * 2.3 + 4.0) + 0.16 * pitNoise(way * 6.1 + 11.0));
}
float wall(vec3 p) {
  float r = length(p.xz);
  vec2 way = p.xz / max(r, 0.001);
  float down = -p.y;
  // Ledges and gullies, and wider below: the ground was undermined.
  float ledges = (pitNoise(vec2(down * 7.0 + pitNoise(way * 3.0) * 2.0, way.x * 1.7 + way.y * 2.3)) - 0.5) * 0.16;
  float gullies = (pitNoise(way * 5.0 + down * 0.8) - 0.5) * 0.18;
  return mouth(way) * (1.0 + 0.16 * down) + (ledges + gullies) * smoothstep(0.0, 0.35, down) - r;
}
vec3 heat(float h) {
  return vec3(2.6, 0.0, 0.0) * smoothstep(0.0, 0.6, h) + vec3(0.0, 1.1, 0.0) * h * h * h + vec3(0.0, 0.0, 0.25) * pow(h, 7.0);
}
float rock(vec2 p) {
  return 0.55 * pitNoise(p * 6.0) + 0.3 * pitNoise(p * 15.0) + 0.15 * pitNoise(p * 41.0);
}

void main() {
  float r = length(vSpot.xz);
  vec2 way = vSpot.xz / max(r, 0.001);
  float edge = mouth(way);
  float flicker = 0.86 + 0.14 * pitNoise(vec2(uTime * 4.0, 1.0));

  if (r < edge) {
    vec3 ray = normalize(vSpot - vEye);
    vec3 p = vSpot;
    bool floorHit = false;
    for (int step_ = 0; step_ < 30; step_++) {
      float room = wall(p);
      if (room < 0.012) break;
      if (p.y < -FLOOR_AT) { floorHit = true; break; }
      p += ray * max(room * 0.75, 0.03) * (0.6 + 0.6 * abs(ray.y));
    }
    float down = clamp(-p.y / FLOOR_AT, 0.0, 1.0);
    vec2 side = vec2(atan(p.z, p.x) * 0.9, p.y * 1.4);
    float grain = rock(side + vec2(0.0, 3.0));
    // Lit from below: hotter the deeper, and the underside of every ledge.
    vec3 lit = vec3(0.02, 0.012, 0.009) * (0.1 + 1.9 * grain * grain) * (1.0 - 0.6 * down);
    lit += vec3(8.0, 0.75, 0.04) * pow(down, 2.3) * (0.1 + 1.8 * grain * grain) * flicker;
    // Lava runs down some of the cracks.
    float seam = abs(pitNoise(vec2(side.x * 4.0, side.y * 1.1 + 2.0)) - 0.5);
    lit += heat((1.0 - smoothstep(0.0, 0.05, seam)) * smoothstep(0.12, 0.6, down) * 0.8);
    if (floorHit || down > 0.98) {
      vec2 q = p.xz * 2.2 + vec2(uTime * 0.12, -uTime * 0.09);
      float boil = pitNoise(q * 1.6 + pitNoise(q * 3.0 + uTime * 0.3) * 1.5);
      lit = heat(0.35 + 0.75 * smoothstep(0.3, 0.75, boil)) * flicker;
    }
    // The arm goes on down into it (the hand itself is cut at the ground).
    if (uArm > 0.0) {
      vec2 from = vSpot.xz - vec2(0.0, -0.46);
      float a = dot(ray.xz, ray.xz);
      float b = dot(from, ray.xz);
      float c = dot(from, from) - 0.085 * uArm;
      float root = b * b - a * c;
      float at = (-b - sqrt(max(root, 0.0))) / max(a, 0.0001);
      if (root > 0.0 && at > 0.0 && vSpot.y + ray.y * at > p.y) {
        vec3 q = vSpot + ray * at;
        vec2 facing = normalize(q.xz - vec2(0.0, -0.46));
        float deep = clamp(-q.y / FLOOR_AT, 0.0, 1.0);
        float sinew = pitNoise(vec2(facing.x * 5.0, q.y * 1.5));
        lit = vec3(0.03, 0.012, 0.008) * (0.4 + sinew) + vec3(6.0, 0.6, 0.04) * pow(deep, 2.2) * (0.3 + 0.7 * sinew);
      }
    }
    // The lip shades what's just under it.
    lit *= 0.55 + 0.45 * smoothstep(0.0, 0.1, edge - r + down * 0.5);
    gl_FragColor = vec4(lit, 1.0);
  } else {
    // Cracks run out from it, open and glowing near the hole, closing as they go.
    float out_ = (r - edge) / max(REACH * uOpen - edge, 0.001);
    float bent = atan(vSpot.z, vSpot.x) + (pitNoise(vSpot.xz * 5.0) - 0.5) * 0.5 + (pitNoise(vSpot.xz * 14.0) - 0.5) * 0.12;
    float ray = abs(fract(bent / 6.2831853 * 11.0) - 0.5) * 2.0;
    float own = pitNoise(vec2(floor(bent / 6.2831853 * 11.0) * 3.7, 2.0));
    float width = (0.16 + 0.1 * own) * max(0.0, 1.0 - out_ / (0.45 + 0.6 * own)) * uOpen;
    float gap = (1.0 - ray) * r * 0.32;
    float crack = 1.0 - smoothstep(width * 0.45, width * 0.6 + 0.004, gap);
    float core = 1.0 - smoothstep(0.0, width * 0.42 + 0.001, gap);
    float scorch = (1.0 - smoothstep(0.0, 0.85, out_)) * (0.4 + 0.5 * rock(vSpot.xz)) * uOpen;
    vec3 colour = mix(vec3(0.02, 0.012, 0.01), heat(core * (0.85 - 0.5 * out_)) * flicker, crack * step(0.001, width));
    float alpha = max(scorch, crack * step(0.001, width));
    gl_FragColor = vec4(colour, alpha * (1.0 - smoothstep(0.85, 1.0, r / REACH)));
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function pitMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uOpen: { value: 0 }, uArm: { value: 0 }, uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
  });
}

/** The floor's broken slabs, heaved up and leaning back from the hole, with the rubble they shed. */
export function pitSlabs(): BufferGeometry {
  const random = seededRandom(23);
  const positions: number[] = [];
  const colors: number[] = [];
  const [stone, burnt, lit] = [new Color("#3b3a33"), new Color("#15100e"), new Color(1.5, 0.36, 0.08)];

  /** A shard of floor: a chipped polygon standing on its own thickness, tipped about its far edge. */
  const shard = (angle: number, near: number, wide: number, deep: number, thick: number, heave: number) => {
    const corners = 5 + Math.floor(random() * 3);
    const rim = Array.from({ length: corners }, (_, corner) => {
      const a = ((corner + (random() - 0.5) * 0.7) / corners) * Math.PI * 2;
      const reach = 0.75 + random() * 0.35;
      return [Math.sin(a) * wide * reach, (Math.cos(a) * 0.5 + 0.5) * deep * (0.85 + random() * 0.3)] as const;
    });
    const roll = (random() - 0.5) * 0.5;
    const place = (side: number, out: number, up: number) => {
      // Hinged at its far edge: the hole's side stands highest.
      const [back, high] = [deep - out, up + side * roll];
      const along = near + deep - back * Math.cos(heave) - high * Math.sin(heave) * 0.6;
      const y = back * Math.sin(heave) + high * Math.cos(heave) - 0.03;
      return [Math.cos(angle) * along - Math.sin(angle) * side, y, Math.sin(angle) * along + Math.cos(angle) * side];
    };
    const shade = 0.6 + random() * 0.7;
    const paint = (colour: Color, dim = 1) =>
      colors.push(colour.r * shade * dim, colour.g * shade * dim, colour.b * shade * dim);
    for (let corner = 0; corner < corners; corner++) {
      const [ax, ao] = rim[corner]!;
      const [bx, bo] = rim[(corner + 1) % corners]!;
      positions.push(...place(0, deep * 0.5, thick * 1.08), ...place(bx, bo, thick), ...place(ax, ao, thick));
      paint(stone, 1.15);
      paint(stone);
      paint(stone);
      positions.push(...place(ax, ao, thick), ...place(bx, bo, thick), ...place(bx, bo, 0), ...place(ax, ao, thick));
      positions.push(...place(bx, bo, 0), ...place(ax, ao, 0));
      // The broken side towards the hole takes the fire's light.
      const inner = (out: number) => (out < deep * 0.45 ? lit : burnt);
      paint(burnt, 1.6);
      paint(burnt, 1.6);
      paint(inner(bo));
      paint(burnt, 1.6);
      paint(inner(bo));
      paint(inner(ao));
    }
  };

  let angle = 0;
  while (angle < Math.PI * 2 - 0.12) {
    const wide = 0.07 + random() ** 1.4 * 0.2;
    const near = PIT_RADIUS * (0.86 + random() * 0.18);
    const half = wide / near;
    angle += half;
    shard(angle, near, wide, 0.16 + random() * 0.26, 0.05 + random() * 0.08, 0.12 + random() ** 1.5 * 0.85);
    angle += half * (0.75 + random() * 0.4);
  }
  for (let crumb = 0; crumb < RUBBLE; crumb++) {
    const size = 0.015 + random() ** 2 * 0.055;
    const out = PIT_RADIUS * (1.05 + random() ** 1.7 * 0.8);
    shard(random() * Math.PI * 2, out, size, size * 1.6, size * (0.7 + random() * 0.6), random() * 0.5);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
