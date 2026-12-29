export type AudioBus = "sfx" | "voice" | "music" | "ambience";

const BUS_VOLUME: Record<AudioBus, number> = {
  sfx: 1,
  voice: 1,
  music: 0.32,
  ambience: 0.55,
};
/** Buses that only follow the global mute; the rest also go quiet with the music switched off. */
const ALWAYS_ON: readonly AudioBus[] = ["sfx", "voice"];
const FADE_SECONDS = 0.4;
/** Where in a looped recording each new pass starts. */
const LOOP_FROM = 0.1;

/** A recording asked to play: `played` resolves once it starts (false if it never will); `stop` cuts it or calls it off. */
export interface SamplePlayback {
  readonly played: Promise<boolean>;
  stop: () => void;
}

/** What the player set: the global mute, the music switch and the two volume sliders (0 to 1). */
export interface AudioMix {
  muted: boolean;
  musicEnabled: boolean;
  sound: number;
  music: number;
}

/** A bus's gain: its own level times its slider (effects and voices on "sound", music and ambience on "music"). */
export function busVolume(name: AudioBus, mix: AudioMix): number {
  if (mix.muted) return 0;
  const alwaysOn = ALWAYS_ON.includes(name);
  if (!alwaysOn && !mix.musicEnabled) return 0;
  return BUS_VOLUME[name] * clampLevel(alwaysOn ? mix.sound : mix.music);
}

function clampLevel(level: number): number {
  return Number.isFinite(level) ? Math.min(Math.max(level, 0), 1) : 1;
}

/** One AudioContext split into buses muted independently. Browsers only start it after a user gesture: call `unlock` from an input handler. */
export class AudioEngine {
  private context: AudioContext | null = null;
  private readonly buses = new Map<AudioBus, GainNode>();
  private noise: AudioBuffer | null = null;
  private readonly mix: AudioMix = { muted: false, musicEnabled: true, sound: 1, music: 1 };
  private readonly readyListeners = new Set<() => void>();
  /** Decoded recordings by URL; null for a missing file, so it isn't fetched again. */
  private readonly samples = new Map<string, Promise<AudioBuffer | null>>();

  unlock(): void {
    const context = this.ensureContext();
    // Rejects if dispose closes the context first (React's dev remount does exactly that).
    if (context?.state === "suspended") context.resume().catch(() => undefined);
  }

  /** The context, only once it's actually playing. */
  get running(): AudioContext | null {
    return this.context?.state === "running" ? this.context : null;
  }

  bus(name: AudioBus): GainNode | null {
    return this.buses.get(name) ?? null;
  }

  /** One second of white noise, shared by every noise-based sound. */
  get noiseBuffer(): AudioBuffer | null {
    return this.noise;
  }

  setMuted(muted: boolean): void {
    this.mix.muted = muted;
    this.applyVolumes();
  }

  setMusicEnabled(enabled: boolean): void {
    this.mix.musicEnabled = enabled;
    this.applyVolumes();
  }

  /** The two sliders, each from 0 to 1. */
  setLevels(sound: number, music: number): void {
    this.mix.sound = sound;
    this.mix.music = music;
    this.applyVolumes();
  }

  /** Plays the recording at `url` `delay` seconds from now; `played` is false if not running or not loadable. Loops back every `loopSeconds`, if given. */
  playSample(url: string, bus: AudioBus, delay = 0, loopSeconds?: number): SamplePlayback {
    let stopped = false;
    let source: AudioBufferSourceNode | null = null;
    const start = async (): Promise<boolean> => {
      const context = this.running;
      const output = this.bus(bus);
      if (!context || !output) return false;
      const requested = context.currentTime;
      const buffer = await this.sample(context, url);
      // Called off while it was still fetching or decoding.
      if (!buffer || stopped) return false;
      source = context.createBufferSource();
      source.buffer = buffer;
      if (loopSeconds) {
        // Not at zero: an mp3 opens with a sliver of silence.
        source.loopStart = LOOP_FROM;
        source.loopEnd = LOOP_FROM + loopSeconds;
        source.loop = true;
      }
      source.connect(output);
      // Loading may have eaten into the delay.
      source.start(Math.max(context.currentTime, requested + delay));
      return true;
    };
    return {
      played: start(),
      stop: () => {
        stopped = true;
        source?.stop();
        source?.disconnect();
      },
    };
  }

  /** Fetches and decodes recordings ahead, so their first play isn't late; a no-op before the context exists. */
  preload(urls: Iterable<string>): void {
    const context = this.context;
    if (!context || context.state === "closed") return;
    for (const url of urls) void this.sample(context, url);
  }

  private sample(context: AudioContext, url: string): Promise<AudioBuffer | null> {
    let loading = this.samples.get(url);
    if (!loading) {
      loading = fetch(url)
        .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(url))))
        .then((data) => context.decodeAudioData(data))
        .catch(() => null);
      this.samples.set(url, loading);
    }
    return loading;
  }

  /** Runs `listener` whenever the context starts running (and right away if it already is). */
  onRunning(listener: () => void): () => void {
    this.readyListeners.add(listener);
    if (this.running) listener();
    return () => this.readyListeners.delete(listener);
  }

  dispose(): void {
    this.readyListeners.clear();
    this.context?.close().catch(() => undefined);
    this.context = null;
    this.buses.clear();
    this.samples.clear();
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    if (typeof window === "undefined" || !("AudioContext" in window)) return null;

    const context = new AudioContext();
    const compressor = context.createDynamicsCompressor();
    compressor.connect(context.destination);
    for (const name of Object.keys(BUS_VOLUME) as AudioBus[]) {
      const gain = context.createGain();
      gain.gain.value = this.targetVolume(name);
      gain.connect(compressor);
      this.buses.set(name, gain);
    }
    this.noise = createNoiseBuffer(context);
    context.addEventListener("statechange", () => {
      if (context.state === "running") this.readyListeners.forEach((listener) => listener());
    });

    this.context = context;
    return context;
  }

  private targetVolume(name: AudioBus): number {
    return busVolume(name, this.mix);
  }

  private applyVolumes(): void {
    const context = this.context;
    if (!context) return;
    for (const [name, gain] of this.buses) {
      gain.gain.setTargetAtTime(this.targetVolume(name), context.currentTime, FADE_SECONDS / 3);
    }
  }
}

function createNoiseBuffer(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
