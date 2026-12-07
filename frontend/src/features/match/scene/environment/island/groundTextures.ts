import {
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Material,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from "three";

/** Photographed ground (Poly Haven, CC0); rock is wrapped from three sides so cliffs aren't smeared (see README). */
const SURFACES = ["grass", "sand", "earth", "rock", "snow"] as const;
export type Surface = (typeof SURFACES)[number];
/** Which vertex weight each surface reads (see ground.ts): `groundCover` xyz, then `groundCoverHigh` xy. */
const WEIGHT: Record<Surface, string> = {
  grass: "vGroundCover.x",
  sand: "vGroundCover.y",
  earth: "vGroundCover.z",
  rock: "vGroundCoverHigh.x",
  snow: "vGroundCoverHigh.y",
};
/** Wrapped round from three sides instead of laid flat from above. */
const WRAPPED: ReadonlySet<Surface> = new Set(["rock"]);

/** World units one copy spans; a second copy, this much larger and turned, breaks up the repeats. */
const TILE: Record<Surface, number> = { grass: 4.5, sand: 3.5, earth: 4, rock: 6, snow: 7 };
const WIDE = 4.3;
/** Each photo's average colour (linear), measured once: dividing by it leaves just the detail to lay on our colours. */
const MEAN: Record<Surface, Vector3> = {
  grass: new Vector3(0.1565, 0.1181, 0.0484),
  sand: new Vector3(0.2237, 0.1706, 0.1066),
  earth: new Vector3(0.0988, 0.0581, 0.0278),
  rock: new Vector3(0.21, 0.0898, 0.0329),
  snow: new Vector3(0.2504, 0.2483, 0.3054),
};
/** How much of the photo's own colour shows over the island's painted one (brightness always stays ours). */
const OWN_COLOUR: Record<Surface, number> = { grass: 0.55, sand: 0.55, earth: 0.55, rock: 0.3, snow: 0.6 };
const RELIEF = 0.9;

const loaded = new Map<string, Texture>();

/** One photo of /textures/ground, loaded once and shared, tiling. */
export function groundPhoto(url: string, colour: boolean): Texture {
  const cached = loaded.get(url);
  if (cached) return cached;
  const texture = new TextureLoader().load(url);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  texture.anisotropy = 8;
  loaded.set(url, texture);
  return texture;
}

/** Lays the photos by the vertices' `groundCover`/`groundCoverHigh` weights; `grit` (lifted by `gritLift`) fills the rest. */
export function withGroundTextures<T extends Material>(material: T, grit: Texture, gritLift: number): T {
  const uniforms = {
    groundGrit: { value: grit },
    groundGritLift: { value: gritLift },
    ...Object.fromEntries(
      SURFACES.flatMap((surface) => [
        [`${surface}Map`, { value: groundPhoto(`/textures/ground/${surface}.webp`, true) }],
        [`${surface}Relief`, { value: groundPhoto(`/textures/ground/${surface}-normal.webp`, false) }],
        [`${surface}Mean`, { value: MEAN[surface] }],
      ]),
    ),
  };
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec3 groundCover;
        attribute vec2 groundCoverHigh;
        varying vec3 vGroundCover;
        varying vec2 vGroundCoverHigh;
        varying vec3 vGroundWorld;
        varying vec3 vGroundNormal;`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vGroundCover = groundCover;
        vGroundCoverHigh = groundCoverHigh;
        vGroundWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vGroundNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAGMENT_HEAD}`)
      .replace("#include <color_fragment>", COLOR_FRAGMENT)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${RELIEF_FRAGMENT}`);
  };
  const previousKey = material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey = () => `${previousKey()}|groundTextures2`;
  return material;
}

const FRAGMENT_HEAD = `
varying vec3 vGroundCover;
varying vec2 vGroundCoverHigh;
varying vec3 vGroundWorld;
varying vec3 vGroundNormal;
uniform sampler2D groundGrit;
uniform float groundGritLift;
${SURFACES.map((s) => `uniform sampler2D ${s}Map;\nuniform sampler2D ${s}Relief;\nuniform vec3 ${s}Mean;`).join("\n")}
const mat2 groundTurn = mat2(0.8, -0.6, 0.6, 0.8);
// Two copies at two sizes, the larger turned: no grid of repeats from above.
vec3 flatSample(sampler2D map, float tile) {
  vec2 uv = vGroundWorld.xz / tile;
  return mix(texture2D(map, uv).rgb, texture2D(map, groundTurn * uv / ${WIDE.toFixed(1)} + 0.37).rgb, 0.4);
}
// How much each of the three sides shows, by which way the ground faces.
vec3 sideWeights() {
  vec3 w = pow(abs(normalize(vGroundNormal)), vec3(4.0));
  return w / (w.x + w.y + w.z);
}
vec3 wrappedSample(sampler2D map, float tile) {
  vec3 w = sideWeights();
  vec3 p = vGroundWorld / tile;
  return texture2D(map, p.zy).rgb * w.x + texture2D(map, p.xz).rgb * w.y + texture2D(map, p.xy).rgb * w.z;
}
// The photo's bumps as a nudge in world space.
vec3 flatBump(sampler2D map, float tile) {
  vec2 b = texture2D(map, vGroundWorld.xz / tile).xy * 2.0 - 1.0;
  return vec3(b.x, 0.0, b.y);
}
vec3 wrappedBump(sampler2D map, float tile) {
  vec3 w = sideWeights();
  vec3 p = vGroundWorld / tile;
  vec2 bx = texture2D(map, p.zy).xy * 2.0 - 1.0;
  vec2 by = texture2D(map, p.xz).xy * 2.0 - 1.0;
  vec2 bz = texture2D(map, p.xy).xy * 2.0 - 1.0;
  return vec3(0.0, bx.y, bx.x) * w.x + vec3(by.x, 0.0, by.y) * w.y + vec3(bz.x, bz.y, 0.0) * w.z;
}
float groundLuma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`;

function each(code: (surface: Surface, weight: string, kind: "flat" | "wrapped", tile: string) => string): string {
  return SURFACES.map((surface) =>
    code(surface, WEIGHT[surface], WRAPPED.has(surface) ? "wrapped" : "flat", TILE[surface].toFixed(2)),
  ).join("\n");
}

const COLOR_FRAGMENT = `
{
  vec3 painted = vColor.rgb;
  vec3 base = painted / groundGritLift;
  float covered = 0.0;
  vec3 surfaced = vec3(0.0);
  ${each(
    (s, w, kind, tile) => `if (${w} > 0.001) {
    vec3 photo = ${kind}Sample(${s}Map, ${tile});
    // The photo's detail on our colour, then its own hue let through at our brightness.
    vec3 detailed = base * photo / max(${s}Mean, vec3(0.002));
    vec3 own = photo * groundLuma(base) / max(groundLuma(${s}Mean), 0.002);
    surfaced += mix(detailed, own, ${OWN_COLOUR[s].toFixed(2)}) * ${w};
    covered += ${w};
  }`,
  )}
  if (covered > 0.001) surfaced /= covered;
  covered = clamp(covered, 0.0, 1.0);
  vec3 grit = texture2D(groundGrit, vGroundWorld.xz / 3.5).rgb;
  diffuseColor.rgb *= mix(painted * grit, surfaced, covered);
}
`;

const RELIEF_FRAGMENT = `
{
  vec3 bump = vec3(0.0);
  ${each((s, w, kind, tile) => `if (${w} > 0.001) bump += ${kind}Bump(${s}Relief, ${tile}) * ${w};`)}
  normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz * ${RELIEF.toFixed(2)});
}
`;
