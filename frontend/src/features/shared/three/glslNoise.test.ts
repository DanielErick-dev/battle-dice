import { describe, expect, it } from "vitest";
import { GLSL_NOISE, glslHash, glslValueNoise } from "./glslNoise";

describe("shared GLSL noise", () => {
  it("writes the hash with the caller's own seed, as float literals", () => {
    expect(glslHash("grade", [12.9898, 78.233])).toContain("float gradeHash(vec2 p)");
    expect(glslHash("grade", [12.9898, 78.233])).toContain("vec3(12.9898, 78.233, 12.9898)");
    expect(glslHash("x", [41, 2])).toContain("vec3(41.0, 2.0, 41.0)");
  });

  it("names the noise after the prefix and builds it on that hash", () => {
    const code = glslValueNoise("stone", [269.5, 183.3]);
    expect(code).toContain("float stoneNoise(vec2 p)");
    // Its own definition, and the four corners.
    expect(code.match(/stoneHash\(/g)).toHaveLength(5);
  });

  it("never adds to a corner inside the hash: folded together they round apart, and the pattern tears", () => {
    expect(glslValueNoise("stone", [269.5, 183.3])).not.toMatch(/stoneHash\([^)]*\+/);
  });

  it("never hashes through a sine: on some GPUs that breaks slow patterns into blocks", () => {
    expect(glslHash("mist", [1, 2]) + GLSL_NOISE).not.toContain("sin(");
  });

  it("offers plain hash and noise for whole shaders", () => {
    expect(GLSL_NOISE).toContain("float hash(vec2 p)");
    expect(GLSL_NOISE).toContain("float noise(vec2 p)");
    expect(GLSL_NOISE).toContain("vec3(127.1, 311.7, 127.1)");
  });
});
