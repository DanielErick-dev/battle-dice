import { describe, expect, it } from "vitest";
import { GLSL_NOISE, glslHash, glslValueNoise } from "./glslNoise";

describe("shared GLSL noise", () => {
  it("writes the hash with the caller's own seed, as float literals", () => {
    expect(glslHash("grade", [12.9898, 78.233])).toBe(
      "float gradeHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }",
    );
    expect(glslHash("x", [41, 2])).toContain("vec2(41.0, 2.0)");
  });

  it("names the noise after the prefix and builds it on that hash", () => {
    const code = glslValueNoise("stone", [269.5, 183.3]);
    expect(code).toContain("float stoneNoise(vec2 p)");
    expect(code.match(/stoneHash\(i/g)).toHaveLength(4);
  });

  it("offers plain hash and noise for whole shaders", () => {
    expect(GLSL_NOISE).toContain("float hash(vec2 p)");
    expect(GLSL_NOISE).toContain("float noise(vec2 p)");
    expect(GLSL_NOISE).toContain("vec2(127.1, 311.7)");
  });
});
