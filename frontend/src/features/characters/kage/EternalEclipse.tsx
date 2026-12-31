"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { PlaneGeometry, ShaderMaterial, type Group, type Mesh } from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useAge } from "@/features/shared/three/useAge";
import { useDisposable } from "../shared/disposal";
import { climbAt, duskAt, flashAt, settledAt, swallowedAt, whirlAt } from "./eclipse";
import { GLSL_TOMOE } from "./tomoe";

/** In effect units (a figure stands 1.9): it fills the sky behind the Susanoo, then a small one hangs by its shoulder. */
const GREAT = { size: 2.2, y: 3.3, behind: -5.5, aside: 0 };
const WATCHING = { size: 0.46, y: 3.5, behind: -0.4, aside: 2 };
/** How far past the disc its card reaches, for the corona. */
const REACH = 2.6;

/** Her Eternal Eclipse: a blood moon swallowed by the black sun, her three marks turning in its fire. */
export function EternalEclipse() {
  const root = useRef<Group>(null);
  const dusk = useRef<Mesh>(null);
  const card = useDisposable(useMemo(() => new PlaneGeometry(2, 2), []));
  const sun = useDisposable(useMemo(() => eclipseMaterial(), []));
  const shade = useDisposable(useMemo(() => duskMaterial(), []));
  const age = useAge();
  useFrame(({ clock, camera }) => {
    const node = root.current;
    if (!node?.parent || !dusk.current) return;
    const t = age(clock.elapsedTime);
    const [up, settled] = [climbAt(t), settledAt(t)];
    const blend = (great: number, watching: number) => great + (watching - great) * settled;
    // Behind her as the camera sees it, whichever way that is.
    const away = Math.atan2(
      camera.position.x - node.parent.matrixWorld.elements[12]!,
      camera.position.z - node.parent.matrixWorld.elements[14]!,
    );
    const [behind, aside] = [blend(GREAT.behind, WATCHING.behind), blend(GREAT.aside, WATCHING.aside)];
    const [sin, cos] = [Math.sin(away), Math.cos(away)];
    node.position.set(
      sin * behind + cos * aside,
      blend(GREAT.y * up - 2 * (1 - up), WATCHING.y),
      cos * behind - sin * aside,
    );
    node.scale.setScalar(blend(GREAT.size, WATCHING.size) * REACH);
    node.quaternion.copy(camera.quaternion);
    uniform(sun, "uTime").value = clock.elapsedTime;
    uniform(sun, "uUp").value = up;
    uniform(sun, "uSwallowed").value = swallowedAt(t);
    uniform(sun, "uFlash").value = flashAt(t);
    uniform(sun, "uWhirl").value = whirlAt(t);
    const dark = duskAt(t);
    dusk.current.visible = dark > 0.001;
    uniform(shade, "uDark").value = dark;
  });
  return (
    <>
      <group ref={root}>
        <mesh geometry={card} material={sun} />
        {/* The disc's depth alone: the haze goes by depth, and would cut it at the horizon. */}
        <mesh position-z={-0.01} scale={0.99 / REACH}>
          <circleGeometry args={[1, 48]} />
          <meshBasicMaterial colorWrite={false} />
        </mesh>
      </group>
      <mesh ref={dusk} geometry={card} material={shade} frustumCulled={false} renderOrder={-5} visible={false} />
    </>
  );
}

function eclipseMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uUp: { value: 0 },
      uSwallowed: { value: 0 },
      uFlash: { value: 0 },
      uWhirl: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = (uv * 2.0 - 1.0) * ${REACH.toFixed(1)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uUp, uSwallowed, uFlash, uWhirl;
      varying vec2 vAt;
      ${GLSL_TOMOE}
      void main() {
        float reach = length(vAt);
        vec2 way = vAt / max(reach, 0.001);
        float soft = fwidth(reach) * 1.5;
        float disc = smoothstep(1.0, 1.0 - soft, reach);
        // The blood moon: seas and craters, rounder towards its edge.
        float seas = noise(vAt * 2.3 + 4.0) * 0.6 + noise(vAt * 6.1) * 0.27 + noise(vAt * 15.0) * 0.13;
        vec3 moon = mix(vec3(0.2, 0.008, 0.006), vec3(0.95, 0.13, 0.05), smoothstep(0.25, 0.8, seas));
        moon *= 0.35 + 0.65 * sqrt(max(0.0, 1.0 - reach * reach));
        // The shadow slides in from the upper left, its rim glowing.
        float gap = length(vAt - vec2(-0.72, 0.69) * 2.1 * (1.0 - uSwallowed)) - 1.0;
        float covered = smoothstep(0.02, -0.02, gap);
        moon += vec3(1.0, 0.24, 0.08) * exp(-abs(gap) * 16.0) * (1.0 - uSwallowed) * 0.9;
        // Within the black: her marks and the ring they ride, burning low.
        float lit = smoothstep(0.75, 1.0, uSwallowed);
        float three = marks(vAt, uWhirl);
        float ember = 0.7 + 0.5 * noise(vAt * 7.0 - vec2(0.0, uTime * 0.8));
        vec3 black = vec3(0.006, 0.0, 0.003);
        black += vec3(0.8, 0.012, 0.008) * (smoothstep(-0.012, 0.012, three) * 0.95 + exp(-max(0.0, -three) * 26.0) * 0.22) * ember * lit;
        black += vec3(0.8, 0.03, 0.02) * exp(-abs(reach - 0.53) * 70.0) * 0.4 * lit;
        vec3 body = mix(moon, black, covered);
        // The corona: a hard bright rim, then streamers combed outwards, crawling.
        float out1 = max(0.0, reach - 1.0);
        float comb = noise(way * 3.2 + vec2(uTime * 0.07, -uTime * 0.05)) * 0.55 + noise(way * 9.0 - uTime * 0.09) * 0.3 + noise(way * 24.0 + out1) * 0.15;
        float streamers = exp(-out1 * mix(7.5, 1.5, smoothstep(0.35, 0.72, comb)));
        float tongues = noise(vec2(atan(way.y, way.x) * 4.0, out1 * 6.0 - uTime * 1.3));
        float corona = (streamers * (0.45 + 0.55 * tongues) + exp(-out1 * 22.0) * 1.1) * lit;
        float halo = exp(-out1 * 3.4) * 0.34 * (1.0 - lit);
        // The last bead of light as it closes, low on the right.
        float bead = uFlash * (exp(-length(vAt - vec2(0.72, -0.69)) * 4.5) * 1.6 + exp(-out1 * 2.0) * 0.5 * (1.0 - disc));
        float edge = smoothstep(${REACH.toFixed(1)}, 1.7, reach);
        vec3 fire = mix(vec3(0.85, 0.02, 0.012), vec3(1.25, 0.5, 0.2), clamp(corona * corona * 0.8, 0.0, 1.0));
        float glow = clamp((corona + halo) * edge, 0.0, 1.0);
        vec3 color = mix(fire, body, disc) + vec3(1.4, 0.75, 0.5) * bead;
        gl_FragColor = vec4(color, clamp(max(disc, glow) + bead * edge, 0.0, 1.0) * smoothstep(0.0, 0.35, uUp));
        #include <colorspace_fragment>
      }`,
  });
}

/** A veil over everything solid already drawn; fires, spirits and lights are drawn after it and stay bright. */
function duskMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uDark: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uDark;
      varying vec2 vAt;
      void main() { gl_FragColor = vec4(vec3(0.035, 0.0, 0.004), uDark * (0.75 + 0.25 * smoothstep(0.2, 1.3, length(vAt)))); }`,
  });
}
