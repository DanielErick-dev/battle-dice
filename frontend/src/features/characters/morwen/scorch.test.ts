import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import { scorch } from "./scorch";

const creature = (material: MeshStandardMaterial) => new Group().add(new Mesh(new BoxGeometry(), material));

describe("scorched hide", () => {
  it("patches a model only once, however often it is asked (strict mode asks twice)", () => {
    const material = new MeshStandardMaterial();
    const model = creature(material);
    const first = scorch(model, 2);
    const patched = material.onBeforeCompile;
    expect(scorch(model, 2)).toBe(first);
    expect(material.onBeforeCompile).toBe(patched);
  });

  it("goes black with the fire and back to its own colour once it is out", () => {
    const material = new MeshStandardMaterial({ color: "#5f8a3c" });
    const hide = scorch(creature(material), 2);
    const whole = material.color.clone();
    hide.burn(1, 1);
    expect(material.color.r + material.color.g + material.color.b).toBeLessThan(0.05);
    hide.burn(0, 1);
    expect(material.color.equals(whole)).toBe(true);
  });
});
