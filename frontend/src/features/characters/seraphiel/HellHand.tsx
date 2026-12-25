"use client";

import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useMemo, useRef } from "react";
import { DoubleSide, Mesh, MeshStandardMaterial, Plane, Vector3, type Group, type ShaderMaterial } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import { useAge } from "@/features/shared/three/useAge";
import { uniform } from "@/features/shared/three/uniform";
import { itemAt } from "@/features/shared/collections/items";
import { glslValueNoise } from "@/features/shared/three/glslNoise";
import { bend, joint, X, Y } from "@/features/shared/three/rig";
import { PROPS } from "../core/props";
import { useDisposables } from "../shared/disposal";
import { smoothstep } from "../shared/easing";
import { PIT_REACH, pitMaterial, pitSlabs } from "./hellPit";

/** Seconds the hand takes to come up and close, then to sink back with its prey (see the drag timings). */
const GRAB_SECONDS = DEFAULT_TIMINGS.dragGrabMs / 1000;
const SINK_SECONDS = DEFAULT_TIMINGS.dragSinkMs / 1000;
/** After the sink, the crack glows on a little, then seals. */
const SEAL_SECONDS = 0.9;

/** In effect units (a figure is 1.9 tall): the wrist behind the figure, the fingers reaching over its head. */
const BEHIND = 0.46;
const HAND_SCALE = 0.92;
const FINGERS = 4;
/** The thumb swings in across the front as the fist closes. */
const THUMB_SWING = 1.25;
/** How far each joint bends once the fist is closed (radians), from the knuckle out. */
const CURL = [1.0, 1.1, 0.9];
/** Below the ground at the start (and the end), out of sight. */
const SUNK_Y = -3.4;
/** Up, the palm's base stays a little under the ground, as if the arm went on down into hell. */
const RISEN_Y = -0.25;
/** Clipped at `groundY` so the hand seems to come out of the floor (needs `localClippingEnabled`). */
export function HellHand({ groundY }: { groundY: number }) {
  const root = useRef<Group>(null);
  const hand = useRef<Group>(null);
  const pit = useRef<Mesh>(null);
  const slabs = useRef<Mesh>(null);
  const embers = useRef<Group>(null);
  const floor = useMemo(() => new Plane(new Vector3(0, 1, 0), -groundY), [groundY]);
  const parts = useMemo(
    () => ({
      skin: burningSkin(floor),
      pit: pitMaterial(),
      slabs: pitSlabs(),
      stone: new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide }),
    }),
    [floor],
  );
  useDisposables(parts);
  const { scene } = useGLTF(PROPS.hellHand);
  const { model, fingers, thumb } = useMemo(() => {
    const model = cloneSkinned(scene);
    model.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.name = "flesh";
      node.material = parts.skin;
      node.castShadow = true;
      node.frustumCulled = false;
    });
    return {
      model,
      fingers: Array.from({ length: FINGERS }, (_, finger) =>
        CURL.map((_, depth) => joint(model, `finger${finger}_${depth}`)),
      ),
      thumb: [joint(model, "thumb_0"), joint(model, "thumb_1")],
    };
  }, [scene, parts]);
  const age = useAge();

  useFrame(({ clock }) => {
    const t = age(clock.elapsedTime);
    const end = GRAB_SECONDS + SINK_SECONDS + SEAL_SECONDS;
    if (root.current) root.current.visible = t < end;
    if (t >= end) return;
    const ramp = (from: number, seconds: number) => Math.min(1, Math.max(0, (t - from) / seconds));

    // Rises fast, slows as it towers over them; closes; then drags down, slow then all at once.
    const rise = 1 - (1 - ramp(GRAB_SECONDS * 0.15, GRAB_SECONDS * 0.45)) ** 3;
    const close = smoothstep(ramp(GRAB_SECONDS * 0.6, GRAB_SECONDS * 0.35));
    const sink = ramp(GRAB_SECONDS, SINK_SECONDS) ** 2;
    if (hand.current) {
      hand.current.position.y = SUNK_Y + (RISEN_Y - SUNK_Y) * rise - (RISEN_Y - SUNK_Y + 0.6) * sink;
      // A tremor as it heaves.
      hand.current.position.x = Math.sin(t * 31) * 0.02 * (rise - sink);
      // Leaning in over them as it closes.
      hand.current.rotation.x = 0.12 * close;
    }
    fingers.forEach((finger, index) => {
      // One after another, from the little finger in, never quite together.
      const curl = smoothstep(Math.min(1, Math.max(0, close * 1.25 - (FINGERS - 1 - index) * 0.08)));
      // Clawing at the air as it comes up.
      const reach = Math.sin(t * 9 + index * 1.7) * 0.12 * (1 - close) * rise;
      finger.forEach((part, depth) => bend(part, X, itemAt(CURL, depth) * curl + reach - 0.18 * (1 - close)));
    });
    bend(itemAt(thumb, 0), Y, -THUMB_SWING * close);
    bend(itemAt(thumb, 1), X, itemAt(CURL, 1) * close);
    const flesh = hand.current?.getObjectByName("flesh") as Mesh | undefined;
    if (flesh) (flesh.material as MeshStandardMaterial).userData.uniforms.uTime.value = t;

    const open = smoothstep(ramp(0, GRAB_SECONDS * 0.3)) * (1 - ramp(GRAB_SECONDS + SINK_SECONDS, SEAL_SECONDS) ** 2);
    const shaft = pit.current?.material as ShaderMaterial | undefined;
    if (shaft) {
      uniform(shaft, "uOpen").value = open;
      uniform(shaft, "uTime").value = t;
      uniform(shaft, "uArm").value = hand.current && hand.current.position.y > SUNK_Y * 0.6 ? 1 : 0;
    }
    if (slabs.current) {
      slabs.current.visible = open > 0.02;
      // Thrown up with a jolt; sucked back down as it seals.
      slabs.current.scale.set(
        0.6 + 0.4 * open,
        Math.max(0.02, open * (1 + 0.35 * Math.sin(ramp(0, GRAB_SECONDS * 0.45) * Math.PI))),
        0.6 + 0.4 * open,
      );
    }
    if (embers.current) embers.current.visible = open > 0.05;
  });

  return (
    <group ref={root}>
      <mesh ref={pit} rotation-x={-Math.PI / 2} position-y={0.04} material={parts.pit} renderOrder={1}>
        <circleGeometry args={[PIT_REACH, 48]} />
      </mesh>
      <mesh ref={slabs} geometry={parts.slabs} material={parts.stone} position-y={0.02} castShadow visible={false} />
      <group ref={embers}>
        <Sparkles count={40} scale={[2.2, 2.6, 2.2]} position-y={1.3} size={7} speed={2.2} color="#ff4a1a" />
      </group>
      <group ref={hand} position-y={SUNK_Y}>
        <primitive object={model} position-z={-BEHIND} scale={HAND_SCALE} />
      </group>
    </group>
  );
}

/** Charred skin, split by cracks with fire under it, that stay put as the hand bends; cut off at `floor`. */
function burningSkin(floor: Plane): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: "#4a2a20", roughness: 0.8, clippingPlanes: [floor] });
  const uniforms = { uTime: { value: 0 } };
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec4 color;\nvarying vec3 vLocal;\nvarying float vHorn;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vLocal = position;\n  vHorn = color.r;");
    const after = (step: string, code: string) => {
      shader.fragmentShader = shader.fragmentShader.replace(`#include <${step}>`, `#include <${step}>\n${code}`);
    };
    after(
      "common",
      /* glsl */ `
      uniform float uTime;
      varying vec3 vLocal;
      varying float vHorn;
      ${glslValueNoise("char", [61.3, 143.9])}
      float skinNoise(vec3 p) {
        return (charNoise(p.xy) + charNoise(p.yz + 7.0) + charNoise(p.zx + 13.0)) / 3.0;
      }`,
    );
    after(
      "map_fragment",
      /* glsl */ `
      float skinGrain = skinNoise(vLocal * 26.0);
      float skinPatch = skinNoise(vLocal * vec3(5.0, 2.6, 5.0));
      // Burnt black in patches, raw and dark red between them; the claws like wet horn.
      diffuseColor.rgb *= mix(0.35, 1.5, smoothstep(0.38, 0.62, skinPatch)) * (0.55 + 0.9 * skinGrain);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.022, 0.018) * (0.6 + skinGrain), smoothstep(0.3, 0.8, vHorn));`,
    );
    after(
      "roughnessmap_fragment",
      "roughnessFactor = mix(0.62 + 0.35 * skinGrain, 0.22, smoothstep(0.3, 0.8, vHorn));",
    );
    after(
      "emissivemap_fragment",
      /* glsl */ `
      {
        vec3 bent = vLocal * vec3(3.4, 2.2, 3.4) + skinNoise(vLocal * 5.0) * 1.3;
        float split = abs(skinNoise(bent) - 0.5) + abs(skinNoise(bent * 2.3 + 5.0) - 0.5) * 0.35;
        float open = 1.0 - smoothstep(0.004, 0.034, split);
        float pulse = 0.65 + 0.35 * sin(uTime * 5.0 + vLocal.y * 6.0);
        totalEmissiveRadiance += (vec3(2.4, 0.28, 0.02) * open + vec3(0.5, 0.03, 0.0) * (1.0 - smoothstep(0.0, 0.09, split)))
          * pulse * (1.0 - smoothstep(0.3, 0.8, vHorn));
        // The pit's fire on it from below.
        float under = clamp(-(inverseTransformDirection(normal, viewMatrix)).y, 0.0, 1.0);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(5.0, 0.9, 0.13) * (under * 0.6 + 0.2 * (1.0 - smoothstep(-0.4, 1.2, vLocal.y)));
      }`,
    );
  };
  material.customProgramCacheKey = () => "hell-hand-skin";
  return material;
}
