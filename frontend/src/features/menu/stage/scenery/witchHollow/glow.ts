import { AdditiveBlending, SpriteMaterial, type Color, type Texture } from "three";

/** A soft additive glow, unaffected by the tone mapping. */
export function glowSprite(map: Texture, color: Color, opacity: number): SpriteMaterial {
  return new SpriteMaterial({
    map,
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
}
