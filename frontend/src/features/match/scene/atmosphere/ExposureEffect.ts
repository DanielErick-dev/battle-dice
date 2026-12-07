import { BlendFunction, CopyPass, Effect } from "postprocessing";
import { FloatType, LinearFilter, Uniform, WebGLRenderTarget, type WebGLRenderer } from "three";

/** The picture is measured this small, this often; the eye takes about this long to settle. */
const PROBE = { width: 16, height: 9 };
const MEASURE_EVERY = 8;
const SETTLE_SECONDS = 1.8;
/** The brightness the eye aims for, how much of the way it goes (1 would flatten day and night) and its limits. */
const TARGET = 0.16;
const ADAPTATION = 0.35;
const LIMITS = { least: 0.75, most: 1.45 };

const FRAGMENT = /* glsl */ `
uniform float uExposure;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  outputColor = vec4(inputColor.rgb * uExposure, inputColor.a);
}
`;

/** The eye adapting: a dim scene is opened up a little, a glaring one stopped down, over a second or two. */
export class ExposureEffect extends Effect {
  private readonly probe = new WebGLRenderTarget(PROBE.width, PROBE.height, {
    type: FloatType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });
  private readonly copy = new CopyPass(this.probe);
  private readonly pixels = new Float32Array(PROBE.width * PROBE.height * 4);
  private frame = 0;
  private reading = false;
  private wanted = 1;
  private measurable: boolean | undefined;

  constructor() {
    super("ExposureEffect", FRAGMENT, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([["uExposure", new Uniform(1)]]),
    });
  }

  override update(renderer: WebGLRenderer, inputBuffer: WebGLRenderTarget, delta = 1 / 60): void {
    const exposure = this.uniforms.get("uExposure") as Uniform<number>;
    exposure.value += (this.wanted - exposure.value) * Math.min(1, delta / SETTLE_SECONDS);
    if (this.reading || this.frame++ % MEASURE_EVERY !== 0) return;
    // Without float colour buffers the probe can't be drawn or read: the eye simply stays put.
    this.measurable ??= renderer.extensions.has("EXT_color_buffer_float");
    if (!this.measurable) return;
    this.copy.render(renderer, inputBuffer, null);
    this.reading = true;
    // Read back without stalling the frame; the answer lands a frame or two later.
    renderer
      .readRenderTargetPixelsAsync(this.probe, 0, 0, PROBE.width, PROBE.height, this.pixels)
      .then(() => {
        let logSum = 0;
        for (let index = 0; index < this.pixels.length; index += 4) {
          const luma =
            this.pixels[index]! * 0.2126 + this.pixels[index + 1]! * 0.7152 + this.pixels[index + 2]! * 0.0722;
          logSum += Math.log(Math.max(luma, 0.0001));
        }
        const average = Math.exp(logSum / (PROBE.width * PROBE.height));
        if (Number.isFinite(average) && average > 0) {
          const full = TARGET / average;
          this.wanted = Math.min(LIMITS.most, Math.max(LIMITS.least, Math.pow(full, ADAPTATION)));
        }
      })
      .catch(() => undefined)
      .finally(() => {
        this.reading = false;
      });
  }

  override dispose(): void {
    this.probe.dispose();
    this.copy.dispose();
    super.dispose();
  }
}
