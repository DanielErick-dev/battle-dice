import { GLSL_NOISE } from "@/features/shared/three/glslNoise";

/** The three curled marks of her eye, for a shader that draws on `p` within a unit circle; they ride a ring at 0.53. */
export const GLSL_TOMOE = /* glsl */ `
  ${GLSL_NOISE}
  vec2 turned(vec2 p, float a) { return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
  /** One curled mark: a round head on the ring, its tail thinning back along it. */
  float mark(vec2 p) {
    float head = 0.125 - length(p - vec2(0.0, 0.53));
    float turn = atan(p.x, p.y);
    float back = clamp(turn / 1.25, 0.0, 1.0);
    float path = 0.53 + 0.11 * sin(back * 2.2);
    float tail = 0.115 * pow(1.0 - back, 0.85) - abs(length(p) - path);
    // Past its tip: how far off the tip is, so a glow round the mark ends round too.
    float past = -length(p - 0.619 * vec2(sin(1.25), cos(1.25)));
    return max(head, turn < 0.0 ? past : turn < 1.25 ? tail : past);
  }
  /** Above 0 inside one of the three, whirled round by \`whirl\`. */
  float marks(vec2 p, float whirl) {
    return max(mark(turned(p, whirl)), max(mark(turned(p, whirl + 2.09440)), mark(turned(p, whirl + 4.18879))));
  }`;
