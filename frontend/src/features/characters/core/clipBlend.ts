/** Crossfades that start from where each clip's weight is now, so a switch mid-blend never jumps (see CharacterModel). */

/** The bits of an AnimationAction a blend touches. */
export interface Blendable {
  getEffectiveWeight(): number;
  setEffectiveWeight(weight: number): unknown;
  stop(): unknown;
}

interface Fade {
  from: number;
  to: number;
  elapsed: number;
  duration: number;
}

export class ClipBlend<Action extends Blendable> {
  private readonly fades = new Map<Action, Fade>();
  private readonly live = new Set<Action>();

  /** Fades `next` in and everything else out over `seconds`, each from its current weight. */
  switchTo(next: Action, seconds: number): void {
    for (const action of this.live) if (action !== next) this.fade(action, 0, seconds);
    this.live.add(next);
    this.fade(next, 1, seconds);
  }

  /** Moves every fade on; clips faded out are stopped. */
  step(delta: number): void {
    for (const [action, fade] of this.fades) {
      fade.elapsed += delta;
      const t = fade.duration > 0 ? Math.min(1, fade.elapsed / fade.duration) : 1;
      // Every fade shares the same curve, so the weights still add up to one through a blend.
      action.setEffectiveWeight(fade.from + (fade.to - fade.from) * t * t * (3 - 2 * t));
      if (t < 1) continue;
      this.fades.delete(action);
      if (fade.to === 0) {
        action.stop();
        this.live.delete(action);
      }
    }
  }

  /** Forgets every clip (the mixer was emptied). */
  clear(): void {
    this.fades.clear();
    this.live.clear();
  }

  private fade(action: Action, to: number, seconds: number): void {
    this.fades.set(action, { from: action.getEffectiveWeight(), to, elapsed: 0, duration: seconds });
  }
}
