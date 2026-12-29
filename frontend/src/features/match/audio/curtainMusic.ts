import type { AudioEngine } from "@/features/shared/audio/audioEngine";

const SCORE = "/audio/charge.mp3";
/** The length scripts/film/score.mjs says it loops at: sixteen bars at 126 beats a minute. */
export const SCORE_LOOP_SECONDS = (60 / 126) * 4 * 16;
/** One curtain gives way to the next (placeholder → table) well within this: the score plays on through both. */
export const LINGER_MS = 700;
/** Long enough for the engine's own fade after muting. */
export const FADE_MS = 900;

type ScoreEngine = Pick<AudioEngine, "unlock" | "onRunning" | "playSample" | "setMuted" | "dispose">;

/** The loading film's soundtrack: plays while any curtain holds it, then fades out and lets its engine go. */
export class CurtainMusic<Engine extends ScoreEngine> {
  private engine: Engine | null = null;
  private holders = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly createEngine: () => Engine) {}

  /** The engine playing now, to follow the player's volume settings; release it with the returned function. */
  hold(): { engine: Engine; release: () => void } {
    this.holders++;
    clearTimeout(this.timer);
    const engine = this.engine ?? this.start();
    // Caught mid-fade by a new curtain.
    engine.setMuted(false);
    let held = true;
    return {
      engine,
      release: () => {
        if (!held) return;
        held = false;
        if (--this.holders === 0) this.timer = setTimeout(() => this.fade(), LINGER_MS);
      },
    };
  }

  private start(): Engine {
    const engine = this.createEngine();
    this.engine = engine;
    let playing = false;
    engine.onRunning(() => {
      if (playing) return;
      playing = true;
      engine.playSample(SCORE, "music", 0, SCORE_LOOP_SECONDS);
    });
    engine.unlock();
    return engine;
  }

  private fade(): void {
    this.engine?.setMuted(true);
    this.timer = setTimeout(() => {
      this.engine?.dispose();
      this.engine = null;
    }, FADE_MS);
  }
}
