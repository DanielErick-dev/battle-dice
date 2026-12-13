import type { SamplePlayback } from "./audioEngine";

/** One line at a time on the voice bus: a new one cuts the one still speaking (or still loading). */
export class VoiceSlot {
  private current: SamplePlayback | null = null;

  play(start: () => SamplePlayback): SamplePlayback {
    this.current?.stop();
    const playback = start();
    this.current = playback;
    return playback;
  }

  stop(): void {
    this.current?.stop();
    this.current = null;
  }
}
