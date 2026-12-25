"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, type Mesh, type PlaneGeometry, ShaderMaterial } from "three";
import { useDisposable } from "@/features/characters/shared/disposal";
import { GLSL_NOISE } from "@/features/shared/three/glslNoise";
import { uniform } from "@/features/shared/three/uniform";

/** What the woods fade into: the fog and the foot of the sky. */
export const NIGHT = "#0d1730";

/** A flat backdrop behind the woods, as the camera stays nearly still. */
const SKY = { width: 72, height: 30, z: -19 };

const VERTEX = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uFoot;
varying vec2 vAt;
${GLSL_NOISE}
float fbm(vec2 p) {
  float sum = 0.0;
  float gain = 0.5;
  for (int octave = 0; octave < 5; octave++) {
    sum += gain * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    gain *= 0.5;
  }
  return sum;
}
vec3 stars(vec2 p, float size, float rarity) {
  vec2 cell = floor(p / size);
  float own = hash(cell);
  vec2 at = (vec2(hash(cell + 7.0), hash(cell + 19.0)) - 0.5) * 0.7;
  float d = length(fract(p / size) - 0.5 - at) * size;
  float bright = step(rarity, own) * (0.35 + 0.65 * hash(cell + 31.0));
  float twinkle = 0.75 + 0.25 * sin(uTime * (1.5 + own * 3.0) + own * 80.0);
  vec3 tint = mix(vec3(0.75, 0.84, 1.0), vec3(1.0, 0.85, 0.68), step(0.82, hash(cell + 43.0)));
  return tint * bright * twinkle * exp(-d * d * 2600.0) * 1.5;
}
// A ridge line: its height at x.
float ridge(float x, float seed, float tall, float rough) {
  return tall * (0.45 + 0.75 * fbm(vec2(x * rough + seed, seed))) ;
}
void main() {
  vec2 p = vAt + vec2(0.0, ${(SKY.height / 2 - 3).toFixed(1)});
  float up = clamp(p.y / 20.0, 0.0, 1.0);
  vec3 colour = mix(vec3(0.028, 0.055, 0.14), vec3(0.004, 0.008, 0.03), pow(up, 0.6));
  // The last blue of dusk low down.
  colour += vec3(0.03, 0.065, 0.12) * exp(-p.y * 0.28);

  // The Milky Way, slanting up from the left.
  vec2 band = mat2(0.82, 0.57, -0.57, 0.82) * (p - vec2(-2.0, 9.0));
  float dust = fbm(band * vec2(0.22, 0.5) + 3.0);
  float glow = exp(-pow(band.y + (dust - 0.5) * 3.0, 2.0) * 0.11);
  float lanes = smoothstep(0.42, 0.7, fbm(band * vec2(0.35, 0.9) + 20.0)) * exp(-band.y * band.y * 0.25);
  colour += (vec3(0.05, 0.065, 0.12) * glow + vec3(0.09, 0.07, 0.085) * glow * glow * smoothstep(0.35, 0.8, dust)) * (1.0 - 0.75 * lanes);

  vec3 sky = stars(p, 0.55, 0.62) * 0.55 + stars(p + 9.3, 1.1, 0.6) * 0.9 + stars(p * 0.8 + 31.0, 2.6, 0.7) * 1.8;
  sky += stars(p + 3.1, 0.24, 0.55) * glow * 0.6;
  // Thin cloud, drifting across the stars.
  float veil = smoothstep(0.48, 0.8, fbm(p * vec2(0.09, 0.26) + vec2(uTime * 0.008, 4.0))) * 0.8;
  colour += sky * (1.0 - veil);
  vec2 moon = p - vec2(7.6, 10.2);
  float away = length(moon);
  colour = mix(colour, vec3(0.055, 0.075, 0.13) + vec3(0.3, 0.34, 0.42) * exp(-away * 0.55), veil * 0.7);

  // A gibbous moon with its seas, and its ring of light in the damp air.
  float disc = smoothstep(0.93, 0.89, away);
  vec3 face = vec3(0.95, 0.93, 0.86) * (0.62 + 0.5 * smoothstep(0.3, 0.62, fbm(moon * 1.9 + 12.0)));
  float lit = smoothstep(-0.75, -0.2, dot(normalize(vec3(moon, sqrt(max(0.0, 0.86 - away * away)))), vec3(0.6, 0.25, 0.75)) - 0.25);
  colour = mix(colour, face * (0.06 + lit), disc);
  colour += vec3(0.32, 0.38, 0.5) * (exp(-max(0.0, away - 0.9) * 1.5) * 0.28 + exp(-away * 0.35) * 0.12) * (1.0 - disc);

  // Mountains, rank behind rank, each paler with the air before it; snow catches the moon on the far ones.
  for (int rank = 0; rank < 3; rank++) {
    float near = float(rank);
    float line = ridge(p.x, 11.0 + near * 17.0, 6.2 - near * 1.6, 0.13 + near * 0.05);
    float below = line - p.y;
    vec3 rock = mix(vec3(0.05, 0.085, 0.17), vec3(0.012, 0.022, 0.045), near / 2.0);
    // Spurs running down from the crest, one side of each lit by the moon.
    float spur = p.x * 1.1 + near * 7.0 + (fbm(vec2(p.x * 0.7 + near * 3.0, p.y * 0.55)) - 0.5) * 3.2;
    float side = fbm(vec2(spur + 0.12, p.y * 0.35)) - fbm(vec2(spur - 0.12, p.y * 0.35));
    float moonlit = smoothstep(-0.06, 0.16, side) * smoothstep(3.4, 0.0, below);
    rock += vec3(0.032, 0.045, 0.07) * moonlit * (1.0 - near * 0.4);
    // Mist lying in the valleys.
    rock = mix(rock, vec3(0.05, 0.085, 0.15), smoothstep(line * 0.75, 0.0, p.y) * 0.7);
    colour = mix(colour, rock, smoothstep(0.0, 0.05, below));
  }
  colour = mix(uFoot, colour, smoothstep(-0.6, 2.2, p.y));
  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}
`;

/** The night over the camp: the Milky Way, a moon behind thin cloud, and mountains past the woods. */
export function NightSky() {
  const material = useDisposable(
    useMemo(
      () =>
        new ShaderMaterial({
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
          uniforms: { uTime: { value: 0 }, uFoot: { value: new Color(NIGHT) } },
          depthWrite: false,
          toneMapped: false,
        }),
      [],
    ),
  );
  const mesh = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);
  useFrame(({ clock }) => {
    if (mesh.current) uniform(mesh.current.material, "uTime").value = clock.elapsedTime;
  });
  return (
    <mesh ref={mesh} position={[0, SKY.height / 2 - 3, SKY.z]} material={material} renderOrder={-1}>
      <planeGeometry args={[SKY.width, SKY.height]} />
    </mesh>
  );
}
