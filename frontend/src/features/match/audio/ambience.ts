import type { AudioEngine } from "@/features/shared/audio/audioEngine";
import { Synth } from "@/features/shared/audio/synth";
import { worldNow } from "../scene/environment/world/now";

const CRACKLE_TICK_MS = 70;
/** Chance per tick that the braziers pop. */
const CRACKLE_CHANCE = 0.35;

/** Loudness of the hiss and of the low drumming at full rain. */
const RAIN_HISS = 0.16;
const RAIN_DRUM = 0.11;
const FIRE_RUMBLE = 0.18;

/** Arena soundscape: surf (low-passed noise on two slow LFOs), the rain and, on maps with fires, their rumble and crackles. */
export class Ambience {
  private nodes: AudioScheduledSourceNode[] = [];
  private rainGains: { node: GainNode; level: number }[] = [];
  /** The map burns torches or campfires: rumble and crackles sound only there. */
  private openFires = false;
  private rumble: GainNode | null = null;
  private crackles: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly engine: AudioEngine) {}

  setOpenFires(openFires: boolean): void {
    this.openFires = openFires;
  }

  start(): void {
    const context = this.engine.running;
    const bus = this.engine.bus("ambience");
    const noise = this.engine.noiseBuffer;
    if (this.nodes.length > 0 || !context || !bus || !noise) return;

    this.startSurf(context, bus, noise);
    this.startFireRumble(context, bus, noise);
    this.startRain(context, bus, noise);
    this.crackles = setInterval(() => this.tick(), CRACKLE_TICK_MS);
  }

  stop(): void {
    this.nodes.forEach((node) => node.stop());
    this.nodes = [];
    this.rainGains = [];
    this.rumble = null;
    if (this.crackles !== null) clearInterval(this.crackles);
    this.crackles = null;
  }

  private startSurf(context: AudioContext, bus: AudioNode, noise: AudioBuffer) {
    const source = loopedNoise(context, noise);
    const lowpass = context.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 650;
    const swell = context.createGain();
    swell.gain.value = 0.35;

    // Two slow, unrelated waves so the surf never repeats exactly.
    for (const [frequency, depth] of [
      [0.085, 0.22],
      [0.21, 0.1],
    ] as const) {
      const lfo = context.createOscillator();
      lfo.frequency.value = frequency;
      const amount = context.createGain();
      amount.gain.value = depth;
      lfo.connect(amount).connect(swell.gain);
      lfo.start();
      this.nodes.push(lfo);
    }

    source.connect(lowpass).connect(swell).connect(bus);
    source.start();
    this.nodes.push(source);
  }

  private startFireRumble(context: AudioContext, bus: AudioNode, noise: AudioBuffer) {
    const source = loopedNoise(context, noise);
    const lowpass = context.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 160;
    const gain = context.createGain();
    gain.gain.value = 0;
    this.rumble = gain;
    source.connect(lowpass).connect(gain).connect(bus);
    source.start(0, 0.37);
    this.nodes.push(source);
  }

  /** Rain as two noise bands kept silent until it rains: a bright hiss and a low drumming. */
  private startRain(context: AudioContext, bus: AudioNode, noise: AudioBuffer) {
    for (const [type, frequency, level, offset] of [
      ["highpass", 1400, RAIN_HISS, 0.61],
      ["lowpass", 420, RAIN_DRUM, 0.83],
    ] as const) {
      const source = loopedNoise(context, noise);
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(bus);
      source.start(0, offset);
      this.nodes.push(source);
      this.rainGains.push({ node: gain, level });
    }
  }

  private tick(): void {
    const context = this.engine.running;
    if (context) {
      const rain = worldNow.rain;
      // Eased so a shower swells and fades instead of stepping every tick.
      for (const { node, level } of this.rainGains) node.gain.setTargetAtTime(rain * level, context.currentTime, 0.6);
      this.rumble?.gain.setTargetAtTime(this.openFires ? FIRE_RUMBLE : 0, context.currentTime, 0.6);
      if (rain > 0.2 && Math.random() < rain * 0.3) this.drip(context);
    }
    if (this.openFires) this.crackle();
  }

  /** A single heavy drop on a leaf or a roof, now and then while it rains. */
  private drip(context: AudioContext): void {
    const bus = this.engine.bus("ambience");
    if (!bus) return;
    const synth = new Synth(context, bus, this.engine.noiseBuffer);
    synth.noiseBurst(
      context.currentTime + Math.random() * 0.06,
      0.01,
      2500 + Math.random() * 3000,
      0.03 + Math.random() * 0.05,
    );
  }

  private crackle(): void {
    const context = this.engine.running;
    const bus = this.engine.bus("ambience");
    if (!context || !bus || Math.random() > CRACKLE_CHANCE) return;

    const synth = new Synth(context, bus, this.engine.noiseBuffer);
    const at = context.currentTime + Math.random() * 0.05;
    synth.noiseBurst(at, 0.015 + Math.random() * 0.025, 1800 + Math.random() * 4000, 0.05 + Math.random() * 0.12);
  }
}

function loopedNoise(context: AudioContext, noise: AudioBuffer): AudioBufferSourceNode {
  const source = context.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  return source;
}
