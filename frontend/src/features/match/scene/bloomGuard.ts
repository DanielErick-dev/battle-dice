import type { ShaderMaterial } from "three";

const READ = "vec4 texel=texture2D(inputBuffer,vUv);";

/** Drops NaN and infinite pixels before bloom blurs them: a single one would turn the whole screen black. */
export function guardBloom(luminance: Pick<ShaderMaterial, "fragmentShader" | "needsUpdate">): void {
  const { fragmentShader } = luminance;
  const guarded = fragmentShader.replace(
    READ,
    `${READ}if(!all(lessThan(abs(texel.rgb),vec3(60000.0))))texel=vec4(0.0);`,
  );
  if (guarded === fragmentShader || fragmentShader.includes("lessThan(abs(texel")) return;
  luminance.fragmentShader = guarded;
  luminance.needsUpdate = true;
}
