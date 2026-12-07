"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useEffect, useMemo } from "react";
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, ShaderMaterial, Vector3 } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { atmosphere } from "../../atmosphere/atmosphereState";
import { LowDetailContext } from "../shared/detail";
import { worldNow } from "../world/now";

/** Motes (fewer on low quality) in a box this big that travels with the camera's view, wrapping round. */
const COUNT = 700;
const COUNT_LOW = 250;
const BOX = new Vector3(26, 6, 26);

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uCentre;
  uniform vec3 uBox;
  uniform vec3 uOrbDirection;
  attribute float aSeed;
  varying float vLight;
  varying float vPollen;
  void main() {
    // Drifting on the breeze and bobbing, then wrapped into the box round the view so the field never runs out.
    vec3 drift = vec3(0.35, 0.04, 0.2) * uTime + vec3(sin(uTime * 0.5 + aSeed * 30.0), sin(uTime * 0.7 + aSeed * 11.0) * 0.6, cos(uTime * 0.4 + aSeed * 17.0)) * 0.4;
    vec3 local = mod(position + drift - uCentre + uBox * 0.5, uBox) - uBox * 0.5;
    vec3 world = uCentre + local;
    vec4 mv = viewMatrix * vec4(world, 1.0);
    // Caught in the light: brightest looking towards the sun, fading at the box's edges.
    vec3 toPoint = normalize(world - cameraPosition);
    float edge = 1.0 - smoothstep(0.35, 0.5, max(abs(local.x) / uBox.x, abs(local.z) / uBox.z));
    vLight = (0.25 + pow(max(dot(toPoint, uOrbDirection), 0.0), 5.0) * 2.5) * edge;
    vPollen = step(0.7, fract(aSeed * 13.7));
    gl_PointSize = (vPollen > 0.5 ? 55.0 : 32.0) * uPixelRatio / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uShow;
  uniform vec3 uSunColor;
  varying float vLight;
  varying float vPollen;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float soft = 1.0 - smoothstep(0.1, 0.5, d);
    vec3 tint = mix(vec3(1.0, 0.95, 0.85), vec3(1.0, 0.88, 0.45), vPollen);
    gl_FragColor = vec4(tint * uSunColor * 0.6, soft * vLight * uShow * 0.5);
  }
`;

/** Dust and pollen hanging in the air round what the camera looks at, glinting in the sun; gone at night and in rain. */
export function AirMotes() {
  const low = useContext(LowDetailContext);
  const geometry = useMemo(() => {
    const random = seededRandom(733);
    const count = low ? COUNT_LOW : COUNT;
    const positions: number[] = [];
    const seeds: number[] = [];
    for (let index = 0; index < count; index++) {
      positions.push((random() - 0.5) * BOX.x, random() * BOX.y, (random() - 0.5) * BOX.z);
      seeds.push(random());
    }
    const result = new BufferGeometry();
    result.setAttribute("position", new Float32BufferAttribute(positions, 3));
    result.setAttribute("aSeed", new Float32BufferAttribute(seeds, 1));
    return result;
  }, [low]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uCentre: { value: new Vector3() },
          uBox: { value: BOX },
          uOrbDirection: { value: atmosphere.orbDirection },
          uSunColor: { value: atmosphere.sunColor },
          uShow: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock, gl, camera }) => {
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uPixelRatio").value = gl.getPixelRatio();
    // Centred a little ahead of the camera, near the ground it looks at.
    const centre = uniform(material, "uCentre").value as Vector3;
    camera.getWorldDirection(centre);
    centre.multiplyScalar(14).add(camera.position);
    centre.y = 2;
    uniform(material, "uShow").value = worldNow.daylight * (1 - worldNow.rain);
  });
  return <points name="poeira no ar" geometry={geometry} material={material} frustumCulled={false} />;
}
