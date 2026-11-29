"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, GodRays, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useMemo, useRef } from "react";
import { KernelSize, ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import type { Vector3 } from "three";
import { closeUpBlur, MIN_ZOOM } from "./camera/rigTuning";
import { useLookSwitches } from "./lookSwitches";
import type { QualityStep } from "./quality";
import { useSkyOrb } from "./skyOrb";

/** Contact shadows in world units: about a figure's knee, fading out with distance. */
const AO_RADIUS = 1.4;
const AO_FALLOFF = 0.6;
const AO_INTENSITY = 2.2;

/** Light rays: how far they reach across the screen and how bright; the orb's own colour dims them in a shower. */
const RAYS_DENSITY = 0.94;
const RAYS_DECAY = 0.93;
const RAYS_WEIGHT = 0.32;
const RAYS_EXPOSURE = 0.5;

/** Close-up blur at its strongest, and the depth around the figure kept sharp (as a share of the camera's distance). */
const MAX_BOKEH = 3;
const SHARP_SHARE = 0.45;

/** Leaves see-through materials out of N8AO, which would re-render the scene twice a frame for them (see README). */
function skipTransparency(
  pass: { autoDetectTransparency: boolean; configuration: { transparencyAware: boolean } } | null,
) {
  if (!pass) return;
  pass.autoDetectTransparency = false;
  pass.configuration.transparencyAware = false;
}

/** Bloom picks up anything brighter than 1.0; tone mapping must be the last pass since this renders offscreen. */
export function PostEffects({ step }: { step: QualityStep }) {
  const look = useLookSwitches();
  const orb = useSkyOrb();
  const ao = look.ao ? step.ao : null;
  const rays = look.rays && orb ? step.godRays : null;
  const focus = look.focus && step.depthOfField;
  return (
    // The rays' extra pass tests the orb against the scene's depth, which clearing between passes would lose.
    <EffectComposer multisampling={step.multisampling} autoClear={rays === null}>
      {ao ? (
        <N8AO
          aoRadius={AO_RADIUS}
          distanceFalloff={AO_FALLOFF}
          intensity={AO_INTENSITY}
          quality={ao === "high" ? "medium" : "performance"}
          halfRes={ao === "half"}
          color="#05060a"
          ref={skipTransparency}
        />
      ) : (
        <></>
      )}
      {rays && orb ? (
        <GodRays
          sun={orb}
          samples={rays}
          density={RAYS_DENSITY}
          decay={RAYS_DECAY}
          weight={RAYS_WEIGHT}
          exposure={RAYS_EXPOSURE}
          clampMax={1}
          kernelSize={KernelSize.SMALL}
          blur
        />
      ) : (
        <></>
      )}
      {focus ? <CloseUpFocus /> : <></>}
      <Bloom
        mipmapBlur
        luminanceThreshold={1}
        luminanceSmoothing={0.25}
        intensity={step.bloomIntensity}
        radius={0.75}
        levels={step.bloomLevels}
      />
      <Vignette offset={0.32} darkness={0.55} />
      <ToneMapping mode={look.agx ? ToneMappingMode.AGX : ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}

/** Depth of field on the camera's target: nothing at the usual framings, growing as a close-up comes in. */
function CloseUpFocus() {
  const effect = useRef<DepthOfFieldEffect>(null);
  const attach = useMemo(() => idleWhenHidden(effect), []);
  const controls = useThree((state) => state.controls) as unknown as { target: Vector3; minDistance: number } | null;

  useFrame(({ camera }) => {
    const dof = effect.current;
    if (!dof?.target || !controls) return;
    const distance = camera.position.distanceTo(controls.target);
    const blur = closeUpBlur(distance, controls.minDistance / MIN_ZOOM);
    dof.blendMode.opacity.value = blur > 0 ? 1 : 0;
    if (blur === 0) return;
    dof.target.copy(controls.target);
    dof.bokehScale = MAX_BOKEH * blur;
    dof.cocMaterial.focusRange = distance * SHARP_SHARE;
  });

  return <DepthOfField ref={attach} target={[0, 0, 0]} bokehScale={0} opacity={0} />;
}

/** Skips the effect's offscreen passes while it's faded out (a blend switch instead would recompile the shader). */
function idleWhenHidden(holder: { current: DepthOfFieldEffect | null }) {
  return (dof: DepthOfFieldEffect | null) => {
    holder.current = dof;
    if (!dof || IDLE_PATCHED.has(dof)) return;
    IDLE_PATCHED.add(dof);
    const update = dof.update.bind(dof);
    dof.update = (...args) => {
      if (dof.blendMode.opacity.value > 0) update(...args);
    };
  };
}

const IDLE_PATCHED = new WeakSet<DepthOfFieldEffect>();
