import { MeshStandardMaterial, SkinnedMesh, Vector4, type Object3D } from "three";
import type { Element } from "@/game/domain/types";

/** How brightly each element's runes burn on a figure, and the element in his hands right now. */
export interface Runes {
  light: Vector4;
  bending: Element | null;
}

/** Each element's place in the light. */
export const RUNE_AXIS = { water: "x", fire: "y", earth: "z", wind: "w" } as const satisfies Record<Element, string>;

// Told apart by their paint: nothing else on him is that blue, that orange, that green or that white.
const GLOW = /* glsl */ `#include <emissivemap_fragment>
  // As the eye sees it: in linear light his tanned skin passes for orange.
  vec3 runePaint = pow(diffuseColor.rgb, vec3(1.0 / 2.2));
  float runeTop = max(runePaint.r, max(runePaint.g, runePaint.b));
  float runeLow = min(runePaint.r, min(runePaint.g, runePaint.b));
  float runeVivid = smoothstep(0.74, 0.92, (runeTop - runeLow) / max(runeTop, 0.001));
  float runeWater = smoothstep(0.04, 0.2, runePaint.b - runePaint.r) * smoothstep(0.35, 0.6, runePaint.b);
  float runeFire = runeVivid * smoothstep(0.6, 0.85, runePaint.r) * step(runePaint.b, runePaint.g);
  float runeEarth = smoothstep(0.12, 0.3, runePaint.g - max(runePaint.r, runePaint.b)) * smoothstep(0.4, 0.6, runePaint.g);
  float runeWind = smoothstep(0.78, 0.92, runeLow);
  totalEmissiveRadiance += diffuseColor.rgb * (runeWater * uRunes.x + runeFire * uRunes.y + runeEarth * uRunes.z + runeWind * uRunes.w);`;

/** The runes painted on a figure's skin, made to glow: its materials (its own copies) are patched the first time. */
export function runesOf(figure: Object3D): Runes {
  const known = figure.userData.runes as Runes | undefined;
  if (known) return known;
  const runes: Runes = { light: new Vector4(), bending: null };
  figure.userData.runes = runes;
  figure.traverse((node) => {
    // Only his body: what hangs from his hands may share its material with another figure, patched over and over.
    if (!(node instanceof SkinnedMesh) || !(node.material instanceof MeshStandardMaterial)) return;
    const material = node.material;
    const [compile, key] = [material.onBeforeCompile, material.customProgramCacheKey.bind(material)];
    // Read before the patch below: three's own key is the source of whatever onBeforeCompile is by then.
    const before = key();
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer);
      shader.uniforms.uRunes = { value: runes.light };
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec4 uRunes;")
        .replace("#include <emissivemap_fragment>", GLOW);
    };
    material.customProgramCacheKey = () => `runes:${before}`;
    material.needsUpdate = true;
  });
  return runes;
}
