"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import {
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Group,
} from "three";
import { drawParchment, drawStrokes, pageStrokes } from "@/features/characters/shared/parchment";
import { context2d } from "@/features/shared/three/canvasTexture";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useRefList } from "../kit/refs";
import type { Struck } from "../kit/struck";
import { joined } from "../kit/turned";
import { CONTRACT, CONTRACTS, LINES } from "./layout";
import { quillGeometry, quillMaterial } from "./quill";
import { burningAt, linesAt, quillAt, unrolledAt } from "./signing";

/** The page's pixels. */
const PAGE = { width: 256, height: 768 };

/** Great contracts hanging behind him: each drops open and is written as he writes, and burns as he raises his arms. */
export function Contracts({ struck }: { struck: Struck }) {
  const shared = useMemo(
    () => ({
      sheet: new PlaneGeometry(CONTRACT.wide, 1, 14, 40).translate(0, -0.5, 0),
      rod: rodGeometry(),
      roll: new CylinderGeometry(1, 1, CONTRACT.wide * 1.02, 20).rotateZ(Math.PI / 2),
      bone: new MeshStandardMaterial({ color: "#d9c8a6", emissive: "#2a1408", roughness: 0.55 }),
      quill: quillGeometry(),
      feather: quillMaterial(),
      skin: new MeshStandardMaterial({ color: "#6b5638", emissive: "#120903", roughness: 0.9 }),
    }),
    [],
  );
  useDisposables(shared);
  const pages = useMemo(() => CONTRACTS.map((_, index) => pageOf(index)), []);
  useDisposables(pages);
  const [rolls, bindRoll] = useRefList<Group>();
  const [quills, bindQuill] = useRefList<Group>();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = struck();
    CONTRACTS.forEach((contract, index) => {
      const { long, turn } = contract;
      const quill = quills.current[index];
      if (quill) {
        const { x, y, z, lean, tilt } = quillAt(contract, since, t + index * 2.3);
        quill.position.set(x, y, z);
        quill.rotation.set(tilt, 0, lean);
      }
      const page = pages[index];
      const open = 0.06 + 0.94 * unrolledAt(since, turn);
      if (page) {
        uniform(page.look, "uTime").value = t;
        uniform(page.look, "uOpen").value = open * long;
        uniform(page.look, "uWritten").value = linesAt(since, turn);
        uniform(page.look, "uBurning").value = burningAt(since);
      }
      const roll = rolls.current[index];
      if (!roll) return;
      // What's still rolled up thins as the sheet pays out.
      const thick = 0.014 + 0.034 * (1 - open);
      roll.position.y = -open * long;
      roll.position.z = 0.012;
      roll.scale.set(1, thick, thick);
      roll.rotation.x = open * long * 22;
    });
  });

  return CONTRACTS.map(({ x, y, z, facing }, index) => (
    <group key={index} position={[x, y, z]} rotation-y={facing}>
      <mesh geometry={shared.rod} material={shared.bone} />
      <mesh geometry={shared.sheet} material={pages[index]?.look} frustumCulled={false} />
      <group ref={bindRoll(index)}>
        <mesh geometry={shared.roll} material={shared.skin} />
      </group>
      <group ref={bindQuill(index)}>
        <mesh geometry={shared.quill} material={shared.feather} />
      </group>
    </group>
  ));
}

function rodGeometry() {
  const half = CONTRACT.wide / 2 + 0.045;
  return joined([
    new CylinderGeometry(0.014, 0.014, half * 2, 12).rotateZ(Math.PI / 2),
    ...[-1, 1].flatMap((side) => [
      new SphereGeometry(0.026, 14, 10).translate(side * half, 0.012, 0),
      new SphereGeometry(0.026, 14, 10).translate(side * half, -0.012, 0),
    ]),
  ]);
}

function pageOf(index: number) {
  const seed = 211 + index * 13;
  const skin = new CanvasTexture(drawParchment(PAGE.width, PAGE.height, seed));
  skin.colorSpace = SRGBColorSpace;
  const canvas = document.createElement("canvas");
  canvas.width = PAGE.width;
  canvas.height = PAGE.height;
  const context = context2d(canvas);
  context.fillStyle = "#000";
  context.fillRect(0, 0, PAGE.width, PAGE.height);
  // The page of strokes is 2:3 and this sheet twice as long: one page over the other.
  for (const half of [0, 1])
    drawStrokes(
      context,
      pageStrokes(seed + half).map((stroke) => stroke.map(([x, y]) => [x, (y + half) / 2])),
      "#fff",
      3.4,
    );
  const ink = new CanvasTexture(canvas);
  return {
    skin,
    ink,
    look: new ShaderMaterial({
      uniforms: {
        uSkin: { value: skin },
        uInk: { value: ink },
        uTime: { value: index * 3 },
        uOpen: { value: 0.1 },
        uWritten: { value: 0 },
        uBurning: { value: 0 },
        uPhase: { value: index * 1.9 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime, uOpen, uBurning, uPhase;
        varying vec2 vUv;
        varying float vFold;
        void main() {
          float down = -position.y;
          float across = position.x / ${(CONTRACT.wide / 2).toFixed(3)};
          // It bellies in the draught, more the further down, and heaves as it burns.
          float draught = 0.018 + 0.05 * uBurning;
          float belly = sin(down * 5.0 - uTime * 1.6 + uPhase) * draught * down + 0.02 * across * across;
          vFold = cos(down * 5.0 - uTime * 1.6 + uPhase) * draught * 5.0 * down - 0.35 * across;
          // The writing is on the sheet, not stretched as it pays out.
          vUv = vec2(uv.x, 1.0 - down * uOpen / ${CONTRACT.long.toFixed(2)});
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, -down * uOpen, belly, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uSkin, uInk;
        uniform float uTime, uWritten, uBurning;
        varying vec2 vUv;
        varying float vFold;
        void main() {
          vec3 skin = texture2D(uSkin, vUv).rgb;
          float ink = texture2D(uInk, vUv).r;
          // Each line fills from left to right before the next begins.
          float line = floor((1.0 - vUv.y) * ${LINES}.0);
          float order = (line + vUv.x) / ${LINES}.0;
          float there = smoothstep(0.0, 0.006, uWritten * 1.02 - order);
          float wet = exp(-max(0.0, uWritten * 1.02 - order) * 16.0) * there * step(uWritten, 0.999);
          float pulse = 0.75 + 0.25 * sin(uTime * 2.2 - vUv.y * 9.0);
          vec3 colour = skin * (0.34 + 0.2 * vFold) * vec3(1.0, 0.88, 0.8);
          colour = mix(colour, vec3(0.16, 0.004, 0.008), ink * there * 0.92);
          colour += ink * there * (vec3(1.0, 0.09, 0.05) * wet * 1.6 + mix(vec3(1.0, 0.08, 0.06), vec3(1.0, 0.22, 0.75), 0.5) * uBurning * pulse * 2.4);
          // The glow of its own fire on the skin round the writing.
          colour += skin * vec3(0.9, 0.1, 0.22) * uBurning * 0.35 * there;
          gl_FragColor = vec4(colour, 1.0);
          #include <colorspace_fragment>
        }
      `,
      side: DoubleSide,
    }),
  };
}
