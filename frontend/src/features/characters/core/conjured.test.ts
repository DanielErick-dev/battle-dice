import { describe, expect, it } from "vitest";
import { Color, MeshStandardMaterial, ShaderLib, type WebGLProgramParametersWithUniforms } from "three";
import { conjure } from "./conjured";

describe("a conjured prop's material", () => {
  const material = new MeshStandardMaterial();
  const plainKey = material.customProgramCacheKey();
  const formed = conjure(material, new Color("red"), 2);
  const { vertexShader, fragmentShader } = ShaderLib.standard;
  const shader = { uniforms: {}, vertexShader, fragmentShader } as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, null as never);

  it("finds both places it writes to in three's own shader", () => {
    expect(shader.vertexShader).toContain("vAsModelled = position;");
    expect(shader.fragmentShader).toContain("if (left < 0.0) discard;");
  });

  it("is driven by the uniform handed back, and never shares a program with a plain material", () => {
    expect(shader.uniforms.uFormed).toBe(formed);
    expect(material.customProgramCacheKey()).not.toBe(plainKey);
  });
});
