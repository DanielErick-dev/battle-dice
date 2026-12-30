/** Where the loading film is shot: a plain at sunset, its grass, its sky and the dust runners kick up. */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, NormalBlending, ShaderMaterial } from "three";
import { Turf } from "@/features/online/camp/Turf";
import { groundPhoto } from "@/features/match/scene/environment/island/groundTextures";
import { WindDriver } from "@/features/match/scene/environment/shared/wind";
import { uniform } from "@/features/shared/three/uniform";
import { seededRandom } from "@/game/domain/core/random";

export const HAZE = "#c98a5c";
/** Low behind the runners, so everyone is rimmed with light. */
export const SUN = [-9, 4.2, -22] as const;

export function tick(material: ShaderMaterial, time: number) {
  uniform(material, "uTime").value = time;
}

export const FBM = /* glsl */ `
// Not the usual sine hash: this far from zero it showed seams across the sky.
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, g = 0.5; for (int i = 0; i < 6; i++) { s += g * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; g *= 0.5; } return s; }`;

export function Sky() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: 1,
        depthWrite: false,
        fog: false,
        uniforms: { uTime: { value: 0 }, uHaze: { value: new Color(HAZE) } },
        vertexShader: `varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
        uniform float uTime; uniform vec3 uHaze; varying vec3 vWay; ${FBM}
        void main() {
          vec3 way = normalize(vWay);
          vec3 sun = normalize(vec3(${SUN.join(".0, ").replace("4.2.0", "4.2")}.0));
          float toSun = max(0.0, dot(way, sun));
          float up = max(0.0, way.y);
          vec3 colour = mix(vec3(0.95, 0.42, 0.16), vec3(0.07, 0.12, 0.27), smoothstep(0.0, 0.5, up));
          colour = mix(colour, uHaze * 1.25, exp(-up * 14.0));
          vec2 at = way.xz / (up + 0.09);
          vec2 drift = at * vec2(0.8, 1.5) + uTime * 0.02;
          drift += (vec2(fbm(drift * 1.3 + 7.0), fbm(drift * 1.3 + 19.0)) - 0.5) * 1.6;
          float cloud = smoothstep(0.45, 0.85, fbm(drift));
          float lit = smoothstep(0.35, 0.7, fbm(drift + sun.xz * 0.3));
          vec3 cloudy = mix(vec3(1.5, 0.66, 0.3), vec3(0.16, 0.1, 0.17), lit);
          colour = mix(colour, cloudy, cloud * smoothstep(0.02, 0.18, up));
          colour += vec3(1.6, 0.75, 0.3) * pow(toSun, 9.0) * 0.55 + vec3(3.0, 1.9, 1.0) * pow(toSun, 700.0) * 4.0;
          float turn = atan(way.x, way.z);
          for (int rank = 0; rank < 3; rank++) {
            float r = float(rank);
            float line = (0.17 - r * 0.045) * (0.35 + 0.95 * fbm(vec2(turn * (7.0 + r * 3.0) + r * 9.0 + 40.0, r)));
            vec3 rock = mix(vec3(0.62, 0.34, 0.22), vec3(0.2, 0.12, 0.11), r / 2.0) + vec3(0.5, 0.2, 0.06) * pow(toSun, 6.0);
            colour = mix(colour, rock, smoothstep(0.0, 0.003, line - way.y));
          }
          gl_FragColor = vec4(colour, 1.0);
        }`,
      }),
    [],
  );
  useFrame(({ clock }) => tick(material, clock.elapsedTime));
  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[190, 48, 24]} />
    </mesh>
  );
}

const HALF = { x: 17, z: 24 };

export function Plain() {
  const [colour, relief] = useMemo(
    () =>
      [groundPhoto("/textures/ground/earth.webp", true), groundPhoto("/textures/ground/earth-normal.webp", false)].map(
        (map) => {
          const own = map.clone();
          own.repeat.setScalar(130);
          return own;
        },
      ),
    [],
  );
  const sods = useMemo(() => {
    const random = seededRandom(9);
    return Array.from({ length: 26000 }, () => {
      const [x, z] = [(random() - 0.5) * 2 * HALF.x, (random() - 0.5) * 2 * HALF.z];
      return {
        x,
        y: 0,
        z,
        size: 0.7 + random() * 1.1,
        turn: random() * 6.28,
        tilt: 0,
        color: random() < 0.5 ? "#ffd58a" : "#e8b56a",
      };
    }).filter(({ x, z }) => Math.sin(x * 0.7 + z * 0.23) + Math.sin(z * 0.9 - x * 0.31) > -0.75);
  }, []);
  return (
    <>
      <WindDriver />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[180, 64]} />
        <meshStandardMaterial map={colour} normalMap={relief} color="#d8b48c" roughness={1} />
      </mesh>
      <Turf sods={sods} />
    </>
  );
}

export type Track = (t: number) => readonly [number, number, number];

const PUFFS = 26;
const LIFE = 1.5;

/** Puffs left behind along a runner's track; each frame depends only on the time, so the film can be cut anywhere. */
export function Dust({
  track,
  now,
  from = 0,
  to = 99,
}: {
  track: Track;
  now: () => number;
  from?: number;
  to?: number;
}) {
  const points = useRef<{ geometry: BufferGeometry } | null>(null);
  const [geometry, material] = useMemo(() => {
    const made = new BufferGeometry();
    made.setAttribute("position", new Float32BufferAttribute(new Float32Array(PUFFS * 3), 3));
    made.setAttribute("aAge", new Float32BufferAttribute(new Float32Array(PUFFS), 1));
    return [
      made,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: NormalBlending,
        vertexShader: `attribute float aAge; varying float vAge; void main() { vAge = aAge; vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (0.25 + aAge * 1.25) * 900.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vAge; ${FBM}
        void main() { vec2 p = gl_PointCoord - 0.5; float d = length(p) + (fbm(p * 5.0 + vAge * 3.0) - 0.5) * 0.35;
          float a = smoothstep(0.42, 0.0, d) * (1.0 - vAge) * smoothstep(0.0, 0.08, vAge) * 0.4;
          gl_FragColor = vec4(vec3(1.0, 0.62, 0.36) * 0.75, a); }`,
      }),
    ];
  }, []);
  useFrame(() => {
    const t = now();
    const [at, ages] = [geometry.getAttribute("position"), geometry.getAttribute("aAge")];
    for (let puff = 0; puff < PUFFS; puff++) {
      const age = (t + (puff / PUFFS) * LIFE) % LIFE;
      const born = t - age;
      const [x, y, z] = track(born);
      const seed = Math.sin(Math.round(born * 31) * 12.9 + puff * 7.7);
      const alive = born > from && born < to && y < 0.1;
      at.setXYZ(puff, x + seed * 0.16, alive ? 0.06 + age * 0.38 : -50, z + Math.cos(seed * 40) * 0.16);
      ages.setX(puff, age / LIFE);
    }
    at.needsUpdate = ages.needsUpdate = true;
  });
  return <points ref={points as never} geometry={geometry} material={material} frustumCulled={false} />;
}

/** Sparks and motes hanging in the low light. */
export function Motes() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: { value: 0 } },
        vertexShader: `uniform float uTime; attribute float aSeed; varying float vGlow; void main() {
          vec3 p = position; float t = uTime * (0.3 + aSeed * 0.5) + aSeed * 50.0;
          p += vec3(sin(t) * 0.8 + uTime * 0.7, sin(t * 1.3) * 0.4, cos(t * 0.8) * 0.8);
          p.x = mod(p.x + 17.0, 34.0) - 17.0; vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vGlow = 0.4 + 0.6 * sin(t * 3.0); gl_PointSize = 26.0 * (0.4 + aSeed) / -mv.z; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vGlow; void main() { float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(vec3(2.4, 1.2, 0.45), smoothstep(0.5, 0.0, d) * max(0.0, vGlow)); }`,
      }),
    [],
  );
  const geometry = useMemo(() => {
    const random = seededRandom(21);
    const made = new BufferGeometry();
    made.setAttribute(
      "position",
      new Float32BufferAttribute(
        Array.from({ length: 700 }, () => [(random() - 0.5) * 34, random() * 4, (random() - 0.5) * 44]).flat(),
        3,
      ),
    );
    made.setAttribute(
      "aSeed",
      new Float32BufferAttribute(
        Array.from({ length: 700 }, () => random()),
        1,
      ),
    );
    return made;
  }, []);
  useFrame(({ clock }) => tick(material, clock.elapsedTime));
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
