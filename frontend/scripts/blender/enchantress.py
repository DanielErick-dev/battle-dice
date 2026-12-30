# The Enchantress's own clips, all but Meshy's idle and run: her two dances, `ball-cast` (the Crimson Ball: one turn, the
# spell drawn up it and thrown) and `ball-dance` (the Grand Ball: a curtsy, a waltz, a double pirouette and the final
# pose), her entrance with the handbag (`handbag-walk`), the blown `kiss` and the finger wagged "no" (`refuse`).
#   enchantress.py -- <idle.glb> <out.glb> <clip>   (see gesture.py)
import math
import os
import sys

from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import ARM, FOOT, HANGING, HUNG, SIDES, act, bake, beat, clip, head

TURN = 2 * math.pi
# The ball of the foot, which a dancer turns and rises on, from the ankle.
BALL = {side: head(f"{side}ToeBase") - head(f"{side}Foot") for side in SIDES}
REST = {side: Vector((FOOT[side].x, *(FOOT[side] + BALL[side])[1:])) for side in SIDES}
for side in SIDES:
    BALL[side].x = 0


def flow(keys, t):
    """The value at `t` of `keys` ({frame: number or tuple}), gliding through each key without stopping on it."""
    frames = sorted(keys)
    values = [keys[f] if isinstance(keys[f], tuple) else (keys[f],) for f in frames]
    if t <= frames[0]:
        found = values[0]
    elif t >= frames[-1]:
        found = values[-1]
    else:
        i = next(n for n in range(len(frames) - 1) if t <= frames[n + 1])
        span = frames[i + 1] - frames[i]
        s = (t - frames[i]) / span
        found = tuple(
            (2 * s**3 - 3 * s**2 + 1) * values[i][axis]
            + (s**3 - 2 * s**2 + s) * span * slope(frames, values, i, axis)
            + (3 * s**2 - 2 * s**3) * values[i + 1][axis]
            + (s**3 - s**2) * span * slope(frames, values, i + 1, axis)
            for axis in range(len(values[i]))
        )
    return found if isinstance(keys[frames[0]], tuple) else found[0]


def slope(frames, values, i, axis):
    """Monotone, so nothing swings past the pose it is heading for; still at both ends and at every turning point."""
    if i in (0, len(frames) - 1):
        return 0.0
    before = (values[i][axis] - values[i - 1][axis]) / (frames[i] - frames[i - 1])
    after = (values[i + 1][axis] - values[i][axis]) / (frames[i + 1] - frames[i])
    return 0.0 if before * after <= 0 else 2 * before * after / (before + after)


class Footwork:
    """Feet that stay where they are put while the body turns and travels over them. Each side is a list of stances,
    (first frame, last frame, out, ahead) from where that foot would stand under the body, and of `air` keys for a leg
    held up between two of them: frame -> (out, ahead, up, toes)."""

    def __init__(self, root, stances, air, rise):
        self.root, self.stances, self.air, self.rise = root, stances, air, rise

    def carried(self, t):
        x, y, heading = flow(self.root, t)
        return Vector((x, y, 0)), Matrix.Rotation(heading, 3, "Z")

    def floor(self, side, stance, t):
        """Where the planted ball of the foot is at `t`, as the body sees it."""
        start, end, out, ahead = stance
        at, turned = self.carried((start + end) / 2)
        planted = at + turned @ (REST[side] + Vector((out * SIDES[side], -ahead, 0)))
        at, turned = self.carried(t)
        return turned.transposed() @ (planted - at)

    def foot(self, side, t):
        """The ankle from its resting place (out, behind, up) and how far the foot tips onto its toes."""
        stances = self.stances[side]
        rise = max(0.0, flow(self.rise, t))
        ball, tip = None, rise
        for stance in stances:
            if stance[0] <= t <= stance[1]:
                ball = self.floor(side, stance, t)
        if ball is None:
            before = max((s for s in stances if s[1] < t), key=lambda s: s[1])
            after = min((s for s in stances if s[0] > t), key=lambda s: s[0])
            off, on = before[1], after[0]
            held = {f: v for f, v in self.air.get(side, {}).items() if off < f < on}
            lift = self.floor(side, before, off)
            land = self.floor(side, after, on)
            path = {off: (*lift, flow(self.rise, off)), on: (*land, flow(self.rise, on))}
            for f, (out, ahead, up, toes) in held.items():
                path[f] = (*(REST[side] + Vector((out * SIDES[side], -ahead, up))), toes)
            x, y, z, tip = flow(path, t)
            if not held:
                arc = math.sin((t - off) / (on - off) * math.pi)
                z, tip = z + 0.055 * arc, tip + 0.45 * arc
            ball = Vector((x, y, z))
        ankle = ball - Matrix.Rotation(tip, 3, "X") @ BALL[side] - FOOT[side]
        return (ankle.x * SIDES[side], -ankle.y, ankle.z), tip


def dance(last, root, stances, rise, air=None, grips=(), **tracks):
    """A clip out of standing at rest and back: `tracks` as in gesture's act, but flowing; the feet by Footwork. A hand
    in `grips` closes all its fingers alike, round what it holds."""
    feet = Footwork(root, stances, air or {}, rise)
    rest = {
        "R": HUNG, "L": HUNG, "RE": tuple(HANGING), "LE": tuple(HANGING), "RH": (0.0,) * 6, "LH": (0.0,) * 6,
        "RF": 0.4, "LF": 0.4, "hips": (0.0,) * 3, "spine": (0.0,) * 3, "head": (0.0,) * 3, "lift": 0.0, "shoulder": 0.0,
    }
    keyed = {name: {0: still, last: still, **tracks.get(name, {})} for name, still in rest.items()}

    def shape(f):
        now = {name: flow(track, f) for name, track in keyed.items()}
        placed = {side: feet.foot(side, f) for side in SIDES}
        curled = {side: now[f"{side[0]}F"] for side in SIDES}
        return {
            "root": flow(root, f),
            "lift": now["lift"], "hips": now["hips"], "spine": now["spine"], "head": now["head"],
            "shoulder": now["shoulder"], "toes": 0.0,
            "feet": {side: placed[side][0] for side in SIDES},
            "soles": {side: (0.0, placed[side][1]) for side in SIDES},
            "wrist": {side: now[side[0]] for side in SIDES},
            "elbow": {side: Vector(now[f"{side[0]}E"]) for side in SIDES},
            "hand": {side: now[f"{side[0]}H"] for side in SIDES},
            "fist": 0.3,
            # The little finger leads and the index stays long, as a dancer's hand.
            "fingers": {
                side: dict.fromkeys(("Index", "Middle", "Ring", "Pinky"), curled[side]) if side in grips else {"Index": curled[side] * 0.35, "Middle": curled[side], "Ring": curled[side] * 0.9, "Pinky": curled[side] * 0.6}
                for side in SIDES
            },
        }

    return shape, last


# Arms: the wrist from the shoulder (out, ahead, up) and where the elbow points (out, behind, up).
ROUND, WIDE, LOW = (1.0, 0.1, -0.35), (0.8, 0.5, -0.5), (0.7, 0.8, -0.5)
OPEN_HAND = (0.7, 0.5, 0.1, 0, 0.5, 0.8)
SOFT = (0.6, 0.45, -0.25, -0.2, 0.3, -1)


def ball_dance():
    side_low, heart = (0.33, 0.12, -0.2), (-0.13, 0.2, -0.1)
    held_out, held_in = (0.35, 0.16, 0.04), (0.06, 0.31, -0.03)
    crown, sky, trail = (-0.06, 0.09, 0.36), (0.12, 0.05, 0.4), (0.36, -0.1, -0.1)
    return dance(
        164,
        root={0: (0, 0, 0), 26: (0, 0, 0), 40: (0.14, 0.05, TURN * 0.26), 53: (0.1, 0.16, TURN * 0.5), 66: (-0.1, 0.16, TURN * 0.74),
              80: (-0.05, 0.02, TURN * 0.97), 90: (0, 0, TURN * 1.0), 107: (0, 0, TURN * 2), 124: (0, 0, TURN * 3), 164: (0, 0, TURN * 3)},
        stances={
            "Left": [(0, 26, 0, 0), (33, 44, -0.02, 0.1), (51, 62, -0.02, 0.05), (69, 80, 0, 0), (86, 126, -0.09, -0.08), (133, 150, 0.02, 0.16), (158, 164, 0, 0)],
            "Right": [(0, 3, 0, 0), (11, 34, -0.02, -0.24), (42, 53, -0.02, 0.05), (60, 71, -0.02, 0.1), (78, 91, 0.03, -0.12), (126, 147, 0.02, -0.26), (155, 164, 0, 0)],
        },
        air={"Right": {98: (-0.02, 0.16, 0.4, 1.1), 116: (-0.02, 0.16, 0.4, 1.1)}},
        rise={0: 0, 26: 0, 38: 0.35, 44: 0.08, 56: 0.4, 62: 0.08, 74: 0.35, 80: 0.05, 90: 0.0, 98: 0.75, 116: 0.75, 126: 0.05, 164: 0},
        lift={14: -0.17, 19: -0.17, 28: -0.08, 38: -0.02, 44: -0.06, 56: -0.01, 62: -0.06, 74: -0.02, 82: -0.06, 90: -0.11, 98: 0.02, 116: 0.02, 127: -0.1, 134: -0.13, 143: -0.13},
        R={9: side_low, 17: heart, 28: (0.2, 0.22, -0.1), 38: held_in, 56: (0.1, 0.32, 0.02), 74: held_in, 88: (0.02, 0.34, -0.12), 99: crown, 115: crown, 131: sky, 143: sky, 154: side_low},
        L={9: side_low, 18: (0.4, 0.02, -0.06), 28: (0.36, 0.1, -0.06), 38: held_out, 56: (0.36, 0.14, 0.1), 74: held_out, 88: (0.38, 0.04, -0.02), 99: crown, 115: crown, 131: trail, 143: trail, 154: (0.28, 0.04, -0.3)},
        RE={9: WIDE, 28: WIDE, 38: ROUND, 88: ROUND, 99: (1, 0.25, 0.1), 115: (1, 0.25, 0.1), 131: (1, 0.2, -0.2), 143: (1, 0.2, -0.2), 154: LOW},
        LE={9: WIDE, 28: WIDE, 38: ROUND, 88: ROUND, 99: (1, 0.25, 0.1), 115: (1, 0.25, 0.1), 131: (0.5, 0.7, -0.6), 143: (0.5, 0.7, -0.6), 154: LOW},
        RH={9: OPEN_HAND, 17: (-0.75, 0.1, 0.2, -0.1, -1, 0), 30: SOFT, 88: SOFT, 99: (-0.6, 0.1, 0.7, -0.3, -0.2, -1), 115: (-0.6, 0.1, 0.7, -0.3, -0.2, -1), 131: (0.3, 0.1, 0.9, 0, 1, 0.1), 143: (0.3, 0.1, 0.9, 0, 1, 0.1), 154: OPEN_HAND},
        LH={9: OPEN_HAND, 18: OPEN_HAND, 38: OPEN_HAND, 88: SOFT, 99: (-0.6, 0.1, 0.7, -0.3, -0.2, -1), 115: (-0.6, 0.1, 0.7, -0.3, -0.2, -1), 131: (0.8, -0.2, 0.1, 0, 0, -1), 143: (0.8, -0.2, 0.1, 0, 0, -1), 154: OPEN_HAND},
        RF={9: 0.2, 154: 0.2},
        LF={9: 0.2, 154: 0.2},
        shoulder={90: 0.0, 99: 0.22, 115: 0.22, 131: 0.08, 143: 0.08},
        hips={16: (0.1, 0, 0), 28: (0, 0, 0), 47: (0, 0.05, 0), 65: (0, -0.05, 0), 88: (0, 0, 0), 133: (-0.03, 0, -0.1), 143: (-0.03, 0, -0.1)},
        spine={16: (0.3, 0, -0.08), 28: (-0.04, 0, 0), 38: (-0.12, -0.1, 0.12), 56: (-0.14, 0.12, 0.06), 74: (-0.12, -0.08, 0.1), 88: (0.03, 0, -0.32), 99: (-0.08, 0, 0.05), 115: (-0.08, 0, 0), 132: (-0.26, -0.12, -0.18), 143: (-0.26, -0.12, -0.18), 154: (0.02, 0, 0)},
        head={16: (0.18, 0.05, 0.1), 28: (-0.05, 0, 0), 38: (-0.08, 0.08, 0.4), 56: (-0.08, -0.1, 0.4), 74: (-0.06, 0.08, 0.35), 88: (0, 0, 0.3), 99: (-0.05, 0, 0.15), 115: (-0.05, 0, 0.1), 132: (-0.14, 0.06, -0.12), 143: (-0.14, 0.06, -0.12), 154: (0, 0, 0)},
    )


def ball_cast():
    coil, sweep, high, thrown = (-0.26, 0.2, -0.28), (0.34, 0.16, -0.12), (0.04, 0.12, 0.4), (0.14, 0.4, -0.1)
    pulled = (0.1, 0.27, -0.12)
    away = (0.36, -0.06, -0.12)
    return dance(
        80,
        root={0: (0, 0, 0), 12: (0, 0, 0.12), 25: (0, 0, -TURN * 0.5), 39: (0, 0, -TURN), 80: (0, 0, -TURN)},
        stances={
            "Left": [(0, 6, 0, 0), (11, 38, -0.09, -0.07), (45, 64, 0.02, 0.2), (72, 80, 0, 0)],
            "Right": [(0, 14, 0, 0), (35, 61, 0.04, -0.14), (69, 80, 0, 0)],
        },
        air={"Right": {21: (-0.03, 0.05, 0.2, 0.9), 28: (-0.02, 0.05, 0.2, 0.9)}},
        rise={0: 0, 11: 0, 20: 0.6, 31: 0.6, 39: 0.1, 80: 0},
        lift={10: -0.1, 20: 0.01, 31: 0.0, 39: -0.03, 48: -0.13, 60: -0.1, 72: 0},
        R={10: coil, 20: sweep, 31: (0.2, 0.1, 0.3), 39: high, 47: thrown, 53: thrown, 59: pulled, 65: pulled, 73: (0.18, 0.16, -0.34)},
        L={10: (0.34, 0.05, -0.16), 20: (0.36, 0.1, -0.02), 31: (0.3, 0.2, 0.02), 39: (0.36, 0.08, 0.02), 47: away, 65: away, 73: (0.22, 0.02, -0.36)},
        RE={10: (0.9, 0.2, -0.2), 20: WIDE, 31: ROUND, 39: (1, 0.2, -0.1), 47: (0.6, 0.3, -1), 65: (0.8, 0.4, -0.8)},
        LE={10: LOW, 20: ROUND, 39: ROUND, 47: (0.5, 0.8, -0.4), 65: (0.5, 0.8, -0.4)},
        RH={10: (-0.6, 0.4, -0.5, 0, -0.4, 1), 20: OPEN_HAND, 31: (0.3, 0.2, 0.8, 0, 1, 0), 39: (-0.1, -0.1, 0.95, 0, 1, 0.1), 47: (0, 0.35, 0.95, 0, 1, 0), 53: (0, 0.35, 0.95, 0, 1, 0), 59: (0, 0.7, 0.7, 0, -0.6, 1), 65: (0, 0.7, 0.7, 0, -0.6, 1)},
        LH={10: SOFT, 20: OPEN_HAND, 39: OPEN_HAND, 47: (0.8, -0.2, 0.2, 0, 0, -1), 65: (0.8, -0.2, 0.2, 0, 0, -1)},
        RF={10: 0.35, 31: 0.15, 47: 0.02, 53: 0.02, 60: 1.1, 66: 1.0},
        LF={10: 0.2, 73: 0.25},
        shoulder={31: 0.05, 39: 0.14, 47: 0.0},
        hips={10: (0.06, 0, 0.14), 20: (0, 0, 0), 39: (0, 0, 0), 48: (0.07, 0, 0.06), 65: (0.03, 0, 0.03)},
        spine={10: (0.2, -0.05, 0.42), 20: (-0.03, 0, -0.1), 31: (-0.1, 0.04, -0.1), 39: (-0.2, 0.06, -0.14), 48: (0.2, 0, 0.24), 54: (0.18, 0, 0.22), 60: (0.02, 0, -0.06), 66: (0.02, 0, -0.06)},
        head={10: (0.12, 0, 0.1), 20: (0, 0, -0.35), 31: (-0.04, 0, -0.25), 39: (-0.12, 0, 0.06), 48: (-0.12, 0, -0.2), 54: (-0.12, 0, -0.2), 60: (0.06, -0.08, 0.04), 66: (0.06, -0.08, 0.04)},
    )


# The stage carries her this far in, slowing into her spot (introWalk in her sheet, Presentation.tsx): her feet match it.
WALKED, WALK = 1.05 * 1.9015, 88


def travelled(f):
    return WALKED * (1 - (1 - min(1.0, f / WALK)) ** 1.6)


def at_distance(s):
    return WALK * (1 - (1 - min(1.0, max(0.0, s / WALKED))) ** 0.625)


# Hanging down, its palm to her thigh: the handle runs fore and aft through the closed fingers.
BAG_HAND = (0, 0.05, -1, -1, 0, 0)


def handbag_walk():
    """A slow catwalk: each foot set on the line of the other, the hip rising over the leg she stands on and the
    shoulders answering it, the bag swinging from her right hand, the other on her hip."""
    steps = {
        "Left": [(-1, 0, 0.3), (0.87, 0.62, 1.1), (1.6, 1.38, 1.8), (WALKED, 1.93, 9)],
        "Right": [(-1, 0, 0.03), (0.47, 0.2, 0.7), (1.25, 1.0, 1.5), (WALKED, 1.74, 9)],
    }
    stances, standing, landing = {}, {}, {}
    for side, places in steps.items():
        stances[side] = []
        for index, (middle, on, off) in enumerate(places):
            first, last = at_distance(on) if index else 0, at_distance(off)
            still = index in (0, len(places) - 1)
            goal = 0 if index == 0 else middle
            stances[side].append((first, last, 0 if still else -0.145, goal - travelled((first + last) / 2)))
            if index:
                landing[round(first)] = SIDES[side]
            if not still:
                standing[round((first + last) / 2)] = SIDES[side]
    settled = WALK - 12
    rolls = {0: 0.0, **{f: float(x) for f, x in standing.items()}, settled: -0.6, WALK: 0.0}
    yaws = {0: 0.0, **{f: float(x) for f, x in landing.items() if f < settled}, WALK: 0.0}
    frames = range(WALK + 1)
    roll, yaw = ({f: flow(track, f) for f in frames} for track in (rolls, yaws))
    hip, away = (0.13, -0.05, -0.36), (0.17, 0.02, -0.455)
    return dance(
        WALK,
        root={f: (0.03 * roll[f], -travelled(f), 0) for f in frames},
        stances=stances,
        rise={0: 0, 8: 0.12, 60: 0.1, WALK: 0},
        lift={f: -0.03 * min(1, f / 8, (WALK - f) / 14) + 0.016 * abs(roll[f]) for f in frames},
        hips={f: (0, -0.15 * roll[f], -0.17 * yaw[f]) for f in frames},
        spine={f: (-0.07 * min(1, f / 10, (WALK - f) / 10), 0.17 * roll[f], 0.27 * yaw[f]) for f in frames},
        head={f: (0.02, 0.03 * roll[f], -0.09 * yaw[f]) for f in frames},
        R={**{f: (away[0], away[1] + 0.15 * yaw[f], away[2]) for f in frames if 6 <= f <= settled}},
        RE={8: (0.35, 1, 0), settled: (0.35, 1, 0)},
        RH={6: BAG_HAND, settled: BAG_HAND},
        RF={0: 1.35, WALK - 4: 1.35},
        L={8: hip, settled: hip},
        LE={8: (1, 0.55, 0), settled: (1, 0.55, 0)},
        LH={8: (-0.5, 0.6, -0.5, -1, 0.1, 0), settled: (-0.5, 0.6, -0.5, -1, 0.1, 0)},
        LF={8: 0.5, settled: 0.5},
        grips=("Right",),
    )


# Her lips from the head's joint, out in front of it and up, in metres (MOUTH in solidHeart.ts); a hand's length.
MOUTH = (0.112, -0.004)
HAND = (head("RightHandMiddle3") - head("RightHand")).length * 1.12


def by_mouth(across, ahead, up):
    """A wrist held by her mouth, whatever the head does: a place from it, to her left, ahead and up (metres)."""
    return tuple(value / ARM for value in (across, MOUTH[0] + ahead, MOUTH[1] + up))


def holding(track):
    """Keeps the right wrist by the mouth through `track` ({frame: (how firmly, place)})."""

    def hold(f, now):
        firm = flow({at: float(value[0]) for at, value in track.items()}, f)
        now["held"] = {"Right": (max(0.0, firm), *flow({at: value[1] for at, value in track.items()}, f))}

    return hold


def kiss():
    """Fingertips to her lips, and the open hand sends it off (it leaves at KISS.release, kissTiming.ts)."""
    up = Vector((0.34, -0.3, 0.89)).normalized() * HAND
    lips, sent = by_mouth(-up.x, 0.012 - up.y, -up.z), by_mouth(-0.07, 0.27, -0.13)
    to_lips, away = (-0.34, -0.3, 0.89, -0.25, -0.95, -0.25), (-0.1, 0.97, 0.25, -0.5, -0.1, 0.85)
    return act(
        84,
        extra=holding({0: (0, lips), 4: (0, lips), 17: (1, lips), 27: (1, lips), 38: (1, sent), 56: (1, sent), 76: (0, sent), 84: (0, sent)}),
        RE={0: LOW, 17: (0.55, 0.1, -1), 58: (0.5, 0.2, -1)},
        RH={5: (0,) * 6, 17: to_lips, 27: to_lips, 38: away, 58: away, 76: (0,) * 6},
        RF={17: 0.28, 27: 0.25, 38: 0.05, 58: 0.1},
        RI={17: 0.14, 27: 0.12, 38: 0.02, 58: 0.05},
        L={18: (0.12, -0.03, -0.37), 60: (0.12, -0.03, -0.37)},
        LE={18: (1, 0.55, 0), 60: (1, 0.55, 0)},
        LH={18: (-0.5, 0.6, -0.5, -1, 0.1, 0), 60: (-0.5, 0.6, -0.5, -1, 0.1, 0)},
        LF={18: 0.5, 60: 0.5},
        hips={18: (0, 0.06, 0), 40: (0, 0.07, 0.05), 60: (0, 0.06, 0)},
        spine={17: (0.05, -0.08, 0), 38: (0.09, -0.08, -0.05), 58: (0.05, -0.07, -0.03)},
        head={17: (0.12, 0.08, 0), 27: (0.12, 0.08, 0), 38: (-0.06, 0.06, 0), 58: (-0.04, 0.08, 0)},
    )


def refuse():
    """Her forefinger wagged at a charmed rival whose attack is lost, the head shaken after it: teasing, not stern."""
    beside = by_mouth(-0.24, 0.13, -0.15)
    raised = (0, 0.12, 1, 0.05, 1, 0.05)
    return act(
        66,
        extra=lambda f, now: (
            holding({0: (0, beside), 2: (0, beside), 15: (1, beside), 50: (1, beside), 63: (0, beside), 66: (0, beside)})(f, now),
            beat(12, 50, 3, RH=(0.42, 0, 0, 0, 0, 0))(f, now),
            beat(14, 52, 3, head=(0, 0, 0.14))(f, now),
        ),
        RE={0: LOW, 15: (0.5, 0.1, -1), 50: (0.5, 0.1, -1)},
        RH={15: raised, 50: raised},
        RF={12: 1.3, 52: 1.3},
        RI={10: 0.04, 52: 0.04},
        L={16: (0.12, -0.03, -0.37), 50: (0.12, -0.03, -0.37)},
        LE={16: (1, 0.55, 0), 50: (1, 0.55, 0)},
        LH={16: (-0.5, 0.6, -0.5, -1, 0.1, 0), 50: (-0.5, 0.6, -0.5, -1, 0.1, 0)},
        LF={16: 0.5, 50: 0.5},
        hips={16: (0, 0.06, 0), 50: (0, 0.06, 0)},
        spine={15: (0.02, -0.07, 0), 50: (0.02, -0.07, 0)},
        head={15: (0.05, 0.09, 0), 50: (0.05, 0.09, 0)},
    )


CLIPS = {"ball-cast": ball_cast, "ball-dance": ball_dance, "handbag-walk": handbag_walk, "kiss": kiss, "refuse": refuse}
bake(*CLIPS[clip]())
