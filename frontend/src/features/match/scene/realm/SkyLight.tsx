"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BackSide,
  Color,
  CubeCamera,
  HalfFloatType,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLCubeRenderTarget,
  type HemisphereLight,
  type WebGLRenderTarget,
} from "three";

/** The sky's light is baked again at most this often, and only once its colours have drifted this far. */
const REBAKE_SECONDS = 1.5;
const REBAKE_DRIFT = 0.004;
const BAKE_SIZE = 64;

const SKY_LIGHT_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_LIGHT_FRAGMENT = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSun;
  uniform vec3 uSunDirection;
  varying vec3 vDirection;
  void main() {
    vec3 d = normalize(vDirection);
    vec3 sky = mix(uHorizon, uZenith, pow(smoothstep(0.0, 1.0, d.y), 0.6));
    vec3 below = mix(uHorizon * 0.6, uGround, smoothstep(0.0, -0.4, d.y));
    vec3 color = d.y >= 0.0 ? sky : below;
    // A soft glow round the sun, so wet and polished things catch its warmth.
    color += uSun * pow(max(dot(d, uSunDirection), 0.0), 24.0);
    gl_FragColor = vec4(color, 1.0);
  }
`;

interface SkyLightProps {
  /** The fill light whose colours the sky dome takes (already blended for the realm). */
  hemisphere: React.RefObject<HemisphereLight | null>;
  /** The key light's colour and strength, glowing round its direction. */
  sunColor: Color;
  sunDirection: Vector3;
}

/** The sky as a light: a dome in the fill light's colours baked into the scene's environment (see the README). */
export function SkyLight({ hemisphere, sunColor, sunDirection }: SkyLightProps) {
  const gl = useThree((state) => state.gl);
  const get = useThree((state) => state.get);
  const bake = useMemo(() => {
    const material = new ShaderMaterial({
      vertexShader: SKY_LIGHT_VERTEX,
      fragmentShader: SKY_LIGHT_FRAGMENT,
      side: BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new Color() },
        uHorizon: { value: new Color() },
        uGround: { value: new Color() },
        uSun: { value: new Color() },
        uSunDirection: { value: new Vector3() },
      },
    });
    const dome = new Mesh(new SphereGeometry(10, 24, 12), material);
    const room = new Scene();
    room.add(dome);
    // The dome lands in one cube and one PMREM target for good: a new environment texture each bake would make every
    // material in the scene re-check its program.
    const cube = new WebGLCubeRenderTarget(BAKE_SIZE, { type: HalfFloatType });
    return { room, dome, material, cube, camera: new CubeCamera(0.1, 50, cube), generator: new PMREMGenerator(gl) };
  }, [gl]);
  const baked = useRef({ target: null as WebGLRenderTarget | null, at: -Infinity, colours: [] as number[] });

  useEffect(
    () => () => {
      const { scene } = get();
      if (scene.environment === baked.current.target?.texture) scene.environment = null;
      baked.current.target?.dispose();
      bake.generator.dispose();
      bake.cube.dispose();
      bake.material.dispose();
      bake.dome.geometry.dispose();
    },
    [bake, get],
  );

  useFrame(({ clock, scene, gl }) => {
    const light = hemisphere.current;
    if (!light || clock.elapsedTime - baked.current.at < REBAKE_SECONDS) return;
    baked.current.at = clock.elapsedTime;
    const { uniforms } = bake.material;
    (uniforms.uZenith!.value as Color).copy(light.color).multiplyScalar(light.intensity);
    const horizon = scene.background instanceof Color ? scene.background : light.color;
    (uniforms.uHorizon!.value as Color).copy(horizon).multiplyScalar(Math.max(light.intensity, 0.6));
    (uniforms.uGround!.value as Color).copy(light.groundColor).multiplyScalar(light.intensity);
    (uniforms.uSun!.value as Color).copy(sunColor);
    (uniforms.uSunDirection!.value as Vector3).copy(sunDirection);
    const colours = (["uZenith", "uHorizon", "uGround", "uSun"] as const).flatMap((name) =>
      (uniforms[name]!.value as Color).toArray(),
    );
    const drift = colours.reduce(
      (sum, value, index) => sum + Math.abs(value - (baked.current.colours[index] ?? -1)),
      0,
    );
    if (baked.current.target && drift < REBAKE_DRIFT) return;
    baked.current.colours = colours;
    bake.camera.update(gl, bake.room);
    baked.current.target = bake.generator.fromCubemap(
      bake.cube.texture,
      // Typed as a cube target, though PMREM hands back and takes its flat atlas.
      baked.current.target as WebGLCubeRenderTarget | null,
    );
    if (scene.environment !== baked.current.target.texture) scene.environment = baked.current.target.texture;
  });

  return null;
}
