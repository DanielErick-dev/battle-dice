import { Vector3 } from "three";
import { glslValueNoise } from "@/features/shared/three/glslNoise";

/** The cloud layer: its height, how big its clouds are and how they drift (world units, along the wind). */
export const CLOUD_HEIGHT = 28;
export const CLOUD_SCALE = 0.028;
export const CLOUD_DRIFT = new Vector3(0.86, 0, 0.5).multiplyScalar(0.9);

/** One cloud field for the sky and its shadows: `cloudCover(xz, time, overcast)` is 0 in clear sky, 1 in a cloud. */
export const CLOUD_GLSL = /* glsl */ `
${glslValueNoise("cloud", [127.1, 311.7])}
// Up to four octaves: cheaper rendering rungs ask for fewer, without a recompile.
float cloudFbmN(vec2 p, float octaves) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= octaves) break;
    sum += cloudNoise(p) * amp;
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
    amp *= 0.5;
  }
  return sum / (1.0 - 2.0 * amp);
}
float cloudFbm(vec2 p) { return cloudFbmN(p, 4.0); }
float cloudCoverN(vec2 xz, float time, float overcast, float octaves) {
  vec2 p = xz * ${CLOUD_SCALE} + vec2(${CLOUD_DRIFT.x.toFixed(3)}, ${CLOUD_DRIFT.z.toFixed(3)}) * time * ${CLOUD_SCALE};
  float warp = cloudNoise(p * 0.7 + 11.0);
  float field = cloudFbmN(p + warp * 0.8, octaves);
  // Rain closes the gaps until the sky is one grey sheet.
  float from = 0.48 - overcast * 0.4;
  return smoothstep(from, from + 0.24, field);
}
float cloudCover(vec2 xz, float time, float overcast) { return cloudCoverN(xz, time, overcast, 4.0); }
`;
