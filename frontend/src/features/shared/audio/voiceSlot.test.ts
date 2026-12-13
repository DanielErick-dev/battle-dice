import { describe, expect, it } from "vitest";
import type { SamplePlayback } from "./audioEngine";
import { VoiceSlot } from "./voiceSlot";

function playback(stopped: string[], name: string): () => SamplePlayback {
  return () => ({ played: Promise.resolve(true), stop: () => void stopped.push(name) });
}

describe("voice slot", () => {
  it("cuts the line still speaking when a new one starts", () => {
    const stopped: string[] = [];
    const slot = new VoiceSlot();
    slot.play(playback(stopped, "first"));
    expect(stopped).toEqual([]);
    slot.play(playback(stopped, "second"));
    expect(stopped).toEqual(["first"]);
  });

  it("stops the current line once, and nothing after that", () => {
    const stopped: string[] = [];
    const slot = new VoiceSlot();
    slot.play(playback(stopped, "only"));
    slot.stop();
    slot.stop();
    expect(stopped).toEqual(["only"]);
  });
});
