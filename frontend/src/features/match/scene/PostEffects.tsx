"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, GodRays, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { AtmosphereEffect } from "./atmosphere/AtmosphereEffect";
import { atmosphere } from "./atmosphere/atmosphereState";
import { GradeEffect } from "./atmosphere/GradeEffect";
import { MotionBlurEffect } from "./atmosphere/MotionBlurEffect";
import { ExposureEffect } from "./atmosphere/ExposureEffect";
import {
  KernelSize,
  ToneMappingMode,
  type BloomEffect,
  type DepthOfFieldEffect,
  type GodRaysEffect,
} from "postprocessing";
import { Vector3 as Point, type Camera, type Mesh, type Scene, type Vector3 } from "three";
import { guardBloom } from "./bloomGuard";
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
/** At any framing, a lens's faint blur on the far distance: everything within this share of the distance stays sharp. */
const BASE_BOKEH = 0.9;
const BASE_SHARP_SHARE = 1.6;

/** Leaves see-through materials out of N8AO, which would re-render the scene twice a frame for them (see README). */
function skipTransparency(
  pass: { autoDetectTransparency: boolean; configuration: { transparencyAware: boolean } } | null,
) {
  if (!pass) return;
  pass.autoDetectTransparency = false;
  pass.configuration.transparencyAware = false;
}

const guarded = (bloom: BloomEffect | null) => {
  if (bloom) guardBloom(bloom.luminanceMaterial);
};

/** Bloom picks up anything brighter than 1.0; only the film grade comes after tone mapping (it works on display values). */
export function PostEffects({ step, scale }: { step: QualityStep; scale: number }) {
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
          // halfRes crashes on three r187 (n8ao 2.0.1 hands the renderer a texture array).
          halfRes={false}
          color="#05060a"
          ref={skipTransparency}
        />
      ) : (
        <></>
      )}
      {rays && orb ? (
        <GodRays
          ref={idleOffScreen(orb)}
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
      {look.air ? <Atmosphere scale={scale} octaves={step.atmosphereOctaves} /> : <></>}
      {look.blur && step.motionBlur ? <MotionBlur /> : <></>}
      {focus ? <CloseUpFocus /> : <></>}
      <Bloom
        ref={guarded}
        mipmapBlur
        luminanceThreshold={1}
        luminanceSmoothing={0.25}
        intensity={step.bloomIntensity}
        radius={0.75}
        levels={step.bloomLevels}
      />
      <Vignette offset={0.32} darkness={0.55} />
      {look.eye ? <Exposure /> : <></>}
      <ToneMapping mode={look.agx ? ToneMappingMode.AGX : ToneMappingMode.ACES_FILMIC} />
      {look.film ? <Grade /> : <></>}
    </EffectComposer>
  );
}

/** Cloud shadows, mist and haze from the picture's depth (see atmosphere/). */
function Atmosphere({ scale, octaves }: { scale: number; octaves: number }) {
  const effect = useMemo(() => new AtmosphereEffect(atmosphere, scale), [scale]);
  useEffect(() => effect.setOctaves(octaves), [effect, octaves]);
  useEffect(() => () => effect.dispose(), [effect]);
  useSceneOf(effect);
  return <primitive object={effect} />;
}

/** The effect pass never hands its effects the camera or scene (only EffectComposer.setMainCamera does): we do. */
function useSceneOf(effect: { follow(camera: Camera, scene: Scene): void }) {
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);
  useLayoutEffect(() => {
    effect.follow(camera, scene);
  }, [effect, camera, scene]);
}

/** Camera motion blur (see MotionBlurEffect). */
function MotionBlur() {
  const effect = useMemo(() => new MotionBlurEffect(), []);
  useEffect(() => () => effect.dispose(), [effect]);
  useSceneOf(effect);
  return <primitive object={effect} />;
}

/** Eye adaptation, just before tone mapping (see ExposureEffect). */
function Exposure() {
  const effect = useMemo(() => new ExposureEffect(), []);
  useEffect(() => () => effect.dispose(), [effect]);
  return <primitive object={effect} />;
}

/** Film grading on the tone-mapped picture (see GradeEffect). */
function Grade() {
  const effect = useMemo(() => new GradeEffect(), []);
  useEffect(() => () => effect.dispose(), [effect]);
  return <primitive object={effect} />;
}

/** Depth of field on the camera's target: a faint blur far off at any framing, growing as a close-up comes in. */
function CloseUpFocus() {
  const effect = useRef<DepthOfFieldEffect>(null);
  const attach = useMemo(() => idleWhenHidden(effect), []);
  const controls = useThree((state) => state.controls) as unknown as { target: Vector3; minDistance: number } | null;

  useFrame(({ camera }) => {
    const dof = effect.current;
    if (!dof?.target || !controls) return;
    const distance = camera.position.distanceTo(controls.target);
    const blur = closeUpBlur(distance, controls.minDistance / MIN_ZOOM);
    dof.blendMode.opacity.value = 1;
    dof.target.copy(controls.target);
    dof.bokehScale = Math.max(BASE_BOKEH, MAX_BOKEH * blur);
    dof.cocMaterial.focusRange = distance * (BASE_SHARP_SHARE + (SHARP_SHARE - BASE_SHARP_SHARE) * blur);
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

/** Beyond this, in screen units from the centre, the orb's rays no longer reach into the picture. */
const RAYS_REACH = 1.6;
const projected = new Point();

/** Skips the rays' mask and blur passes while the sun or moon is behind the camera or well off screen. */
function idleOffScreen(orb: Mesh) {
  return (rays: GodRaysEffect | null) => {
    if (!rays || RAYS_PATCHED.has(rays)) return;
    RAYS_PATCHED.add(rays);
    const update = rays.update.bind(rays);
    const strength = rays.blendMode.opacity.value;
    rays.update = (...args) => {
      const camera = (rays as unknown as { camera: Camera }).camera;
      orb.getWorldPosition(projected).project(camera);
      const seen = projected.z < 1 && Math.abs(projected.x) < RAYS_REACH && Math.abs(projected.y) < RAYS_REACH;
      rays.blendMode.opacity.value = seen ? strength : 0;
      if (seen) update(...args);
    };
  };
}

const RAYS_PATCHED = new WeakSet<GodRaysEffect>();
