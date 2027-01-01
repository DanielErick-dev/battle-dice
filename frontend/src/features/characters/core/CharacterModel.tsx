"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import {
  AnimationMixer,
  type AnimationClip,
  Box3,
  LoopOnce,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type AnimationAction,
  type Object3D,
} from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { CharacterClip, ClipLengths } from "..";
import { HeadCrown } from "../accessories/HeadCrown";
import type { LookStyle } from "../looks";
import { LookSparks } from "../looks/LookSparks";
import { CHARACTER_CLIPS, CLIP_PLAYBACK, clipToPlay, crossfadeSeconds, shownSeconds } from "./clipPlayback";
import { ClipBlend } from "./clipBlend";
import { bodyOf, FarBody, farTriangles } from "./farBody";
import { prepareFigure } from "./figureMaterials";
import { withStruckLight } from "./struckLight";
import { useMitten } from "./mitten";
import { steadyNeck } from "./steadyNeck";
import { strandsOf } from "./strands";
import { enableKtx2 } from "@/features/shared/three/ktx2";

interface CharacterModelProps {
  url: string;
  /** Height the figure is scaled to, in world units. */
  height: number;
  /** Clip to play, read every frame so movement code can switch it without re-rendering. */
  clip: RefObject<CharacterClip>;
  /** Told the length of each clip the model has (so also which it has), once it's loaded. */
  onClipLengths?: (lengths: ClipLengths) => void;
  /** Playback speed of the intro for this character, on top of CLIP_PLAYBACK (1 by default). */
  introSpeed?: number;
  /** Drawn as a translucent apparition glowing in this colour instead of its own textures. */
  ghost?: string;
  /** Charred and smouldering: Seraphiel after the Fall, until he has a model of his own. */
  fallen?: boolean;
  /** The outfit they wear (see looks/); their original without one. Keep it the same object between renders. */
  look?: LookStyle | null;
  /** Animation speed on top of each clip's own, read every frame (a hit's freeze, a run slowing to a stop). */
  speed?: RefObject<number>;
  /** The light a hit throws on the figure (0 to 1), read every frame. */
  flash?: RefObject<number>;
  /** Extras bound to the figure's own skeleton (e.g. EnergyBlades in its hands). */
  children?: (figure: Object3D) => ReactNode;
}

/** Each instance clones the skeleton so several players can share one model file; missing clips are ignored. */
export function CharacterModel({
  url,
  height,
  clip,
  onClipLengths,
  introSpeed = 1,
  ghost,
  fallen = false,
  look = null,
  speed,
  flash,
  children,
}: CharacterModelProps) {
  const { scene: source, animations } = useGLTF(url);
  const figure = useMemo(() => prepareFigure(source, ghost, fallen, look?.stains), [source, ghost, fallen, look]);
  const scale = useMemo(() => height / modelHeight(source), [source, height]);
  const lift = useMemo(() => soleLift(source, animations), [source, animations]);
  const mixer = useMemo(() => new AnimationMixer(figure), [figure]);
  const clips = useMemo(
    () => new Map(animations.map((clip) => [clip.name, clip.name === "ouch" ? steadyNeck(clip) : clip])),
    [animations],
  );
  const playing = useRef<CharacterClip | null>(null);
  // Emptied with the mixer whenever the figure changes (see the cleanup below).
  const blend = useMemo(() => new ClipBlend<AnimationAction>(), []);
  const strands = useMemo(() => strandsOf(figure), [figure]);
  const flashing = useMemo(() => flashable(figure), [figure]);
  const flashShown = useRef(0);
  const leftHand = useMitten(figure, "Left");
  const rightHand = useMitten(figure, "Right");

  /** Asked for on every switch, not kept: `uncacheRoot` on a remount (dev double-mount) recreates actions. */
  const actionFor = (name: CharacterClip): AnimationAction | undefined => {
    const animation = clips.get(name);
    if (!animation) return undefined;
    let action = mixer.clipAction(animation);
    // Restarting a one-shot still fading out would yank its pose back to frame 0 (or drop it to the bind pose).
    if (CLIP_PLAYBACK[name].once && fading(action)) {
      const other = mixer.clipAction(twinOf(animation));
      if (!fading(other) || other.getEffectiveWeight() < action.getEffectiveWeight()) action = other;
    }
    if (CLIP_PLAYBACK[name].once) {
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    return action;
  };

  useEffect(() => {
    const lengths: ClipLengths = {};
    for (const name of CHARACTER_CLIPS) {
      const duration = clips.get(name)?.duration;
      // As long as it's shown on screen (one-shots hand over a little early), at this character's intro speed.
      if (duration !== undefined) lengths[name] = shownSeconds(name, duration) / (name === "intro" ? introSpeed : 1);
    }
    onClipLengths?.(lengths);
  }, [clips, onClipLengths, introSpeed]);

  useEffect(
    () => () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(figure);
      blend.clear();
      // Each figure owns its material copies (see prepareFigure); three uploads them again if it mounts again.
      flashing.forEach(({ material }) => material.dispose());
      // Played again from scratch if this figure mounts again.
      playing.current = null;
    },
    [mixer, figure, flashing, blend],
  );

  // Found before its props hang on the figure too.
  const body = useMemo(() => bodyOf(figure), [figure]);
  const farBody = useRef<FarBody | null>(null);
  useEffect(() => {
    let gone = false;
    if (body)
      void farTriangles(url).then((triangles) => {
        if (triangles && !gone) farBody.current = new FarBody(body, triangles);
      });
    return () => {
      gone = true;
      farBody.current = null;
    };
  }, [body, url]);

  useFrame(({ camera, size, viewport }, delta) => {
    farBody.current?.step(figure, height, camera, size.height * viewport.dpr);
    const wanted = clipToPlay(clip.current, (name) => clips.has(name), playing.current);
    if (wanted !== playing.current) {
      const next = actionFor(wanted);
      if (next) {
        // A loop still fading out (back to the run a moment after stopping) carries on where it is instead of restarting.
        const weight = next.isRunning() ? next.getEffectiveWeight() : 0;
        if (CLIP_PLAYBACK[wanted].once || weight < 0.01) next.reset();
        next
          .setEffectiveTimeScale(CLIP_PLAYBACK[wanted].speed * (wanted === "intro" ? introSpeed : 1))
          .setEffectiveWeight(weight)
          .play();
        blend.switchTo(next, playing.current ? crossfadeSeconds(playing.current, wanted) : 0);
      }
      playing.current = wanted;
    }
    const step = delta * (speed?.current ?? 1);
    blend.step(step);
    mixer.update(step);
    strands?.step(step);
    // At rest until whatever is in them closes them, later in the frame.
    leftHand?.close(0);
    rightHand?.close(0);
    const glow = flash?.current ?? 0;
    if (glow !== flashShown.current) {
      flashShown.current = glow;
      flashing.forEach(({ light }) => {
        light.value = glow;
      });
    }
    // Ahead of everything worn or held, which would otherwise follow the pose of the frame before.
  }, POSE_FIRST);

  return (
    <primitive object={figure} scale={scale} position-y={lift * scale} name="personagem">
      {children?.(figure)}
      {look?.sparks && <LookSparks color={look.sparks} />}
      {look?.crown && (
        <Suspense fallback={null}>
          <HeadCrown figure={figure} crown={look.crown} />
        </Suspense>
      )}
    </primitive>
  );
}

/** Before the hooks without a priority; below zero React Three Fiber still draws by itself. */
const POSE_FIRST = -1;

/** A second copy of each one-shot, for playing it again while the first is still fading out (actions are per figure). */
const TWINS = new WeakMap<AnimationClip, AnimationClip>();

function twinOf(clip: AnimationClip): AnimationClip {
  let twin = TWINS.get(clip);
  if (!twin) {
    twin = clip.clone();
    TWINS.set(clip, twin);
  }
  return twin;
}

/** Still showing on the figure: scheduled in the mixer with some weight left (a clamped one-shot counts). */
function fading(action: AnimationAction): boolean {
  return action.isScheduled() && action.getEffectiveWeight() > 0.01;
}

/** The figure's lit materials, each with the light a hit throws on it. */
function flashable(figure: Object3D) {
  const found: { material: MeshStandardMaterial; light: { value: number } }[] = [];
  figure.traverse((node) => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return;
    const material = node.material;
    if (found.some((entry) => entry.material === material)) return;
    found.push({ material, light: withStruckLight(material) });
  });
  return found;
}

/** Height of the model in its own units (Meshy exports stand 1.7 tall), without a crown over it (manifest.mjs, `bodyTop`). */
function modelHeight(source: Object3D): number {
  const body: unknown = source.userData.bodyHeight;
  if (typeof body === "number") return body;
  return new Box3().setFromObject(source).getSize(new Vector3()).y || 1;
}

const LIFTS = new WeakMap<Object3D, number>();

/** How far the soles sink under the origin in the idle's first frame, in model units (see the README). */
function soleLift(source: Object3D, animations: readonly AnimationClip[]): number {
  const known = LIFTS.get(source);
  if (known !== undefined) return known;
  const idle = animations.find((animation) => animation.name === "idle");
  const posed = cloneSkinned(source);
  // Measured before the mixer is let go: stopping it puts the bones back in their bind pose.
  const mixer = new AnimationMixer(posed);
  if (idle) mixer.clipAction(idle).play().getMixer().setTime(0);
  posed.updateMatrixWorld(true);
  const lowest = new Box3().setFromObject(posed, true).min.y;
  mixer.uncacheRoot(posed);
  const lift = Math.max(0, -lowest);
  LIFTS.set(source, lift);
  return lift;
}

/** Starts downloading a model before it's needed (e.g. as a match opens). */
export function preloadCharacterModel(url: string): void {
  enableKtx2();
  useGLTF.preload(url);
  void farTriangles(url);
}
