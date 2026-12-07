import { BlendFunction, Effect } from "postprocessing";
import { Uniform } from "three";
import { glslHash } from "@/features/shared/three/glslNoise";

/** Film grading after tone mapping: S-curve, cool shadows, warm highlights and grain (it also hides sky banding). */
const FRAGMENT = /* glsl */ `
uniform float uGrain;
uniform float uSeed;

${glslHash("grade", [12.9898, 78.233])}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 color = clamp(inputColor.rgb, 0.0, 1.0);
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  // Gentle S-curve on brightness only (in a perceptual, square-root scale: this runs on linear values), so hues hold.
  float seen = sqrt(luma);
  seen = mix(seen, seen * seen * (3.0 - 2.0 * seen), 0.3);
  color *= seen * seen / max(luma, 0.0001);
  // Split toning: cool shadows, warm highlights.
  vec3 shadows = vec3(0.94, 0.99, 1.06);
  vec3 highlights = vec3(1.05, 1.0, 0.92);
  color *= mix(shadows, highlights, smoothstep(0.02, 0.5, luma));
  // A little less saturated, as film renders it.
  color = mix(vec3(dot(color, vec3(0.2126, 0.7152, 0.0722))), color, 0.92);
  float grain = gradeHash(uv * vec2(1733.0, 977.0) + uSeed) - 0.5;
  // In proportion to the colour, so it reads evenly from shadow to light once encoded for the screen.
  color *= 1.0 + grain * uGrain;
  outputColor = vec4(color, inputColor.a);
}
`;

const GRAIN = 0.07;

export class GradeEffect extends Effect {
  constructor() {
    super("GradeEffect", FRAGMENT, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["uGrain", new Uniform(GRAIN)],
        ["uSeed", new Uniform(0)],
      ]),
    });
  }

  override update(): void {
    // A new grain each frame, in steps, so it shimmers like film instead of sliding.
    (this.uniforms.get("uSeed") as Uniform<number>).value = Math.floor(Math.random() * 1000);
  }
}
