"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SphereGeometry,
  Vector3,
  type Group,
  type PointLight,
  type Texture,
} from "three";
import { useCanvasTexture, type CanvasLook } from "@/features/shared/three/canvasTexture";
import { useDisposables } from "@/features/characters/shared/disposal";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { useRoom } from "../kit/worn";
import { girthAt, SERPENT_LENGTH, snoutAt, wayAt } from "./ouroboros";

const RINGS = 150;
const SIDES = 12;

/** Overlapping scales as heights: each a rounded shield, bright in the middle and dark in the seams. */
const SCALES: CanvasLook = {
  size: 128,
  tile: true,
  linear: true,
  draw: (context, size) => {
    context.fillStyle = "#1c1c1c";
    context.fillRect(0, 0, size, size);
    const half = size / 2;
    // Drawn from the tail up, each row over the one behind, and over the edges so it tiles.
    for (let row = 3; row >= -1; row--)
      for (let column = -1; column < 3; column++) {
        const [x, y] = [(column + (row % 2 ? 0.5 : 0)) * half + half / 2, row * half];
        const shield = context.createRadialGradient(x, y, 2, x, y, half * 0.72);
        shield.addColorStop(0, "#ffffff");
        shield.addColorStop(0.7, "#9a9a9a");
        shield.addColorStop(1, "#141414");
        context.fillStyle = shield;
        context.beginPath();
        context.ellipse(x, y, half * 0.56, half * 0.72, 0, 0, Math.PI * 2);
        context.fill();
      }
  },
};

/** A serpent of living brew: it climbs out of the cauldron as she pours, and closes a ring behind her, tail in jaws. */
export function Ouroboros({ struck }: { struck: Struck }) {
  const scales = useCanvasTexture(SCALES);
  const room = useRoom();
  const skin = useMemo(() => serpentSkin(scales, room), [scales, room]);
  const eye = useMemo(() => new MeshBasicMaterial({ color: "#ffd84a", toneMapped: false }), []);
  const parts = useMemo(() => ({ body: serpentBody(), ...serpentHead() }), []);
  useDisposables(skin);
  useDisposables(eye);
  useDisposables(parts);
  const head = useRef<Group>(null);
  const jaw = useRef<Group>(null);
  const light = useRef<PointLight>(null);

  useFrame(({ clock }) => {
    if (!head.current || !jaw.current) return;
    const t = clock.elapsedTime;
    const since = struck();
    const snout = snoutAt(since);
    layAlong(parts.body, snout, t);
    const at = wayAt(snout, t);
    const [backX, backY] = wayAt(snout - 0.05, t);
    head.current.visible = since !== null && snout > 0;
    head.current.position.set(...at);
    head.current.rotation.z = Math.atan2(at[1] - backY, at[0] - backX);
    jaw.current.rotation.z = -0.42 - 0.07 * Math.sin(t * 1.3);
    if (light.current) {
      light.current.position.set(at[0], at[1], at[2] + 0.35);
      light.current.intensity = since === null ? 0 : 0.5 + 5 * Math.exp(-since * 0.9);
    }
  });

  return (
    <>
      <mesh geometry={parts.body} material={skin} frustumCulled={false} castShadow />
      <group ref={head} visible={false}>
        <mesh geometry={parts.skull} material={skin} castShadow />
        <group ref={jaw} position={[-0.02, 0.012, 0]}>
          <mesh geometry={parts.jaw} material={skin} />
        </group>
        <mesh geometry={parts.eyes} material={eye} />
      </group>
      <pointLight ref={light} color="#3dff9a" distance={2.4} decay={2} />
    </>
  );
}

function serpentBody(): BufferGeometry {
  const count = (RINGS + 1) * (SIDES + 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(count * 3), 3));
  const uv = new Float32Array(count * 2);
  const triangles: number[] = [];
  for (let ring = 0; ring <= RINGS; ring++)
    for (let side = 0; side <= SIDES; side++) {
      const index = ring * (SIDES + 1) + side;
      uv.set([(side / SIDES) * 5, (ring / RINGS) * 80], index * 2);
      if (ring === RINGS || side === SIDES) continue;
      const below = index + SIDES + 1;
      triangles.push(index, index + 1, below, index + 1, below + 1, below);
    }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(triangles);
  return geometry;
}

const heading = new Vector3();
const across = new Vector3();
const over = new Vector3();
const normal = new Vector3();
const FACING = new Vector3(0, 0, 1);

/** Lays the body's rings along its way, from the snout back; what hasn't left the cauldron stays shut in a point. */
function layAlong(body: BufferGeometry, snout: number, t: number) {
  const [position, normals] = [body.getAttribute("position"), body.getAttribute("normal")];
  for (let ring = 0; ring <= RINGS; ring++) {
    const share = ring / RINGS;
    const along = snout - share * SERPENT_LENGTH;
    const [x, y, z] = wayAt(along, t);
    const [aheadX, aheadY, aheadZ] = wayAt(along + 0.02, t);
    heading.set(aheadX - x, aheadY - y, aheadZ - z);
    if (heading.lengthSq() < 1e-10) heading.set(0, 1, 0);
    across.crossVectors(FACING, heading).normalize();
    over.crossVectors(heading, across).normalize();
    const girth = along < 0 ? 0 : girthAt(share);
    for (let side = 0; side <= SIDES; side++) {
      const angle = (side / SIDES) * Math.PI * 2;
      const index = ring * (SIDES + 1) + side;
      normal.copy(across).multiplyScalar(Math.cos(angle)).addScaledVector(over, Math.sin(angle));
      normals.setXYZ(index, normal.x, normal.y, normal.z);
      position.setXYZ(index, x + normal.x * girth, y + normal.y * girth, z + normal.z * girth);
    }
  }
  position.needsUpdate = true;
  normals.needsUpdate = true;
}

/** Its head, snout along +x and brow up +y, wider than the neck it sits on. */
function serpentHead() {
  const both = (part: () => BufferGeometry, z: number) => [part().translate(0, 0, z), part().translate(0, 0, -z)];
  return {
    skull: joined([
      new SphereGeometry(1, 20, 14).scale(0.075, 0.05, 0.062).translate(-0.005, 0.018, 0),
      new SphereGeometry(1, 18, 12).scale(0.085, 0.031, 0.044).translate(0.075, 0.018, 0),
      ...both(
        () => new SphereGeometry(1, 10, 8).scale(0.034, 0.014, 0.018).rotateZ(-0.25).translate(0.035, 0.057, 0),
        0.034,
      ),
      ...both(() => new ConeGeometry(0.013, 0.09, 7).rotateZ(1.25).translate(-0.08, 0.062, 0), 0.03),
      ...both(() => new ConeGeometry(0.007, 0.042, 6).rotateX(Math.PI).translate(0.12, -0.016, 0), 0.024),
    ]),
    jaw: joined([
      new SphereGeometry(1, 16, 10).scale(0.078, 0.016, 0.04).translate(0.075, -0.012, 0),
      ...both(() => new ConeGeometry(0.005, 0.026, 6).translate(0.13, 0.012, 0), 0.02),
    ]),
    eyes: joined(both(() => new SphereGeometry(0.0115, 10, 8).translate(0.045, 0.041, 0), 0.042)),
  };
}

/** Emerald scales, wet and lit from within, brightest along the edges and in the seams. */
function serpentSkin(scales: Texture, room: Texture): MeshStandardMaterial {
  scales.wrapS = scales.wrapT = RepeatWrapping;
  const skin = new MeshStandardMaterial({
    color: "#0b5c38",
    roughness: 0.4,
    metalness: 0.35,
    bumpMap: scales,
    bumpScale: 1.4,
    envMap: room,
    envMapIntensity: 0.3,
  });
  skin.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        float shield = texture2D(bumpMap, vBumpMapUv).r;
        diffuseColor.rgb *= 0.25 + 1.0 * shield;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        float edge = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.2);
        totalEmissiveRadiance += vec3(0.04, 0.85, 0.4) * (0.3 * edge + 0.1 * (1.0 - shield));`,
      );
  };
  skin.customProgramCacheKey = () => "ouroboros";
  return skin;
}
