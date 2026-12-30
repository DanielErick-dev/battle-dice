import { AnimationMixer, LoopOnce, LoopRepeat, type AnimationAction, type AnimationClip, type Object3D } from "three";

export interface PlayOptions {
  once?: boolean;
  speed?: number;
  /** Seconds to blend in over the clip before. */
  fade?: number;
}

/** Plays an animated prop's own clips from a frame loop (figures have CharacterModel). */
export interface ClipPlayer<Clip extends string> {
  /** Switches to `clip` (asked every frame: only a change restarts it). `key` replays a one-shot. */
  play(clip: Clip, options?: PlayOptions, key?: unknown): void;
  update(delta: number): void;
  release(): void;
}

export function clipPlayer<Clip extends string>(
  model: Object3D,
  animations: readonly AnimationClip[],
): ClipPlayer<Clip> {
  const mixer = new AnimationMixer(model);
  let playing: AnimationAction | null = null;
  let known: { clip: Clip; key: unknown } | null = null;
  return {
    play(clip, { once = false, speed = 1, fade = 0.22 } = {}, key = null) {
      if (known?.clip === clip && known.key === key) {
        playing?.setEffectiveTimeScale(speed);
        return;
      }
      const animation = animations.find(({ name }) => name === clip);
      if (!animation) return;
      const next = mixer.clipAction(animation);
      next.reset().setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
      next.clampWhenFinished = once;
      next.setEffectiveTimeScale(speed).setEffectiveWeight(1).play();
      if (playing && playing !== next) playing.crossFadeTo(next, fade, false);
      playing = next;
      known = { clip, key };
    },
    update: (delta) => void mixer.update(delta),
    release() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      playing = null;
      known = null;
    },
  };
}
