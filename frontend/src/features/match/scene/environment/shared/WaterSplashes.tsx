"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  type InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  RingGeometry,
  Vector4,
} from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useSpecksGeometry, useSpecksMaterial } from "./specks";
import { splashQueue, SPLASH_SLOTS, splashAge } from "./waterSplash";

/** A splash's rings: how long they live, how wide they grow, and how late the second follows the first. */
const RING = { seconds: 1.1, radius: 2.4, lag: 0.25 };
const RING_COLOR = new Color("#cfe8f0").multiplyScalar(0.7);
/** Droplets thrown up by each splash, how high and how far at its full size. */
const DROPS = 14;
const DROP = { up: 2.2, out: 1.1, seconds: 0.9 };

const ringGeometry = new RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2);
const ringMaterial = new MeshBasicMaterial({
  color: "#ffffff",
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  side: DoubleSide,
});

const DROP_VERTEX = /* glsl */ `
  uniform vec4 uSplashes[${SPLASH_SLOTS}];
  uniform float uAges[${SPLASH_SLOTS}];
  uniform float uLevel;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vFade;
  void main() {
    // position.x holds the splash slot; each droplet flies out and falls back on its own arc.
    int slot = int(position.x + 0.5);
    vec4 splash = uSplashes[slot];
    float t = uAges[slot] / ${DROP.seconds.toFixed(2)};
    float angle = aSeed * 6.2832 * 7.0;
    float speed = 0.5 + fract(aSeed * 13.1) * 0.5;
    vec2 out2 = vec2(cos(angle), sin(angle)) * ${DROP.out.toFixed(2)} * speed * splash.z * t;
    float y = uLevel + (4.0 * t * (1.0 - t)) * ${DROP.up.toFixed(2)} * speed * splash.z;
    vFade = step(0.0, t) * (1.0 - smoothstep(0.7, 1.0, t));
    vec4 mv = viewMatrix * vec4(splash.x + out2.x, y, splash.y + out2.y, 1.0);
    gl_PointSize = max(1.5, 40.0 / -mv.z) * uPixelRatio * vFade;
    gl_Position = projectionMatrix * mv;
  }
`;

const DROP_FRAGMENT = /* glsl */ `
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5 || vFade <= 0.0) discard;
    gl_FragColor = vec4(vec3(0.75, 0.85, 0.9) * (1.0 - d * 1.6), (1.0 - d * 2.0) * vFade);
  }
`;

/** Rings spreading and droplets thrown up wherever something breaks the water (see splashWater): one draw each. */
export function WaterSplashes({ level }: { level: number }) {
  const rings = useRef<InstancedMesh>(null);
  const place = useMemo(() => new Object3D(), []);
  const fade = useMemo(() => new Color(), []);
  const drops = useSpecksGeometry(
    useMemo(() => {
      const positions: number[] = [];
      const seeds: number[] = [];
      for (let slot = 0; slot < SPLASH_SLOTS; slot++) {
        for (let drop = 0; drop < DROPS; drop++) {
          positions.push(slot, 0, 0);
          seeds.push((drop + slot * 0.37) / DROPS);
        }
      }
      return { positions, seeds };
    }, []),
  );
  const dropMaterial = useSpecksMaterial(
    DROP_VERTEX,
    DROP_FRAGMENT,
    {
      uSplashes: { value: Array.from({ length: SPLASH_SLOTS }, () => new Vector4(0, 0, 0, 0)) },
      uAges: { value: new Array<number>(SPLASH_SLOTS).fill(99) },
      uLevel: { value: level },
      uPixelRatio: { value: 1 },
    },
    "glow",
  );
  useEffect(() => () => splashQueue.reset(), []);
  // Hidden and coloured from the start, so the first draw already compiles the tinted program.
  useLayoutEffect(() => {
    const mesh = rings.current;
    if (!mesh) return;
    place.scale.setScalar(0);
    place.updateMatrix();
    for (let index = 0; index < SPLASH_SLOTS * 2; index++) {
      mesh.setMatrixAt(index, place.matrix);
      mesh.setColorAt(index, fade.setScalar(0));
    }
  }, [place, fade]);
  useFrame(({ clock, gl }) => {
    const now = clock.elapsedTime;
    splashQueue.stamp(now);
    const mesh = rings.current;
    const splashes = uniform(dropMaterial, "uSplashes").value as Vector4[];
    const ages = uniform(dropMaterial, "uAges").value as number[];
    uniform(dropMaterial, "uLevel").value = level;
    uniform(dropMaterial, "uPixelRatio").value = gl.getPixelRatio();
    splashQueue.slots.forEach((splash, slot) => {
      const age = splashAge(splash, now);
      splashes[slot]?.set(splash.x, splash.z, splash.size, 0);
      ages[slot] = age;
      if (!mesh) return;
      for (const [ring, lag] of [0, RING.lag].entries()) {
        const share = (age - lag) / RING.seconds;
        const live = share >= 0 && share < 1;
        place.position.set(splash.x, level + 0.04, splash.z);
        place.scale.setScalar(live ? (0.3 + share * RING.radius) * splash.size * (ring === 0 ? 1 : 0.6) : 0);
        place.updateMatrix();
        mesh.setMatrixAt(slot * 2 + ring, place.matrix);
        mesh.setColorAt(slot * 2 + ring, fade.copy(RING_COLOR).multiplyScalar(live ? 1 - share : 0));
      }
    });
    if (mesh) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });
  return (
    <group>
      <instancedMesh
        name="anéis de respingo"
        ref={rings}
        args={[ringGeometry, ringMaterial, SPLASH_SLOTS * 2]}
        frustumCulled={false}
      />
      <points name="gotas de respingo" geometry={drops} material={dropMaterial} frustumCulled={false} />
    </group>
  );
}
