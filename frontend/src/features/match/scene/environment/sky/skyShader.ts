import { NOISE_GLSL } from "../../realm/glsl";
import { CLOUD_GLSL, CLOUD_HEIGHT } from "../../atmosphere/clouds";

/** The dome's direction from its centre, for the gradient and the cloud layer. */
export const SKY_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Night gradient under storm clouds, blended towards hell's smoke and embers or heaven's bright day. */
export const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform float uInfernal;
  uniform float uCelestial;
  uniform float uTime;
  uniform float uFlash;
  uniform float uCloudTime;
  uniform float uOvercast;
  uniform float uDaylight;
  uniform float uTwilight;
  uniform vec3 uOrbDirection;
  uniform float uRainbow;
  uniform vec3 uRainbowCentre;
  varying vec3 vDirection;

  ${NOISE_GLSL}
  ${CLOUD_GLSL}

  // Clouds lit by the hour: white with grey bellies by day, gold and rose at dusk, dark with pale rims by night.
  const vec3 CLOUD_LIT_DAY = vec3(1.05, 1.03, 1.0);
  const vec3 CLOUD_SHADE_DAY = vec3(0.5, 0.55, 0.63);
  const vec3 CLOUD_LIT_DUSK = vec3(1.25, 0.62, 0.38);
  const vec3 CLOUD_SHADE_DUSK = vec3(0.32, 0.22, 0.32);
  const vec3 CLOUD_LIT_NIGHT = vec3(0.07, 0.08, 0.1);
  const vec3 CLOUD_SHADE_NIGHT = vec3(0.025, 0.03, 0.04);
  const vec3 CLOUD_STORM = vec3(0.2, 0.22, 0.25);

  // Red outside, violet inside: a rough spectrum across the bow's width.
  vec3 spectrum(float t) {
    return clamp(vec3(
      1.5 - abs(t - 1.0) * 3.0 + max(0.0, 0.25 - t) * 2.0,
      1.5 - abs(t - 0.55) * 3.5,
      1.5 - abs(t - 0.15) * 3.5
    ), 0.0, 1.0);
  }
  // Primary bow at 42° from the anti-solar point, a faint reversed one at 51°, brighter sky inside the first.
  vec3 rainbow(vec3 direction) {
    float angle = acos(clamp(dot(direction, uRainbowCentre), -1.0, 1.0));
    float first = (angle - 0.705) / 0.04;
    float second = (angle - 0.875) / 0.06;
    vec3 bow = spectrum(first) * step(0.0, first) * step(first, 1.0) * sin(clamp(first, 0.0, 1.0) * 3.1416);
    bow += spectrum(1.0 - second) * step(0.0, second) * step(second, 1.0) * sin(clamp(second, 0.0, 1.0) * 3.1416) * 0.35;
    bow += vec3(0.06) * (1.0 - smoothstep(0.6, 0.705, angle));
    return bow;
  }

  void main() {
    float height = clamp(vDirection.y, 0.0, 1.0);
    vec3 color = mix(uHorizon, uZenith, pow(height, 0.45));
    // Project the dome onto a flat cloud layer overhead.
    vec2 layer = vDirection.xz / (vDirection.y + 0.25);

    // The mortal sky's clouds: the same field that shades the ground (see atmosphere/clouds.ts), seen from below.
    float overcast = 1.0 - max(uInfernal, uCelestial);
    if (overcast > 0.001) {
      vec2 overhead = cameraPosition.xz + vDirection.xz / max(vDirection.y, 0.04) * max(${CLOUD_HEIGHT.toFixed(1)} - cameraPosition.y, 4.0);
      float cover = cloudCover(overhead, uCloudTime, uOvercast);
      // Thicker in the middle: the bellies darker, the thin edges catching the light.
      float thick = cloudFbm(overhead * ${(0.028 * 2.3).toFixed(4)} + 5.0);
      float sun = pow(max(dot(normalize(vDirection), uOrbDirection), 0.0), 6.0);
      vec3 lit = mix(mix(CLOUD_LIT_NIGHT, CLOUD_LIT_DAY, uDaylight), CLOUD_LIT_DUSK, uTwilight * 0.8);
      vec3 shade = mix(mix(CLOUD_SHADE_NIGHT, CLOUD_SHADE_DAY, uDaylight), CLOUD_SHADE_DUSK, uTwilight * 0.7);
      vec3 cloud = mix(lit, shade, smoothstep(0.3, 0.8, thick * cover));
      cloud = mix(cloud, CLOUD_STORM * (0.15 + uDaylight * 0.85), uOvercast * 0.7);
      cloud += lit * sun * (1.0 - cover * 0.6) * 0.8;
      // Fades into the haze at the horizon, where the layer is too far to see.
      float seen = cover * smoothstep(0.0, 0.18, height);
      color = mix(color, cloud, seen * overcast);
      // Lightning glows inside the clouds.
      color += vec3(0.55, 0.6, 0.75) * uFlash * (0.3 + cover) * overcast;
    }

    // After a shower, with the sun back out: a rainbow across the clearing sky.
    if (uRainbow > 0.001) color += rainbow(normalize(vDirection)) * uRainbow * 0.35 * smoothstep(0.0, 0.08, height) * overcast;

    if (uInfernal > 0.001) {
      float smoke = fbm(layer * 1.6 + vec2(uTime * 0.03, -uTime * 0.02));
      float churn = fbm(layer * 3.4 - vec2(uTime * 0.05, uTime * 0.04) + smoke * 1.5);
      vec3 ash = vec3(0.05, 0.012, 0.01);
      vec3 embers = vec3(1.6, 0.35, 0.05) * pow(churn, 3.0) * (1.4 - height);
      vec3 hell = mix(color, ash, smoothstep(0.35, 0.75, smoke) * 0.85) + embers;
      // Glow of fire along the horizon.
      hell += vec3(0.9, 0.18, 0.02) * pow(1.0 - height, 6.0) * 1.2;
      color = mix(color, hell, uInfernal);
    }

    if (uCelestial > 0.001) {
      vec3 heaven = color;
      vec3 way = normalize(vDirection);
      float sun = max(dot(way, uOrbDirection), 0.0);
      // High thin veils, combed by the wind.
      float veil = fbm(vec2(layer.x * 0.7 + layer.y * 0.4, layer.y * 2.6) + vec2(uTime * 0.01, 0.0));
      heaven = mix(heaven, vec3(1.0, 0.93, 0.86), smoothstep(0.45, 0.85, veil) * smoothstep(0.12, 0.5, height) * 0.45);
      // Towers of cumulus standing round the horizon, three ranks of them, the far ones lost in the haze.
      vec2 toSun = normalize(uOrbDirection.xz + 0.0001);
      vec2 round = normalize(way.xz + 0.0001);
      for (int rank = 0; rank < 3; rank++) {
        float near = float(rank);
        vec2 spot = round * (3.4 + near * 1.7) + vec2(uTime * 0.004 * (near + 1.0), near * 11.0);
        float crown = (0.1 + 0.34 * pow(noise(spot * 1.1), 1.6)) * (1.15 - near * 0.24);
        vec2 q = vec2(0.0, vDirection.y * (9.0 + near * 3.0));
        float puffs = fbm(spot * 3.2 + q) * 0.6 + abs(noise(spot * 7.0 + q * 1.8) * 2.0 - 1.0) * 0.28;
        float inside = crown * (0.45 + puffs) - vDirection.y;
        float body = smoothstep(0.0, 0.025, inside);
        // The side towards the sun is bright, folds and feet are blue with shade.
        float turned = fbm(spot * 3.2 + q + vec2(dot(round, toSun), 1.0) * 0.22) - fbm(spot * 3.2 + q);
        float light = clamp(0.62 - turned * 2.6 + smoothstep(0.12, 0.0, inside) * 0.35 - smoothstep(0.05, 0.3, inside) * 0.25, 0.0, 1.0);
        vec3 tower = mix(vec3(0.42, 0.5, 0.74), vec3(1.06, 0.95, 0.82), light);
        tower = mix(uHorizon, tower, 0.45 + near * 0.22);
        heaven = mix(heaven, tower, body * (0.7 + near * 0.15) * smoothstep(-0.02, 0.05, vDirection.y + 0.02));
      }
      heaven += vec3(1.0, 0.84, 0.55) * (pow(sun, 8.0) * 0.28 + pow(sun, 90.0) * 0.5);
      heaven = mix(heaven, uHorizon * 1.04, pow(1.0 - height, 14.0) * 0.8);
      color = mix(color, heaven, uCelestial);
    }

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;
