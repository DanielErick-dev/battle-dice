import { describe, expect, it } from "vitest";
import { voiceFilesOf } from "./voices";

describe("voice files of a cast", () => {
  it("gathers a character's ability takes, card lines and kit moments", () => {
    const files = voiceFilesOf(["untamed"]);
    expect(files).toContain("/audio/voices/bjorn/bjorn-untamed-1.mp3");
    expect(files).toContain("/audio/voices/bjorn/bjorn-untamed-2.mp3");
    expect(files).toContain("/audio/voices/bjorn/bjorn-card-avalanche.mp3");
    expect(files).toContain("/audio/voices/bjorn/bjorn-trample-1.mp3");
    expect(files.some((file) => file.includes("/kage/"))).toBe(false);
  });

  it("brings Seraphiel's fallen lines along, since he falls mid-match", () => {
    const files = voiceFilesOf(["seraphielBlessing"]);
    expect(files).toContain("/audio/voices/seraphiel/seraphiel-drag-1.mp3");
    expect(files).toContain("/audio/voices/seraphiel/seraphiel-card-ashAura.mp3");
    expect(files).toContain("/audio/voices/seraphiel/seraphiel-fell.mp3");
  });

  it("lists each file once and nothing for a voiceless cast", () => {
    const files = voiceFilesOf(["fairyBloom", "fairyBloom"]);
    expect(new Set(files).size).toBe(files.length);
    expect(voiceFilesOf(["theVoid"])).toEqual([]);
  });
});
