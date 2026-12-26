import { NOISE_GLSL } from "../../realm/glsl";
import { MAX_OBSTACLES, MAX_WATER_LAMPS } from "./waterFeatures";

/** How deep the water is over the seabed map (see island/seabed.ts): 0 at the waterline, 1 deep (and past the map). */
const SEABED_GLSL = /* glsl */ `
  uniform sampler2D uSeabed;
  uniform vec4 uSeabedBounds;
  uniform float uHasSeabed;
  float seabedDepth(vec2 p) {
    vec2 uv = (p - uSeabedBounds.xy) / uSeabedBounds.zw;
    if (uHasSeabed < 0.5 || any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return 1.0;
    return texture2D(uSeabed, uv).r;
  }
`;

/** Gerstner swells (see the scene README): direction, wavelength and height each; steepness is shared evenly. */
const SWELLS: readonly [number, number, number, number][] = [
  [0.8, 0.6, 16, 0.16],
  [-0.4, 0.92, 9.5, 0.09],
  [0.95, -0.3, 6.2, 0.05],
  [0.2, 1.0, 3.7, 0.03],
];
const STEEPNESS = 0.62;

const GERSTNER_GLSL = /* glsl */ `
  // The swells' shift of a still point (scaled by \`calm\`), the surface normal and how pinched its crest is.
  void gerstner(vec2 p, float t, float calm, out vec3 offset, out vec3 normal, out float crest) {
    offset = vec3(0.0);
    vec3 n = vec3(0.0, 1.0, 0.0);
    crest = 0.0;
    ${SWELLS.map(([dx, dz, length, height]) => {
      const k = (2 * Math.PI) / length;
      const omega = Math.sqrt(9.8 * k);
      const d = [dx, dz].map((v) => v / Math.hypot(dx, dz)) as [number, number];
      const q = STEEPNESS / (k * height * SWELLS.length);
      return `{
      vec2 d = vec2(${d[0].toFixed(4)}, ${d[1].toFixed(4)});
      float a = ${height.toFixed(3)} * calm;
      float theta = dot(d, p) * ${k.toFixed(4)} - t * ${omega.toFixed(4)};
      float c = cos(theta);
      float s = sin(theta);
      offset += vec3(d.x * ${q.toFixed(4)} * a * c, a * s, d.y * ${q.toFixed(4)} * a * c);
      n -= vec3(d.x * ${k.toFixed(4)} * a * c, ${(q * k).toFixed(4)} * a * s, d.y * ${k.toFixed(4)} * a * c);
      crest += ${(q * k).toFixed(4)} * a * s;
    }`;
    }).join("\n    ")}
    normal = normalize(n);
  }
`;

/** Swells the plane in world space, calmer over the shallows; the cloud sea of heaven barely moves. */
export const OCEAN_VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  uniform float uTime;
  uniform float uCelestial;
  varying vec3 vWorld;
  varying vec2 vStill;
  ${SEABED_GLSL}
  ${GERSTNER_GLSL}

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vStill = world.xz;
    float calm = smoothstep(0.0, 0.6, seabedDepth(world.xz)) * (1.0 - uCelestial * 0.8);
    vec3 offset;
    vec3 swellNormal;
    float crest;
    gerstner(world.xz, uTime, calm, offset, swellNormal, crest);
    world.xyz += offset;
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

/** Swells and ripples, the seabed seen through the shallows, sky and shore reflections, glitter and foam. */
export const OCEAN_FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uSky;
  uniform vec3 uFoam;
  uniform vec3 uLagoon;
  uniform vec3 uMoonColor;
  uniform vec3 uMoonPosition;
  uniform vec2 uShoreHalf;
  uniform float uShoreCenterZ;
  uniform float uCelestial;
  uniform sampler2D uClouds;
  uniform vec3 uHorizon;
  uniform float uDaylight;
  uniform float uRain;
  uniform vec4 uObstacles[${MAX_OBSTACLES}];
  uniform int uObstacleCount;
  uniform vec4 uWaterLamps[${MAX_WATER_LAMPS}];
  uniform int uWaterLampCount;
  uniform float worldLamps;
  varying vec3 vWorld;
  varying vec2 vStill;

  ${NOISE_GLSL}
  ${SEABED_GLSL}
  ${GERSTNER_GLSL}

  // The beach's sand seen through clear water by day, and nearly black by night; the land mirrored near the shore.
  const vec3 SEABED_DAY = vec3(0.36, 0.31, 0.22);
  const vec3 SEABED_NIGHT = vec3(0.025, 0.03, 0.03);
  const vec3 LAND_DAY = vec3(0.04, 0.05, 0.035);
  const vec3 LAND_NIGHT = vec3(0.006, 0.008, 0.008);
  // Red goes first through water, then green: the deeper the bluer.
  const vec3 ABSORPTION = vec3(5.5, 2.4, 1.6);

  // By day the sea takes the sky's blue and the sun's glare; rain greys and roughens it.
  const vec3 DAY_DEEP = vec3(0.012, 0.05, 0.075);
  const vec3 DAY_SHALLOW = vec3(0.03, 0.11, 0.13);
  const vec3 DAY_SKY = vec3(0.32, 0.45, 0.58);
  const vec3 DAY_LAGOON = vec3(0.05, 0.28, 0.27);
  const vec3 SUN_GLARE = vec3(1.6, 1.45, 1.2);
  const vec3 LAMP_MIRROR = vec3(2.6, 1.6, 0.7);

  // Cumulus from above: two layers of round heads (see cloudRelief.ts) drifting over each other. Height 0 to 1.
  float billows(vec2 p) {
    float large = texture2D(uClouds, p * 0.026 + uTime * vec2(0.0022, 0.001)).r;
    float small = texture2D(uClouds, mat2(0.8, 0.6, -0.6, 0.8) * p * 0.071 + uTime * vec2(-0.0009, 0.0014)).r;
    // Banks and hollows, so they never lie as an even carpet.
    float bank = texture2D(uClouds, p * 0.0062 + 0.4).r;
    return clamp((large * 0.8 + small * 0.3) * (0.3 + bank * 1.0), 0.0, 1.0);
  }

  /** A sea of clouds, marched as real relief and lit by the sun with the shadows its heads cast. */
  vec3 clouds(vec3 world) {
    const float DEEP = 4.2;
    vec3 ray = normalize(world - cameraPosition);
    float slant = max(-ray.y, 0.16);
    vec3 p = world;
    vec3 stride = ray / slant * (DEEP / 16.0);
    float under = 0.0;
    for (int i = 0; i < 16; i++) {
      float gap = p.y - world.y + DEEP * (1.0 - billows(p.xz));
      if (gap <= 0.0) {
        // Back to where it went in, between the last two steps.
        p -= stride * clamp(-gap / max(under - gap, 0.001), 0.0, 1.0);
        break;
      }
      under = gap;
      p += stride;
    }
    vec3 sun = normalize(uMoonPosition);
    const float E = 0.22;
    float here = billows(p.xz);
    vec3 normal = normalize(vec3(
      here - billows(p.xz + vec2(E, 0.0)), E / DEEP, here - billows(p.xz + vec2(0.0, E))));
    vec2 toSun = normalize(sun.xz) * 1.5;
    float shaded = smoothstep(0.0, 0.32, billows(p.xz + toSun) - here) * 0.6 + smoothstep(0.0, 0.4, billows(p.xz + toSun * 2.2) - here) * 0.4;
    float light = clamp(dot(normal, sun) * 0.75 + 0.3, 0.0, 1.0) * (1.0 - 0.65 * shaded);
    // Light soaks through the thin heads; the folds keep the sky's blue.
    light += pow(here, 3.0) * 0.25;
    vec3 color = mix(vec3(0.27, 0.36, 0.6), vec3(0.94, 0.82, 0.7), smoothstep(0.1, 0.95, light));
    color = mix(color, vec3(1.0, 0.95, 0.87), smoothstep(0.85, 1.25, light));
    color *= 0.55 + 0.45 * smoothstep(0.0, 0.45, here);
    float away = distance(cameraPosition, world);
    return mix(color, uHorizon, smoothstep(30.0, 110.0, away) * 0.85);
  }

  // Ripples riding the swells (too small for the mesh); returns (height, d/dx, d/dz).
  vec3 ripples(vec2 p) {
    vec3 sum = vec3(0.0);
    vec4 dirs[5];
    dirs[0] = vec4(0.2, -1.0, 1.3, 1.6);
    dirs[1] = vec4(-0.9, -0.4, 1.9, 2.1);
    dirs[2] = vec4(0.6, -0.8, 3.1, 2.7);
    dirs[3] = vec4(-0.3, 0.95, 4.3, 3.3);
    dirs[4] = vec4(0.9, 0.35, 7.1, 4.4);
    float amps[5] = float[5](0.03, 0.02, 0.012, 0.008, 0.004);
    for (int i = 0; i < 5; i++) {
      vec2 d = normalize(dirs[i].xy);
      float k = dirs[i].z;
      float phase = dot(p, d) * k + uTime * dirs[i].w;
      sum.x += sin(phase) * amps[i];
      sum.yz += d * cos(phase) * amps[i] * k;
    }
    return sum;
  }

  /** Roughly how far out from the island's waterline (its rounded-rectangle shape, see island/terrain.ts). */
  float shoreDistance(vec2 p) {
    vec2 q = abs((p - vec2(0.0, uShoreCenterZ)) / uShoreHalf);
    // Factored by the larger side so q^4 can't overflow far out at sea (an Inf here turns into NaN below).
    float big = max(max(q.x, q.y), 1e-4);
    float reach = big * pow(1.0 + pow(min(q.x, q.y) / big, 4.0), 0.25);
    return (reach - 0.94) * min(uShoreHalf.x, uShoreHalf.y);
  }

  void main() {
    float depth = seabedDepth(vWorld.xz);
    float calm = smoothstep(0.0, 0.6, depth) * (1.0 - uCelestial * 0.8);
    vec3 offset;
    vec3 swell;
    float crest;
    gerstner(vStill, uTime, calm, offset, swell, crest);
    vec3 w = ripples(vWorld.xz);
    // Far away, ripples are finer than a pixel and alias into blotches: calm them down.
    float closeness = 1.0 / (1.0 + distance(cameraPosition, vWorld) * 0.03);
    vec3 normal = normalize(swell + vec3(-w.y * closeness, 0.0, -w.z * closeness));
    vec3 toCamera = normalize(cameraPosition - vWorld);

    // Rain stipples the surface with tiny rings: a rougher normal.
    float drops = noise(vWorld.xz * 6.0 + uTime * 3.0) - 0.5;
    normal = normalize(normal + vec3(drops, 0.0, -drops) * 0.35 * uRain);
    float facingUp = max(dot(normal, toCamera), 0.0);
    float fresnel = 0.02 + 0.98 * pow(max(1.0 - facingUp, 0.0), 5.0);
    float day = uDaylight * (1.0 - uRain * 0.5);
    vec3 deep = mix(uDeep, DAY_DEEP, day);
    vec3 shallow = mix(uShallow, DAY_SHALLOW, day);
    vec3 sky = mix(uSky, DAY_SKY, day) * (1.0 - uRain * 0.35);
    // The water's own colour: lighter where a crest thins it, then the seabed through the shallows.
    vec3 body = mix(deep, shallow, smoothstep(-0.05, 0.25, offset.y + w.x));
    float through = depth / max(facingUp, 0.25);
    vec3 seabed = mix(SEABED_NIGHT, SEABED_DAY, day) * (0.85 + noise(vWorld.xz * 1.7) * 0.3);
    vec3 seen = exp(-ABSORPTION * through);
    body = mix(body, seabed * seen + mix(uLagoon, DAY_LAGOON, day) * (1.0 - seen) * 0.6, exp(-through * 2.2));

    float shore = shoreDistance(vWorld.xz);
    float coast = smoothstep(-0.9, -0.2, shore);
    // Near the island the water mirrors the dark land, its edge broken up by the waves.
    float landSide = smoothstep(3.5, 0.2, shore + normal.x * 2.0 + normal.z) * coast;
    vec3 reflected = mix(sky, mix(LAND_NIGHT, LAND_DAY, day), landSide * 0.8);
    vec3 color = mix(body, reflected, fresnel);

    // The orb (the moon by night, the sun by day) glitters on the water: a wide glare by day, a sharp path by night.
    vec3 toMoon = normalize(uMoonPosition - vWorld);
    float facing = max(dot(reflect(-toMoon, normal), toCamera), 0.0);
    float glitter = pow(facing, mix(260.0, 90.0, uDaylight));
    vec3 glint = mix(uMoonColor * 0.9, SUN_GLARE, uDaylight) * (1.0 - uRain * 0.85);
    color += glint * glitter;

    // The stream (inland water) runs to the sea: brighter streaks drift down it.
    vec3 lagoon = mix(uLagoon, DAY_LAGOON, day);
    float stream = smoothstep(-0.9, -1.6, shore);
    float flow = smoothstep(0.55, 0.8, noise(vWorld.xz * vec2(0.9, 0.22) - vec2(0.0, uTime * 0.7)));
    color = mix(color, lagoon * 1.1, stream * (0.25 + flow * 0.3));

    // The moon (or sun) on the stream too: a softer, broken sheen than the sea's sharp path, brighter on its streaks.
    color += glint * (pow(facing, 16.0) * 0.18 + pow(facing, 60.0) * 0.45) * stream * (0.6 + flow * 0.8);

    // Lamps near the water mirrored in it: a sharp shimmer where the ripples catch them and a faint warm halo.
    if (uWaterLampCount > 0) {
      vec3 mirrored = reflect(-toCamera, normal);
      vec3 lampLight = vec3(0.0);
      for (int i = 0; i < ${MAX_WATER_LAMPS}; i++) {
        if (i >= uWaterLampCount) break;
        vec3 toLamp = uWaterLamps[i].xyz - vWorld;
        if (dot(toLamp.xz, toLamp.xz) > 100.0) continue;
        float aligned = max(dot(mirrored, normalize(toLamp)), 0.0);
        lampLight += LAMP_MIRROR * (pow(aligned, 260.0) * 2.2 + pow(aligned, 24.0) * 0.08);
      }
      color += lampLight * worldLamps * (1.0 - uCelestial);
    }

    // White water round the rocks and bridge pillars in the stream, trailing downstream (+z) and churning.
    float broken = 0.0;
    if (stream > 0.01 && uObstacleCount > 0) {
      for (int i = 0; i < ${MAX_OBSTACLES}; i++) {
        if (i >= uObstacleCount) break;
        vec4 o = uObstacles[i];
        vec2 d = vWorld.xz - o.xy;
        if (abs(d.x) > o.z + 1.2 || d.y < -o.z - 0.8 || d.y > o.z * 6.0 + 2.0) continue;
        float collar = 1.0 - smoothstep(o.z, o.z + 0.3, length(d));
        float down = clamp(d.y / (o.z * 6.0 + 1.5), 0.0, 1.0);
        float halfWidth = o.z * (1.0 - down * 0.6);
        float wake = (1.0 - smoothstep(halfWidth, halfWidth + 0.22, abs(d.x))) * step(0.0, d.y) * (1.0 - down);
        broken = max(broken, max(collar, wake * 0.75));
      }
      float churn = noise(vWorld.xz * vec2(5.0, 1.8) - vec2(0.0, uTime * 2.4)) * 0.7 + noise(vWorld.xz * 11.0 + uTime) * 0.3;
      broken *= smoothstep(0.3, 0.6, churn + broken * 0.25) * stream;
    }

    // Surf rolling in over the shallows, a wash at the waterline and whitecaps, torn up by noise.
    float lace = noise(vWorld.xz * 2.3 + vec2(uTime * 0.2, 0.0)) * 0.6 + noise(vWorld.xz * 6.0 - uTime * 0.3) * 0.4;
    float surf = smoothstep(0.32, 0.0, depth) * smoothstep(0.55, 0.95, 0.5 + 0.5 * sin(depth * 38.0 - uTime * 1.9 + lace * 3.0));
    float wash = smoothstep(0.06, 0.0, depth) * 0.9;
    float caps = smoothstep(0.36, 0.58, crest) * (0.5 + uRain * 0.5);
    float foam = max(max(max(surf * coast, wash), caps) * smoothstep(0.3, 0.6, lace), broken);
    vec3 foamLit = uFoam * mix(0.5, 2.2, day);
    color = mix(color, foamLit, clamp(foam, 0.0, 1.0) * 0.8);

    if (uCelestial > 0.001) color = mix(color, clouds(vWorld), uCelestial);

    // One NaN pixel is smeared over the whole screen by the bloom, blacking it out.
    if (any(isnan(color)) || any(isinf(color))) color = uDeep;
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;
