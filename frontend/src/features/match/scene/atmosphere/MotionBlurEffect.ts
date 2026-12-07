import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import { Matrix4, Uniform, type Camera, type Scene } from "three";

/** Taps along each pixel's motion, the share of a frame the shutter stays open, and the longest smear (in uv). */
const TAPS = 8;
const SHUTTER = 0.5;
const MAX_SMEAR = 0.04;

const FRAGMENT = /* glsl */ `
uniform mat4 uProjectionInverse;
uniform float uReady;
uniform mat4 uCameraWorld;
uniform mat4 uPreviousViewProjection;
uniform float uShutter;

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  // Until it has the camera, the matrices are empty: leave the picture alone.
  if (uReady < 0.5) { outputColor = inputColor; return; }
  float viewZ = getViewZ(depth);
  vec4 ray = uProjectionInverse * vec4(uv * 2.0 - 1.0, 1.0, 1.0);
  vec3 viewPosition = ray.xyz / ray.w;
  viewPosition *= viewZ / viewPosition.z;
  vec4 world = uCameraWorld * vec4(viewPosition, 1.0);
  // Where this point was on screen last frame: the camera's move alone smears it.
  vec4 before = uPreviousViewProjection * world;
  if (before.w <= 0.0001) { outputColor = inputColor; return; }
  vec2 then = before.xy / before.w * 0.5 + 0.5;
  vec2 smear = (uv - then) * uShutter;
  float length2 = dot(smear, smear);
  if (length2 < 0.000004) { outputColor = inputColor; return; }
  smear *= min(1.0, ${MAX_SMEAR.toFixed(3)} / sqrt(length2));
  vec4 sum = inputColor;
  for (int i = 1; i < ${TAPS}; i++) {
    float t = float(i) / float(${TAPS - 1}) - 0.5;
    sum += texture2D(inputBuffer, uv + smear * t);
  }
  outputColor = sum / float(${TAPS});
}
`;

/** Smears the picture along the camera's own motion when it swings fast, as a film camera's shutter does. */
export class MotionBlurEffect extends Effect {
  private camera: Camera | null = null;
  private readonly previous = new Matrix4();
  private readonly current = new Matrix4();
  private primed = false;

  constructor() {
    super("MotionBlurEffect", FRAGMENT, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([
        ["uProjectionInverse", new Uniform(new Matrix4())],
        ["uReady", new Uniform(0)],
        ["uCameraWorld", new Uniform(new Matrix4())],
        ["uPreviousViewProjection", new Uniform(new Matrix4())],
        ["uShutter", new Uniform(SHUTTER)],
      ]),
    });
  }

  override set mainCamera(camera: Camera) {
    this.camera = camera;
  }

  /** The camera (and scene) it reads each frame. */
  follow(camera: Camera, scene: Scene): void {
    this.camera = camera;
    void scene;
  }

  override update(_renderer: unknown, _input: unknown, delta?: number): void {
    const { camera } = this;
    (this.uniforms.get("uReady") as Uniform<number>).value = camera ? 1 : 0;
    if (!camera) return;
    this.current.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    (this.uniforms.get("uProjectionInverse") as Uniform<Matrix4>).value.copy(camera.projectionMatrixInverse);
    (this.uniforms.get("uCameraWorld") as Uniform<Matrix4>).value.copy(camera.matrixWorld);
    // The first frame, or a hitch, has no fair "before": no smear rather than a jump-sized one.
    const fair = this.primed && (delta ?? 0) < 0.1;
    (this.uniforms.get("uPreviousViewProjection") as Uniform<Matrix4>).value.copy(fair ? this.previous : this.current);
    this.previous.copy(this.current);
    this.primed = true;
  }
}
