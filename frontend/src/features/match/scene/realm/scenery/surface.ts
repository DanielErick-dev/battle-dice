import type { IUniform, Material, WebGLProgramParametersWithUniforms } from "three";

/** What a realm's material adds to three's standard one, each piece run right after the named step of it. */
export interface SurfaceCode {
  key: string;
  uniforms: Record<string, IUniform>;
  /** Functions and uniforms; `vSurfaceWorld` and `vSurfaceNormal` (world space) are already declared. */
  head: string;
  /** Declarations and code for the vertex shader, when the surface reads an attribute of its own. */
  vertex?: { head: string; main: string };
  colour: string;
  roughness?: string;
  relief?: string;
  glow?: string;
}

/** Paints a standard material in world space, copies and all, so no two pieces match; before its first render. */
export function withSurface<T extends Material>(material: T, code: SurfaceCode): T {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, code.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vSurfaceWorld;\nvarying vec3 vSurfaceNormal;\n${code.vertex?.head ?? ""}`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 surfaceWorld = vec4(transformed, 1.0);
        vec3 surfaceNormal = objectNormal;
        #ifdef USE_INSTANCING
          surfaceWorld = instanceMatrix * surfaceWorld;
          surfaceNormal = mat3(instanceMatrix) * surfaceNormal;
        #endif
        vSurfaceWorld = (modelMatrix * surfaceWorld).xyz;
        vSurfaceNormal = mat3(modelMatrix) * surfaceNormal;
        ${code.vertex?.main ?? ""}`,
      );
    const after = (step: string, added = "") => {
      shader.fragmentShader = shader.fragmentShader.replace(`#include <${step}>`, `#include <${step}>\n${added}`);
    };
    after("common", `varying vec3 vSurfaceWorld;\nvarying vec3 vSurfaceNormal;\n${code.head}`);
    after("map_fragment", code.colour);
    after("roughnessmap_fragment", code.roughness);
    after("normal_fragment_maps", code.relief);
    after("emissivemap_fragment", code.glow);
  };
  material.customProgramCacheKey = () => `realmSurface:${code.key}`;
  return material;
}

/** Photos wrapped round from three sides, so cliffs and columns aren't smeared. */
export const WRAPPED_PHOTO = /* glsl */ `
vec3 surfaceSides() {
  vec3 w = pow(abs(normalize(vSurfaceNormal + vec3(0.0, 1e-5, 0.0))), vec3(4.0));
  return w / (w.x + w.y + w.z);
}
vec3 wrappedPhoto(sampler2D photo, vec3 p) {
  vec3 w = surfaceSides();
  return texture2D(photo, p.zy).rgb * w.x + texture2D(photo, p.xz).rgb * w.y + texture2D(photo, p.xy).rgb * w.z;
}
// The bumps of a normal map, as a nudge in world space.
vec3 wrappedBump(sampler2D relief, vec3 p) {
  vec3 w = surfaceSides();
  vec2 bx = texture2D(relief, p.zy).xy * 2.0 - 1.0;
  vec2 by = texture2D(relief, p.xz).xy * 2.0 - 1.0;
  vec2 bz = texture2D(relief, p.xy).xy * 2.0 - 1.0;
  return vec3(0.0, bx.y, bx.x) * w.x + vec3(by.x, 0.0, by.y) * w.y + vec3(bz.x, bz.y, 0.0) * w.z;
}
float photoLuma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`;
