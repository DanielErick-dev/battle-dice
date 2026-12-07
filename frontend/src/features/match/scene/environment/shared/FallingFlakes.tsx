"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useMemo } from "react";
import { Color, Vector3 } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { useRealmMix } from "../../realm/mix/useRealmMix";
import { LowDetailContext } from "./detail";
import { useSpecksGeometry, useSpecksMaterial } from "./specks";
import { WIND_UNIFORMS } from "./wind";

/** Hell greys any flakes to ash (the realm's embers rise past them); low keeps about a third. */
const HELL_ASH = new Color("#6f6762");
const LOW_SHARE = 0.35;

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uFrom;
  uniform vec3 uSize;
  uniform float uFall;
  uniform float uFlake;
  uniform vec2 uWindDir;
  attribute float aSeed;
  varying float vFade;
  varying float vSpin;
  void main() {
    // Falling at its own pace, fluttering side to side, carried downwind; wrapped inside the box so it never runs out.
    float pace = 0.6 + fract(aSeed * 5.13) * 0.8;
    vec3 drift = vec3(uWindDir.x, 0.0, uWindDir.y) * uTime * uFall * 0.5;
    drift += vec3(sin(uTime * 0.9 + aSeed * 31.0), 0.0, cos(uTime * 0.7 + aSeed * 17.0)) * 0.5;
    drift.y = -uTime * uFall * pace;
    vec3 local = mod(position - uFrom + drift, uSize);
    vec3 world = uFrom + local;
    // Faded in at the top and out at the bottom and sides, so the wrap never pops.
    vec3 share = local / uSize;
    vFade = smoothstep(0.0, 0.12, share.y) * smoothstep(1.0, 0.85, share.y)
      * smoothstep(0.0, 0.06, min(share.x, 1.0 - share.x)) * smoothstep(0.0, 0.06, min(share.z, 1.0 - share.z));
    vSpin = uTime * (1.0 + aSeed * 2.0) + aSeed * 20.0;
    vec4 mv = viewMatrix * vec4(world, 1.0);
    gl_PointSize = max(1.0, uFlake * (0.6 + fract(aSeed * 9.7) * 0.7) / -mv.z) * uPixelRatio;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uShow;
  varying float vFade;
  varying float vSpin;
  void main() {
    // A tumbling flake: a disc squashed as it turns edge-on, cut out (no blending) and thinned by dithering.
    vec2 p = gl_PointCoord - 0.5;
    p.x /= 0.35 + 0.65 * abs(cos(vSpin));
    if (length(p) > 0.5) discard;
    float keep = vFade * uShow;
    if (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > keep) discard;
    gl_FragColor = vec4(uColor, 1.0);
    #include <colorspace_fragment>
  }
`;

interface FallingFlakesProps {
  /** The box they fall through: its low corner and its size. */
  from: Vector3;
  size: Vector3;
  /** Flakes per unit of the box's floor area (a third on low). */
  density: number;
  color: string;
  /** Units per second they fall. */
  fall: number;
  /** Point size at one unit away. */
  flake: number;
  /** Shown in the F9 meter's heaviest list. */
  name: string;
}

/** Snow or ash falling through a box over the map, swaying in the shared wind; hell greys it to ash, heaven melts it. */
export function FallingFlakes({ from, size, density, color, fall, flake, name }: FallingFlakesProps) {
  const low = useContext(LowDetailContext);
  const mix = useRealmMix();
  const count = Math.round(size.x * size.z * density * (low ? LOW_SHARE : 1));
  const geometry = useSpecksGeometry(
    useMemo(() => {
      const random = seededRandom(887);
      const positions: number[] = [];
      const seeds: number[] = [];
      for (let index = 0; index < count; index++) {
        positions.push(from.x + random() * size.x, from.y + random() * size.y, from.z + random() * size.z);
        seeds.push(random());
      }
      return { positions, seeds };
    }, [count, from.x, from.y, from.z, size.x, size.y, size.z]),
  );
  const material = useSpecksMaterial(
    VERTEX,
    FRAGMENT,
    {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uFrom: { value: new Vector3() },
      uSize: { value: new Vector3(1, 1, 1) },
      uFall: { value: fall },
      uFlake: { value: flake },
      uWindDir: WIND_UNIFORMS.uWindDir,
      uColor: { value: new Color() },
      uShow: { value: 1 },
    },
    "cutout",
  );
  const own = useMemo(() => new Color(color), [color]);
  useFrame(({ clock, gl }) => {
    const realm = mix.current;
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uPixelRatio").value = gl.getPixelRatio();
    (uniform(material, "uFrom").value as Vector3).copy(from);
    (uniform(material, "uSize").value as Vector3).copy(size);
    uniform(material, "uFall").value = fall * (1 + realm.infernal * 0.4);
    (uniform(material, "uColor").value as Color).copy(own).lerp(HELL_ASH, realm.infernal);
    uniform(material, "uShow").value = 1 - realm.celestial;
  });
  if (count === 0) return null;
  return <points name={name} geometry={geometry} material={material} frustumCulled={false} />;
}
