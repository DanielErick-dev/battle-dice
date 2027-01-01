import { Color, Mesh, MeshStandardMaterial, type Object3D } from "three";
import { conjure } from "../core/conjured";

const SOOT = new Color("#0d0a09");

/** Hide that fire can blacken and, in the end, eat away in glowing holes. */
export interface Scorch {
  /** `charred` 0 to 1; `left` of it, 1 whole and 0 all gone to ash. */
  burn(charred: number, left: number): void;
  /** What its edges glow with as it goes. */
  ember: Color;
}

const scorched = new WeakMap<Object3D, Scorch>();

/** `model`'s own hide (see creatureRig), patched before it is first drawn; asked twice, it isn't patched twice. */
export function scorch(model: Object3D, size: number): Scorch {
  const known = scorched.get(model);
  if (known) return known;
  const made = patch(model, size);
  scorched.set(model, made);
  return made;
}

/** `size` is the model's longest side. */
function patch(model: Object3D, size: number): Scorch {
  const ember = new Color();
  const hides: { material: MeshStandardMaterial; whole: Color; formed: { value: number } }[] = [];
  model.traverse((node) => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return;
    const formed = conjure(node.material, ember, size);
    formed.value = 1;
    hides.push({ material: node.material, whole: node.material.color.clone(), formed });
  });
  return {
    ember,
    burn(charred, left) {
      for (const { material, whole, formed } of hides) {
        material.color.copy(whole).lerp(SOOT, charred);
        formed.value = left;
      }
    },
  };
}
