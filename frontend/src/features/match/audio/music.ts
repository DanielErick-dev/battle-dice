import type { AudioEngine } from "@/features/shared/audio/audioEngine";
import { Synth } from "@/features/shared/audio/synth";
import { notesAt, STEP_SECONDS, type Note } from "./score";

/** How far ahead notes are scheduled, and how often the scheduler wakes up. */
const LOOKAHEAD_SECONDS = 0.15;
const TICK_MS = 40;

/** A slow, dark loop composed on the fly (see score.ts): drone, drifting pads, far-off bells and a heartbeat. */
export class GenerativeMusic {
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextStepAt = 0;
  private step = 0;
  private echo: GainNode | null = null;

  constructor(private readonly engine: AudioEngine) {}

  start(): void {
    const context = this.engine.running;
    const bus = this.engine.bus("music");
    if (this.timer !== null || !context || !bus) return;

    this.echo = createEcho(context, bus);
    this.nextStepAt = context.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), TICK_MS);
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.echo?.disconnect();
    this.echo = null;
  }

  private schedule(): void {
    const context = this.engine.running;
    const bus = this.engine.bus("music");
    if (!context || !bus || !this.echo) return;

    const dry = new Synth(context, bus, this.engine.noiseBuffer);
    const wet = new Synth(context, this.echo, null);
    // A tab left in the background wakes late: skip what's past instead of playing it all at once.
    while (this.nextStepAt < context.currentTime - STEP_SECONDS) this.skipStep();
    while (this.nextStepAt < context.currentTime + LOOKAHEAD_SECONDS) {
      for (const note of notesAt(this.step, Math.random)) playNote(note, this.nextStepAt + note.delay, dry, wet);
      this.skipStep();
    }
  }

  private skipStep(): void {
    this.nextStepAt += STEP_SECONDS;
    this.step++;
  }
}

function playNote({ voice, midi, seconds }: Note, at: number, dry: Synth, wet: Synth): void {
  const pitch = hz(midi);
  switch (voice) {
    case "drone":
      dry.tone(at, seconds, pitch, pitch, "triangle", 0.34, { lowpass: 260, attack: 2 });
      break;
    case "pad":
      for (const detune of [-9, 9]) {
        dry.tone(at, seconds, pitch, pitch, "sawtooth", 0.07, { lowpass: 520, attack: 3, detune });
      }
      break;
    case "bell":
      wet.tone(at, seconds, pitch, pitch, "sine", 0.1);
      // A bell's upper partial isn't a whole multiple of its pitch.
      wet.tone(at, seconds * 0.4, pitch * 2.76, pitch * 2.76, "sine", 0.025);
      break;
    case "heart":
      dry.tone(at, seconds, 62, 34, "sine", 0.5);
      break;
    case "breath":
      dry.noiseSweep(at, seconds, 240, 620, 0.05, 2.5);
      break;
  }
}

/** Input that plays dry and through a long feedback delay, so the bells ring as if across a valley. */
function createEcho(context: AudioContext, output: AudioNode): GainNode {
  const input = context.createGain();
  const delay = context.createDelay(2);
  delay.delayTime.value = STEP_SECONDS * 1.5;
  const feedback = context.createGain();
  feedback.gain.value = 0.5;
  const damping = context.createBiquadFilter();
  damping.type = "lowpass";
  damping.frequency.value = 1800;

  input.connect(output);
  input.connect(delay);
  delay.connect(damping).connect(feedback).connect(delay);
  damping.connect(output);
  return input;
}

function hz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}
