"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Vector3, type MeshStandardMaterialParameters, type PointLight } from "three";
import { CHARACTERS } from "@/features/characters";
import { DESCENT_SECONDS } from "@/features/characters/seraphiel/HeavenDescent";
import { preferences, usePreference } from "@/features/settings/preferences";
import { useCanvasTexture, type CanvasLook } from "@/features/shared/three/canvasTexture";
import { noise } from "@/features/characters/shared/hash";
import { Bird } from "../kit/Bird";
import { birdParts } from "../kit/birds";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GlowPoints, usePointBuffers } from "../kit/GlowPoints";
import { useInlay } from "../kit/inlay";
import { useSoftDisc } from "../kit/matchAssets";
import { MirrorDais } from "../kit/MirrorDais";
import { useStruck, type Struck } from "../kit/struck";
import { useWorn, type Wear } from "../kit/worn";
import type { SceneryProps } from "../types";
import { CloudSea } from "./CloudSea";
import { DAIS, WHEELS_AT } from "./layout";
import { doveAt } from "./ophanim";
import { CHARRED, PEARL, SERAPH_SIGN } from "./painting";
import { Wheels, type Gaze } from "./Wheels";

/** Everything that differs between heaven's stage and what the Fall left of it. */
interface Realm {
  /** The great beat: his landing, or his wings bursting free. */
  beat: number;
  floor: CanvasLook;
  /** The inlay's light (see useInlay). */
  sign: string;
  trim: string;
  shine: number;
  metals: { band: MeshStandardMaterialParameters & { wear: Wear } };
  gaze: Gaze;
  broken: number;
  clouds: { shade: string; light: string };
  birds: { colour: string; glow: string };
  light: { colour: string; rest: number; blaze: number };
  sparks: Color;
}

const HEAVEN: Realm = {
  beat: DESCENT_SECONDS,
  floor: PEARL,
  sign: /* glsl */ `
    float breath = 0.5 + 0.5 * sin(uTime * 0.9 - reach * 5.0);
    float full = uStruck > 98.0 ? 0.0 : 1.0;
    float after = full * exp(-uStruck * 0.45);
    return vec3(0.72, 0.46, 0.12) * (0.75 + 0.35 * breath) + vec3(1.0, 0.8, 0.4) * (after * 0.7 + full * 0.25 * breath + ring(reach) * full * 2.2);
  `,
  trim: "#d2a14a",
  shine: 3.5,
  metals: {
    band: {
      color: "#d0a043",
      roughness: 0.24,
      metalness: 0.95,
      wear: { grime: "#4a2c0c", covered: 0.26, patch: 0.16, grain: 0.022, depth: 0.3, scratched: 0.5, mirrors: 1.15 },
    },
  },
  gaze: { core: "#fff2b8", iris: "#c9861c", white: "#efe6d2" },
  broken: 0,
  clouds: { shade: "#6f7fb4", light: "#fff4e4" },
  birds: { colour: "#f6f1e8", glow: "#3a3430" },
  light: { colour: "#ffe2a6", rest: 2, blaze: 5 },
  sparks: new Color("#ffe3a0").multiplyScalar(1.6),
};

const { introBurstSeconds } = CHARACTERS.seraphiel.fallenMenu;

const HELL: Realm = {
  beat: introBurstSeconds,
  floor: CHARRED,
  sign: /* glsl */ `
    float full = uStruck > 98.0 ? 0.0 : 1.0;
    float crust = noise(vec2(turn * 5.0 + reach * 4.0, reach * 12.0 - uTime * 0.45));
    float seam = noise(vec2(turn * 13.0, reach * 26.0 + uTime * 0.8));
    float heat = clamp(0.25 + crust * 0.8 + (seam - 0.5) * 0.5 + full * exp(-uStruck * 0.5) * 0.7, 0.0, 1.3);
    return mix(vec3(0.16, 0.01, 0.0), vec3(1.0, 0.2, 0.015), heat * heat) + vec3(1.0, 0.2, 0.03) * ring(reach) * full;
  `,
  trim: "#3a2420",
  shine: 14,
  metals: {
    band: {
      color: "#2e2422",
      roughness: 0.5,
      metalness: 0.8,
      emissive: "#2a0400",
      wear: { grime: "#0b0706", covered: 0.55, patch: 0.13, grain: 0.03, depth: 0.7, scratched: 0.7, mirrors: 0.9 },
    },
  },
  gaze: { core: "#ffd27a", iris: "#ff2a0a", white: "#2a0504" },
  broken: 0.16,
  clouds: { shade: "#7a1a08", light: "#2b2024" },
  birds: { colour: "#0d0b0f", glow: "#160402" },
  light: { colour: "#ff5a24", rest: 3, blaze: 9 },
  sparks: new Color("#ff6a26").multiplyScalar(2.2),
};

/** Seraphiel's stage: wheels within wheels, full of eyes, that swing open over a sea of cloud as he lands. */
export function Sanctuary(props: SceneryProps) {
  return <Empyrean {...props} realm={HEAVEN} />;
}

/** The same stage after the Fall: the stone charred, the wheels broken and their eyes burning, on a sea of smoke. */
export function ScorchedSanctuary(props: SceneryProps) {
  return <Empyrean {...props} realm={HELL} />;
}

function Empyrean({ intro, introSeconds, realm }: SceneryProps & { realm: Realm }) {
  const sparse = usePreference(preferences.effectsQuality) === "low";
  const struck = useStruck(introSeconds, realm.beat, intro);
  const floor = useCanvasTexture(realm.floor);
  const sign = useCanvasTexture(SERAPH_SIGN);
  const { band } = useWorn(realm.metals);
  return (
    <>
      <MirrorDais
        dais={DAIS}
        marble={floor}
        inlay={useInlay(sign, realm.sign, struck)}
        shine={realm.shine}
        trim={realm.trim}
      />
      <group position={[0, WHEELS_AT.y, WHEELS_AT.z]} scale={WHEELS_AT.size} rotation-z={realm.broken ? 0.3 : 0}>
        <Wheels struck={struck} metal={band} gaze={realm.gaze} broken={realm.broken} />
      </group>
      <CloudSea count={sparse ? 16 : 34} struck={struck} {...realm.clouds} />
      <Doves struck={struck} {...realm.birds} />
      <Sparks count={sparse ? 24 : 60} colour={realm.sparks} />
      <Glory struck={struck} light={realm.light} />
    </>
  );
}

const ABOUT = new Vector3(0, 1.35, -0.7);
const PERCHES = [
  { at: new Vector3(-0.92, 0.028, 0.3), turn: 0.9 },
  { at: new Vector3(-0.78, 0.028, 0.5), turn: 0.3 },
  { at: new Vector3(0.88, 0.028, 0.38), turn: -0.7 },
  { at: new Vector3(0.98, 0.028, 0.1), turn: -1.3 },
  { at: new Vector3(0.66, 0.028, 0.66), turn: 0.2 },
];

/** Doves (crows, after the Fall) on the rim of the dais; his landing sends them up round him. */
function Doves({ struck, colour, glow }: { struck: Struck; colour: string; glow: string }) {
  const parts = useMemo(() => {
    const parts = birdParts(colour);
    parts.material.setValues({ emissive: glow });
    return parts;
  }, [colour, glow]);
  useDisposables(parts);
  return PERCHES.map(({ at, turn }, index) => (
    <Bird
      key={index}
      perch={at}
      about={ABOUT}
      turn={turn}
      index={index}
      size={0.62}
      flown={() => doveAt(struck(), index)}
      parts={parts}
    />
  ));
}

const SPARKS_TOP = 2.5;

/** Motes of light (or embers) going up round the wheels. */
function Sparks({ count, colour }: { count: number; colour: Color }) {
  const disc = useSoftDisc();
  const geometry = usePointBuffers(count, false);
  useFrame(({ clock }) => {
    const at = geometry.getAttribute("position");
    for (let index = 0; index < count; index++) {
      const up = (noise(index) + clock.elapsedTime * (0.03 + 0.05 * noise(index + 90))) % 1;
      const angle = noise(index + 30) * Math.PI * 2 + clock.elapsedTime * 0.12;
      const out = 0.7 + 0.8 * noise(index + 60);
      at.setXYZ(index, Math.cos(angle) * out, up * SPARKS_TOP - 0.2, Math.sin(angle) * out * 0.7 - 0.4);
    }
    at.needsUpdate = true;
  });
  return <GlowPoints geometry={geometry} map={disc} size={0.03} colour={colour} />;
}

/** The light in the middle of the wheels, blazing at the beat. */
function Glory({ struck, light: { colour, rest, blaze } }: { struck: Struck; light: Realm["light"] }) {
  const light = useRef<PointLight>(null);
  useFrame(() => {
    const since = struck();
    if (light.current) light.current.intensity = rest + (since === null ? 0 : blaze * Math.exp(-since * 0.9));
  });
  return (
    <pointLight
      ref={light}
      position={[0, WHEELS_AT.y + 0.3, WHEELS_AT.z + 0.55]}
      color={colour}
      distance={4}
      decay={2}
    />
  );
}
