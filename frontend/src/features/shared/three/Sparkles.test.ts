import { describe, expect, it } from "vitest";
import { BufferGeometry, Points, ShaderMaterial } from "three";
import { guard } from "./Sparkles";

describe("guarded sparkles", () => {
  it("keeps the glow from dividing by zero at a point's centre", () => {
    const material = new ShaderMaterial({
      fragmentShader: "float strength = 0.05 / distanceToCenter - 0.1;",
    });
    guard(new Points(new BufferGeometry(), material));
    expect(material.fragmentShader).toContain("max(distanceToCenter, 0.05)");
    guard(new Points(new BufferGeometry(), material));
    expect(material.fragmentShader.match(/max\(/g)).toHaveLength(1);
  });
});
