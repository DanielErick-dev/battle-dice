import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import { Color, Matrix4, Uniform, Vector3, Vector4, type Camera, type Fog, type Scene, type Texture } from "three";
import { focusReach, type AtmosphereState } from "./atmosphereState";
import { CLOUD_GLSL, CLOUD_HEIGHT } from "./clouds";

/** Mist is thickest at the sea's surface and halves about every 0.6 units up. */
const MIST_BASE = -1.05;
const MIST_FALLOFF = 1.2;

const FRAGMENT = /* glsl */ `
uniform mat4 uProjectionInverse;
uniform float uReady;
uniform mat4 uCameraWorld;
uniform vec3 uCameraPosition;
uniform vec3 uFogColor;
uniform vec3 uSunDirection;
uniform vec3 uSunColor;
uniform vec3 uOrbDirection;
uniform float uOvercast;
uniform float uSunGlow;
uniform float uCloud;
uniform float uMist;
uniform float uSeaMist;
uniform float uHaze;
uniform float uClear;
uniform float uTime;
uniform float uSkyFrom;
uniform float uScale;
uniform float uOctaves;
uniform sampler2D uPocketMap;
uniform vec4 uPocketBounds;
uniform float uPockets;

${CLOUD_GLSL}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  // Until it has the camera, the matrices are empty: leave the picture alone.
  if (uReady < 0.5) { outputColor = inputColor; return; }
  vec3 color = inputColor.rgb;
  float viewZ = getViewZ(depth);
  vec4 ray = uProjectionInverse * vec4(uv * 2.0 - 1.0, 1.0, 1.0);
  vec3 viewPosition = ray.xyz / ray.w;
  viewPosition *= viewZ / viewPosition.z;
  vec3 world = (uCameraWorld * vec4(viewPosition, 1.0)).xyz;
  vec3 toPoint = world - uCameraPosition;
  float reach = length(toPoint);
  // The sky dome already paints its own horizon.
  if (depth >= 0.99999 || reach > uSkyFrom) { outputColor = inputColor; return; }
  vec3 direction = toPoint / reach;
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));

  // Cloud shadows: the cloud above the point, along the sun's ray; lamps and glows (past 1.0) stay lit.
  if (uCloud > 0.0) {
    vec2 above = world.xz + uSunDirection.xz / max(uSunDirection.y, 0.2) * (${CLOUD_HEIGHT.toFixed(1)} - world.y);
    float cover = cloudCoverN(above, uTime, uOvercast, uOctaves);
    float shade = 1.0 - uCloud * cover;
    color *= mix(shade, 1.0, smoothstep(0.9, 1.6, luma));
  }

  // Low mist: thick at the waterline, thinning fast with height, gathered into drifting banks (heights are absolute).
  if (uMist > 0.0) {
    float falloff = ${MIST_FALLOFF.toFixed(2)};
    float rise = toPoint.y;
    float atCamera = exp(-falloff * (uCameraPosition.y - ${MIST_BASE.toFixed(2)}));
    float atPoint = exp(-falloff * (max(world.y, ${(MIST_BASE - 2).toFixed(2)}) - ${MIST_BASE.toFixed(2)}));
    // The mist summed along the ray, written so a high camera can't overflow it.
    float column = abs(rise) > 0.01 ? reach * (atCamera - atPoint) / (falloff * rise) : reach * atPoint;
    float banks = smoothstep(0.25, 0.75, cloudFbmN(world.xz * 0.06 / uScale + vec2(uTime * 0.02, uTime * 0.012), uOctaves));
    float mist = 1.0 - exp(-column * 0.4 * uMist * (0.35 + banks * 1.3));
    // Thicker still where it pools: in the hollows and over the stream, hugging the ground and fraying at the top.
    if (uPockets > 0.0) {
      vec2 pocketUv = (world.xz - uPocketBounds.xy) / uPocketBounds.zw;
      float inside = step(0.0, pocketUv.x) * step(pocketUv.x, 1.0) * step(0.0, pocketUv.y) * step(pocketUv.y, 1.0);
      float pooled = texture2D(uPocketMap, pocketUv).r * inside;
      float hugging = exp(-max(world.y - ${MIST_BASE.toFixed(2)}, 0.0) * 0.7);
      float wisps = smoothstep(0.2, 0.7, cloudFbmN(world.xz * 0.3 / uScale + vec2(uTime * 0.05, -uTime * 0.03), uOctaves));
      mist = max(mist, pooled * hugging * (0.3 + wisps * 0.7) * uMist * 0.55 * smoothstep(2.0, 10.0, reach));
    }
    // Mist glows towards the sun and in the gaps between cloud shadows: shafts of light.
    vec3 middle = mix(uCameraPosition, world, 0.6);
    vec2 aloft = middle.xz + uSunDirection.xz / max(uSunDirection.y, 0.2) * (${CLOUD_HEIGHT.toFixed(1)} - middle.y);
    float gap = 1.0 - cloudCoverN(aloft, uTime, uOvercast, uOctaves) * min(uCloud * 2.0, 1.0);
    float forward = pow(max(dot(direction, uOrbDirection), 0.0), 4.0);
    vec3 glow = uSunColor * uSunGlow * (0.12 + forward * 0.9) * gap;
    color = mix(color, uFogColor * 1.05 + glow, clamp(mist, 0.0, 0.75));
  }

  // Veils of sea mist: torn, streaky sheets drifting over the water just above its surface.
  if (uSeaMist > 0.0) {
    float overSea = smoothstep(-0.55, -0.95, world.y);
    vec2 flow = world.xz * vec2(0.09, 0.2) / uScale + vec2(uTime * 0.05, uTime * 0.018);
    float veils = smoothstep(0.42, 0.8, cloudFbmN(flow + cloudNoise(world.xz * 0.05 + uTime * 0.01) * 1.5, uOctaves));
    float sea = overSea * veils * uSeaMist * smoothstep(4.0, 16.0, reach);
    color = mix(color, uFogColor * 1.15 + uSunColor * uSunGlow * 0.08, clamp(sea, 0.0, 0.7));
  }

  // Distant haze: the far hills and sea wash out to the horizon colour, glowing round the sun.
  if (uHaze > 0.0) {
    float beyond = max(reach - max(18.0 * uScale, uClear), 0.0);
    float haze = 1.0 - exp(-beyond * 0.01 / uScale * uHaze);
    float towardsSun = pow(max(dot(direction, uOrbDirection), 0.0), 6.0) * uSunGlow;
    vec3 air = mix(uFogColor, uSunColor, towardsSun * 0.6);
    color = mix(color, air, haze * 0.85);
  }
  outputColor = vec4(color, inputColor.a);
}
`;

/** Cloud shadows, low mist and distant haze laid over the whole picture from its depth: trees, figures and all. */
export class AtmosphereEffect extends Effect {
  private camera: Camera | null = null;
  private scene: Scene | null = null;
  private readonly fallbackFog = new Color("#202733");
  private readonly facing = new Vector3();

  constructor(
    private readonly state: AtmosphereState,
    private readonly scale: number,
  ) {
    super("AtmosphereEffect", FRAGMENT, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, Uniform>([
        ["uProjectionInverse", new Uniform(new Matrix4())],
        ["uReady", new Uniform(0)],
        ["uCameraWorld", new Uniform(new Matrix4())],
        ["uCameraPosition", new Uniform(new Vector3())],
        ["uFogColor", new Uniform(new Color())],
        ["uSunDirection", new Uniform(new Vector3())],
        ["uSunColor", new Uniform(new Color())],
        ["uOrbDirection", new Uniform(new Vector3())],
        ["uOvercast", new Uniform(0)],
        ["uSunGlow", new Uniform(0)],
        ["uCloud", new Uniform(0)],
        ["uMist", new Uniform(0)],
        ["uSeaMist", new Uniform(0)],
        ["uHaze", new Uniform(0)],
        ["uClear", new Uniform(0)],
        ["uTime", new Uniform(0)],
        ["uSkyFrom", new Uniform(80 * scale)],
        ["uScale", new Uniform(scale)],
        ["uOctaves", new Uniform(4)],
        ["uPocketMap", new Uniform(null)],
        ["uPocketBounds", new Uniform(new Vector4(0, 0, 1, 1))],
        ["uPockets", new Uniform(0)],
      ]),
    });
  }

  override set mainCamera(camera: Camera) {
    this.camera = camera;
  }

  /** The camera (and scene) it reads each frame. */
  follow(camera: Camera, scene: Scene): void {
    this.camera = camera;
    this.scene = scene;
  }

  override set mainScene(scene: Scene) {
    this.scene = scene;
  }

  /** Noise octaves for clouds and mist, 1 to 4: fewer on the cheap rendering rungs. */
  setOctaves(count: number): void {
    this.value<number>("uOctaves").value = count;
  }

  private value<T>(name: string): Uniform<T> {
    return this.uniforms.get(name) as Uniform<T>;
  }

  override update(): void {
    const { camera, scene, state } = this;
    (this.uniforms.get("uReady") as Uniform<number>).value = camera ? 1 : 0;
    if (!camera) return;
    this.value<Matrix4>("uProjectionInverse").value.copy(camera.projectionMatrixInverse);
    this.value<Matrix4>("uCameraWorld").value.copy(camera.matrixWorld);
    this.value<Vector3>("uCameraPosition").value.setFromMatrixPosition(camera.matrixWorld);
    const fog = scene?.fog as Fog | null | undefined;
    this.value<Color>("uFogColor").value.copy(fog?.color ?? this.fallbackFog);
    this.value<Vector3>("uSunDirection").value.copy(state.sunDirection);
    this.value<Color>("uSunColor").value.copy(state.sunColor);
    this.value<Vector3>("uOrbDirection").value.copy(state.orbDirection);
    this.value<number>("uSunGlow").value = state.sunGlow;
    this.value<number>("uCloud").value = state.cloud;
    this.value<number>("uOvercast").value = state.overcast;
    this.value<number>("uMist").value = state.mist;
    this.value<number>("uSeaMist").value = state.seaMist;
    this.value<number>("uHaze").value = state.haze;
    this.value<number>("uTime").value = state.time;
    this.value<number>("uScale").value = this.scale;
    this.value<Texture | null>("uPocketMap").value = state.pocketMap;
    this.value<Vector4>("uPocketBounds").value.copy(state.pocketBounds);
    this.value<number>("uPockets").value = state.pocketMap ? 1 : 0;
    // What the camera looks at stays clear of haze, however far back it's pulled (the whole-board view).
    const clear = focusReach(camera.matrixWorld.elements[13]!, camera.getWorldDirection(this.facing).y, 0) * 1.2;
    this.value<number>("uClear").value = clear;
    this.value<number>("uSkyFrom").value = Math.max(80 * this.scale, clear * 2.5);
  }
}
