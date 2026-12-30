/** Where the race is shot: dunes under a huge ringed planet, ruins in the sand and Zarek's citadel on the horizon. */
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import {
  Box3,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type Object3D,
} from "three";
import { groundPhoto } from "@/features/match/scene/environment/island/groundTextures";
import { seededRandom } from "@/game/domain/core/random";
import { FBM, tick } from "./set";

export const DESERT_HAZE = "#a65f3c";
/** The planet hangs right behind the runners, the sun beside it. */
export const DESERT_SUN = [-12, 6, -20] as const;

const smooth = (from: number, to: number, x: number) => {
  const s = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return s * s * (3 - 2 * s);
};

/** Flat where they run, dunes with one steep side all around. */
function duneHeight(x: number, z: number): number {
  const wander = Math.sin(x * 0.021 + 1.3) * 9 + Math.sin(z * 0.017) * 7;
  const wave = ((((z + wander + x * 0.35) / 34) % 1) + 1) % 1;
  const crest = wave < 0.72 ? smooth(0, 0.72, wave) : 1 - smooth(0.72, 1, wave);
  const swell = Math.sin(x * 0.05 + z * 0.03) * 0.5 + 0.5;
  return Math.max(smooth(24, 75, Math.abs(z)), smooth(48, 95, Math.abs(x))) * (crest * 5.5 + swell * 4);
}

export function DesertSky() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        side: 1,
        depthWrite: false,
        fog: false,
        uniforms: { uTime: { value: 0 }, uHaze: { value: new Color(DESERT_HAZE) } },
        vertexShader: `varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
        uniform float uTime; uniform vec3 uHaze; varying vec3 vWay; ${FBM}
        void main() {
          vec3 way = normalize(vWay);
          float up = max(0.0, way.y);
          vec3 sun = normalize(vec3(-0.52, 0.16, -0.84));
          vec3 colour = mix(vec3(0.9, 0.36, 0.2), vec3(0.045, 0.1, 0.2), smoothstep(0.0, 0.62, up));
          colour = mix(colour, uHaze * 1.15, exp(-up * 9.0));
          vec2 starAt = vec2(atan(way.x, way.z) * 300.0, way.y * 420.0);
          float star = step(0.992, hash(floor(starAt))) * smoothstep(0.45, 0.0, length(fract(starAt) - 0.5));
          colour += star * vec3(0.9, 0.95, 1.2) * smoothstep(0.22, 0.6, up);

          vec3 centre = normalize(vec3(0.1, 0.2, -1.0));
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), centre));
          vec3 above = cross(centre, right);
          vec2 disc = vec2(dot(way, right), dot(way, above)) / 0.19;
          float front = step(0.0, dot(way, centre));
          float r = length(disc);
          float ball = smoothstep(1.0, 0.985, r) * front;
          vec3 normal = vec3(disc, sqrt(max(0.0, 1.0 - r * r)));
          vec2 tilted = mat2(0.93, 0.36, -0.36, 0.93) * disc;
          float bands = fbm(vec2(tilted.x * 1.4 + 3.0, tilted.y * 7.0 + fbm(tilted * 3.0) * 1.3));
          vec3 planet = mix(vec3(0.85, 0.42, 0.3), vec3(1.25, 0.95, 0.72), bands);
          // Lit from the right side of the sky: the sun is on the left of the frame, and right points left here.
          planet *= 0.22 + 0.95 * smoothstep(-0.25, 0.9, dot(normal, normalize(vec3(0.75, 0.25, 0.55))));
          float ringR = length(vec2(tilted.x, tilted.y / 0.2));
          float ring = smoothstep(1.3, 1.36, ringR) * smoothstep(2.15, 2.05, ringR) * front;
          ring *= 0.35 + 0.65 * smoothstep(0.3, 0.6, noise(vec2(ringR * 26.0, 2.0)));
          colour = mix(colour, planet, ball * 0.94);
          colour = mix(colour, vec3(1.2, 0.86, 0.62), ring * 0.6 * (1.0 - ball * step(0.0, tilted.y)));
          colour += vec3(1.0, 0.5, 0.3) * 0.18 * front * exp(-max(0.0, r - 1.0) * 5.0) * (1.0 - ball);

          vec2 at = way.xz / (up + 0.12) * vec2(0.5, 1.6) + uTime * 0.015;
          float cloud = smoothstep(0.52, 0.86, fbm(at + fbm(at * 1.7) * 0.8));
          colour = mix(colour, vec3(1.25, 0.58, 0.36), cloud * 0.55 * smoothstep(0.02, 0.12, up) * (1.0 - smoothstep(0.3, 0.7, up)));
          // Deepened before the sun goes in, so it alone is allowed to glow.
          colour = pow(max(colour, 0.0), vec3(1.55)) * 0.62;
          float toSun = max(0.0, dot(way, sun));
          colour += vec3(1.0, 0.36, 0.1) * pow(toSun, 14.0) * 0.28 + vec3(2.2, 1.25, 0.55) * pow(toSun, 1600.0);
          colour = mix(colour, uHaze * 1.1, exp(-up * 26.0) * 0.85);
          gl_FragColor = vec4(colour, 1.0);
        }`,
      }),
    [],
  );
  useFrame(({ clock }) => tick(material, clock.elapsedTime));
  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[260, 48, 24]} />
    </mesh>
  );
}

export function Dunes() {
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(420, 420, 420, 420).rotateX(-Math.PI / 2);
    const at = plane.getAttribute("position");
    for (let index = 0; index < at.count; index++) at.setY(index, duneHeight(at.getX(index), at.getZ(index)));
    plane.computeVertexNormals();
    return plane;
  }, []);
  const [colour, relief] = useMemo(
    () =>
      [groundPhoto("/textures/ground/sand.webp", true), groundPhoto("/textures/ground/sand-normal.webp", false)].map(
        (map) => {
          const own = map.clone();
          own.repeat.setScalar(120);
          return own;
        },
      ),
    [],
  );
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial map={colour} normalMap={relief} color="#c98f62" roughness={0.95} />
    </mesh>
  );
}

const GRAINS = 2600;

/** Sand blown low over the ground, in streaks along the wind. */
export function BlownSand() {
  const [geometry, material] = useMemo(() => {
    const random = seededRandom(31);
    const made = new BufferGeometry();
    const spots = Array.from({ length: GRAINS }, () => [
      (random() - 0.5) * 50,
      random() ** 2.4 * 1.6,
      (random() - 0.5) * 60,
    ]);
    made.setAttribute("position", new Float32BufferAttribute(spots.flat(), 3));
    return [
      made,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 } },
        vertexShader: `uniform float uTime; varying float vFade; void main() { vec3 p = position;
          p.x = mod(p.x + uTime * (5.0 + position.y * 3.0) + 25.0, 50.0) - 25.0; p.y += sin(p.x * 0.8 + p.z) * 0.08 + 0.05;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vFade = smoothstep(0.6, 2.5, -mv.z) * smoothstep(40.0, 15.0, -mv.z);
          gl_PointSize = min(120.0, 130.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vFade; void main() { vec2 p = gl_PointCoord - 0.5;
          float a = smoothstep(0.022, 0.0, abs(p.y)) * smoothstep(0.5, 0.1, abs(p.x));
          gl_FragColor = vec4(1.0, 0.72, 0.48, a * 0.26 * vFade); }`,
      }),
    ];
  }, []);
  useFrame(({ clock }) => tick(material, clock.elapsedTime));
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

interface PropProps {
  url: string;
  /** Metres from its feet to its top, before it's tipped over. */
  height: number;
  position: readonly [number, number, number];
  rotation?: readonly [number, number, number];
}

/** One of the game's props, resting on its feet at `position`. */
export function Prop({ url, height, position, rotation = [0, 0, 0] }: PropProps) {
  const { scene } = useGLTF(url);
  const [model, scale, feet] = useMemo(() => {
    const own: Object3D = scene.clone();
    own.traverse((node) => {
      if (node instanceof Mesh) node.castShadow = node.receiveShadow = true;
    });
    const box = new Box3().setFromObject(own);
    const middle = box.getCenter(new Vector3());
    return [own, height / (box.max.y - box.min.y), [-middle.x, -box.min.y, -middle.z] as const];
  }, [scene, height]);
  return (
    <group position={[...position]} rotation={[...rotation]} scale={scale}>
      <primitive object={model} position={[...feet]} />
    </group>
  );
}
