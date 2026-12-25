import type { Material } from "three";
import { glslValueNoise } from "@/features/shared/three/glslNoise";
import { groundPhoto } from "../../environment/island/groundTextures";
import { withSurface, WRAPPED_PHOTO } from "./surface";

/** Average colour of the paving photo (linear), measured once, and of the rock photo's brightness. */
const PAVING_MEAN = "vec3(0.4512, 0.3447, 0.1973)";
const ROCK_LUMA = 0.111;

const HEAD = /* glsl */ `
uniform sampler2D pavingPhoto;
uniform sampler2D pavingRelief;
uniform sampler2D rockPhoto;
uniform sampler2D rockRelief;
${WRAPPED_PHOTO}
${glslValueNoise("marble", [157.3, 89.1])}
float marbleCloud(vec2 p) {
  return marbleNoise(p) * 0.5 + marbleNoise(p * 2.1 + 5.0) * 0.28 + marbleNoise(p * 4.7 + 9.0) * 0.14 + marbleNoise(p * 10.0) * 0.08;
}
// A vein runs where the clouded stone crosses its middle: thin, branching, fading in and out.
float marbleVein(vec2 p, float width) {
  float bent = marbleCloud(p + marbleCloud(p * 1.3 + 20.0) * 1.6);
  return (1.0 - smoothstep(0.0, width, abs(bent - 0.5))) * smoothstep(0.35, 0.7, marbleNoise(p * 0.6 + 40.0));
}
// Laid as paving where it faces the sky, carved everywhere else; rough rock underneath.
float pavedShare() { return smoothstep(0.9, 0.98, normalize(vSurfaceNormal).y); }
float rockShare() { return 1.0 - smoothstep(-0.45, -0.1, normalize(vSurfaceNormal).y); }
`;

const COLOUR = /* glsl */ `
{
  vec2 p = vSurfaceWorld.xz + vSurfaceWorld.y * vec2(0.8, 0.55);
  float grey = max(marbleVein(p * 0.7, 0.035), marbleVein(p * 1.9 + 7.0, 0.03) * 0.5);
  float smoke = marbleCloud(p * 0.5 + 60.0);
  vec3 stone = diffuseColor.rgb * (0.94 + smoke * 0.14);
  stone = mix(stone, stone * vec3(0.5, 0.53, 0.6), grey * 0.6);
  float gold = marbleVein(p * 0.45 + 90.0, 0.008);
  stone = mix(stone, vec3(0.6, 0.42, 0.16), gold * 0.7);
  // The photo's slabs, joints and pits, its beige left out.
  vec3 laid = texture2D(pavingPhoto, vSurfaceWorld.xz / 4.2).rgb / ${PAVING_MEAN};
  stone *= mix(vec3(1.0), pow(mix(vec3(photoLuma(laid)), laid, 0.25), vec3(1.1)), pavedShare() * 0.85);
  float rock = photoLuma(wrappedPhoto(rockPhoto, vSurfaceWorld / 2.2)) / ${ROCK_LUMA.toFixed(3)};
  diffuseColor.rgb = mix(stone, vec3(0.5, 0.45, 0.38) * rock * (0.75 + 0.5 * marbleCloud(vec2(vSurfaceWorld.y * 3.0, p.x * 0.4))), rockShare());
}
`;

const ROUGHNESS = /* glsl */ `
roughnessFactor = mix(roughnessFactor + (marbleNoise(vSurfaceWorld.xz * 2.3) - 0.5) * 0.2, 0.95, rockShare());
`;

const RELIEF = /* glsl */ `
{
  vec2 laid = (texture2D(pavingRelief, vSurfaceWorld.xz / 4.2).xy * 2.0 - 1.0) * pavedShare();
  vec3 bump = vec3(laid.x, 0.0, -laid.y) * 0.8 + wrappedBump(rockRelief, vSurfaceWorld / 2.2) * rockShare();
  normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz);
}
`;

/** White marble: photographed paving underfoot, veined where it's carved, rough rock on undersides. */
export function withMarble<T extends Material>(material: T): T {
  return withSurface(material, {
    key: "marble",
    uniforms: {
      pavingPhoto: { value: groundPhoto("/textures/realm/paving.webp", true) },
      pavingRelief: { value: groundPhoto("/textures/realm/paving-normal.webp", false) },
      rockPhoto: { value: groundPhoto("/textures/ground/rock.webp", true) },
      rockRelief: { value: groundPhoto("/textures/ground/rock-normal.webp", false) },
    },
    head: HEAD,
    colour: COLOUR,
    roughness: ROUGHNESS,
    relief: RELIEF,
  });
}
