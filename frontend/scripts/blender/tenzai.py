# Tenzai's bendings, each in its own martial art: water in tai chi, earth in a rooted stance, fire in kicks and
# punches, wind turning on himself. The frame each element leaves his hands is RELEASE_SECONDS in BendingHands.tsx.
# His entrance runs all four together; the Convergence roots him to the ground and draws them in.
#   tenzai.py -- <idle.glb> <out.glb> <tide|quake|flare|gust|intro|converge>   (see gesture.py)
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import SIDES, act, bake, beat, clip, flowing

FREE = (0,) * 6
OUT, WIDE, LOW = (0.7, 0.3, -1), (1, 0.2, -0.4), (0.5, 1, -0.3)
STOP = (0, 0.15, 1, 0, 1, 0)
PALM_UP, PALM_DOWN = (-0.2, 0.9, 0.1, 0, 0, 1), (-0.2, 0.9, 0, 0, 0, -1)
# A fist driven forwards, its back to the sky.
PUNCH = (0, 1, 0, 0, 0, -1)


def carried(acted, sway=None, turns=None, soles=None):
    """The body's weight moved over its feet (`sway`: to their left, back) without the feet sliding, the whole of it
    turned (`turns`, radians) while it is in the air, and the feet tipped (`soles`: right, left)."""
    shape, last = acted

    def moved(f):
        now = shape(f)
        across, back = flowing({0: (0.0, 0.0), last: (0.0, 0.0), **(sway or {})}, f)
        now["root"] = (across, back, flowing(turns, f) if turns else 0.0)
        for side, x in SIDES.items():
            out_, ahead, up = now["feet"][side]
            now["feet"][side] = (out_ - across * x, ahead + back, up)
        right, left = flowing({0: (0.0, 0.0), last: (0.0, 0.0), **(soles or {})}, f)
        now["soles"] = {"Right": (0.0, right), "Left": (0.0, left)}
        return now

    return moved, last


def tide():
    """Draws a wave from one side to the other, turns it over his head, and pushes it out with his whole weight."""
    push = (-0.04, 0.58, 0.03)
    return carried(
        act(
            66,
            living=True,
            R={9: (0.36, 0.2, -0.24), 19: (-0.24, 0.36, 0.06), 27: (0.1, 0.12, 0.36), 31: (0.06, 0.16, 0.0), 35: push, 43: push, 54: (0.1, 0.34, -0.3)},
            L={9: (-0.2, 0.36, -0.28), 19: (0.42, 0.14, 0.16), 27: (0.12, 0.1, 0.38), 31: (0.06, 0.16, 0.0), 35: push, 43: push, 54: (0.1, 0.34, -0.3)},
            RE={9: WIDE, 27: WIDE, 35: OUT, 43: OUT, 54: WIDE},
            LE={9: WIDE, 27: WIDE, 35: OUT, 43: OUT, 54: WIDE},
            RH={9: (0.6, 0.6, -0.3, 0, 0, 1), 19: (-0.8, 0.5, 0.2, 0, 0.3, -1), 27: (-0.5, -0.3, 0.8, 0, 1, 0.4), 35: STOP, 43: STOP, 54: PALM_DOWN},
            LH={9: (-0.8, 0.5, -0.2, 0, 0, -1), 19: (0.7, 0.5, 0.4, 0, 0.3, 1), 27: (-0.5, -0.3, 0.8, 0, 1, 0.4), 35: STOP, 43: STOP, 54: PALM_DOWN},
            RF={9: 0.15, 35: 0.03, 43: 0.05, 54: 0.15},
            LF={9: 0.15, 35: 0.03, 43: 0.05, 54: 0.15},
            hips={9: (0.02, 0, -0.3), 19: (0.02, 0, 0.3), 27: (-0.04, 0, 0.08), 35: (0.08, 0, 0), 43: (0.08, 0, 0)},
            spine={9: (0.16, 0.05, -0.4), 19: (0.02, -0.08, 0.42), 27: (-0.3, 0, 0.1), 35: (0.2, 0, 0), 43: (0.18, 0, 0), 54: (0.06, 0, 0)},
            head={9: (0.06, 0, 0.2), 19: (0, 0, -0.1), 27: (-0.05, 0, -0.1), 35: (-0.14, 0, 0), 43: (-0.14, 0, 0)},
            lift={9: -0.13, 19: -0.09, 27: -0.05, 35: -0.17, 43: -0.16, 54: -0.06},
            shoulder={27: 0.2, 34: 0.0},
            fR={7: (0.12, -0.04, 0), 54: (0.12, -0.04, 0), 60: (0.05, -0.02, 0.04)},
            fL={22: (0.06, 0, 0), 27: (0.08, 0.16, 0.08), 32: (0.06, 0.32, 0), 47: (0.06, 0.32, 0), 53: (0.03, 0.14, 0.06), 59: None},
        ),
        sway={9: (-0.13, 0.0), 19: (0.12, 0.02), 27: (0.0, 0.1), 35: (0.02, -0.17), 43: (0.02, -0.16), 56: (0, 0)},
    )


# His foot comes down at STOMP, and the stones fly at HURLED.
STOMP, HURLED = 13, 38


def quake():
    """Stamps, heaves the ground up by its roots with both arms, and drives what came loose away with two fists."""
    low, held, hip, blow = (0.16, 0.3, -0.42), (0.14, 0.34, 0.16), (0.12, -0.04, -0.24), (-0.08, 0.58, 0.0)
    strain = (0.006, 0.006, 0.01)
    return carried(
        act(
            68,
            extra=beat(18, 30, 5, R=strain, L=strain),
            living=True,
            R={7: (0.12, 0.2, 0.32), STOMP: (0.2, 0.22, -0.4), 17: low, 29: held, 34: hip, HURLED: blow, 48: blow},
            L={7: (0.12, 0.2, 0.32), STOMP: (0.2, 0.22, -0.4), 17: low, 29: held, 34: hip, HURLED: blow, 48: blow},
            RE={7: WIDE, 17: WIDE, 29: OUT, 34: LOW, HURLED: OUT, 48: OUT},
            LE={7: WIDE, 17: WIDE, 29: OUT, 34: LOW, HURLED: OUT, 48: OUT},
            RH={STOMP: PALM_DOWN, 18: PALM_UP, 29: (-0.1, 0.7, 0.5, 0, -0.5, 1), 34: PALM_UP, HURLED: PUNCH, 48: PUNCH, 58: FREE},
            LH={STOMP: PALM_DOWN, 18: PALM_UP, 29: (-0.1, 0.7, 0.5, 0, -0.5, 1), 34: PALM_UP, HURLED: PUNCH, 48: PUNCH, 58: FREE},
            RF={7: 1.3, STOMP: 1.3, 18: 0.6, 29: 0.8, 33: 1.4, 48: 1.4},
            LF={7: 1.3, STOMP: 1.3, 18: 0.6, 29: 0.8, 33: 1.4, 48: 1.4},
            hips={7: (-0.04, 0, 0), STOMP: (0.1, 0, 0), 29: (0, 0, 0), HURLED: (0.08, 0, 0), 48: (0.08, 0, 0)},
            spine={7: (-0.16, 0.06, 0), STOMP: (0.3, 0, 0), 18: (0.34, 0, 0), 29: (-0.14, 0, 0), 34: (-0.1, 0, 0), HURLED: (0.2, 0, 0), 48: (0.18, 0, 0)},
            head={7: (0.02, 0, 0), STOMP: (-0.1, 0, 0), 18: (-0.12, 0, 0), 29: (0.04, 0, 0), HURLED: (-0.18, 0, 0), 48: (-0.18, 0, 0)},
            lift={7: 0.0, STOMP: -0.24, 18: -0.26, 29: -0.14, 34: -0.17, HURLED: -0.24, 48: -0.23},
            shoulder={18: -0.05, 29: 0.16, 34: 0.05},
            fR={7: (0.1, 0.18, 0.42), STOMP - 1: (0.28, 0.06, 0), 54: (0.28, 0.06, 0), 59: (0.1, 0.03, 0.05), 65: None},
            fL={0: None, STOMP - 5: None, STOMP: (0.2, 0, 0), 60: (0.2, 0, 0), 66: None},
        ),
        sway={7: (0.1, 0.02), STOMP: (-0.04, 0), 29: (-0.05, 0.04), HURLED: (-0.05, -0.1), 48: (-0.05, -0.1), 60: (0, 0)},
        soles={7: (0.5, 0), STOMP - 1: (0.0, 0)},
    )


def flare():
    """A kick that opens the fire, a quick fist off the leading foot, and the other thrown with the hips behind it."""
    guard, hip = (-0.02, 0.28, 0.02), (0.14, -0.06, -0.2)
    jab, blow = (-0.12, 0.6, 0.04), (-0.16, 0.62, 0.02)
    return carried(
        act(
            54,
            living=True,
            R={6: guard, 12: (0.3, -0.1, -0.2), 17: hip, 20: jab, 26: hip, 36: hip},
            L={6: guard, 12: guard, 20: hip, 22: hip, 26: blow, 36: blow},
            RE={6: OUT, 12: LOW, 20: OUT, 26: LOW, 36: LOW},
            LE={6: OUT, 20: LOW, 26: OUT, 36: OUT},
            RH={6: (0, 0.5, 0.8, -1, 0, 0), 17: PALM_UP, 20: PUNCH, 26: PALM_UP, 36: PALM_UP, 46: FREE},
            LH={6: (0, 0.5, 0.8, -1, 0, 0), 20: PALM_UP, 26: PUNCH, 36: PUNCH, 46: FREE},
            RF={5: 1.4, 38: 1.4},
            LF={5: 1.4, 38: 1.4},
            hips={6: (0, 0, -0.2), 12: (-0.16, 0, 0.3), 20: (0.05, 0, 0.3), 26: (0.08, 0, -0.35), 36: (0.08, 0, -0.33)},
            spine={6: (0.1, 0, -0.15), 12: (-0.2, 0, 0.1), 20: (0.12, 0, 0.35), 26: (0.18, 0, -0.45), 36: (0.16, 0, -0.42)},
            head={6: (0, 0, 0.3), 12: (0.2, 0, -0.35), 20: (-0.06, 0, -0.55), 26: (-0.1, 0, 0.7), 36: (-0.1, 0, 0.66)},
            lift={6: -0.1, 12: -0.02, 18: -0.1, 26: -0.2, 36: -0.19},
            fR={4: (0.03, -0.12, 0), 8: (0.02, 0.2, 0.42), 12: (0.0, 0.78, 0.86), 15: (0.02, 0.4, 0.4), 18: (0.05, 0.36, 0), 40: (0.05, 0.36, 0), 45: (0.03, 0.16, 0.06), 50: None},
            fL={3: None, 14: None, 19: (0.1, -0.12, 0.03), 24: (0.12, -0.26, 0), 44: (0.12, -0.26, 0), 48: (0.05, -0.1, 0.04), 52: None},
        ),
        sway={6: (0.05, 0.02), 12: (0.08, 0.05), 18: (0, -0.08), 26: (0.0, -0.16), 36: (0, -0.15), 48: (0, 0)},
        soles={8: (0.7, 0), 12: (-0.35, 0), 18: (0, 0), 24: (0, 0.25), 44: (0, 0.25), 50: (0, 0)},
    )


# In the air over these frames, once round.
OFF, DOWN = 12, 27


def gust():
    """Winds himself up, leaps round once with his arms out like a wing, and lands low, both palms sending it off."""
    palm = (0.1, 0.5, 0.0)
    wing, tail = (0.44, 0.06, 0.2), (0.4, -0.06, -0.12)
    return carried(
        act(
            62,
            living=True,
            R={9: (-0.24, 0.3, -0.12), 16: tail, 22: wing, 27: (0.2, 0.02, 0.1), 31: palm, 41: palm, 52: (0.24, 0.24, -0.28)},
            L={9: (0.34, -0.16, -0.1), 16: wing, 22: tail, 27: (0.2, 0.02, 0.1), 31: palm, 41: palm, 52: (0.24, 0.24, -0.28)},
            RE={9: WIDE, 27: WIDE, 31: OUT, 41: OUT, 52: WIDE},
            LE={9: WIDE, 27: WIDE, 31: OUT, 41: OUT, 52: WIDE},
            RH={9: PALM_DOWN, 16: (1, 0, 0, 0, 1, 0), 22: (1, 0, 0.2, 0, 1, 0), 31: STOP, 41: STOP, 52: PALM_DOWN},
            LH={9: (1, -0.2, 0, 0, 0, -1), 16: (1, 0, 0.2, 0, 1, 0), 22: (1, 0, 0, 0, 1, 0), 31: STOP, 41: STOP, 52: PALM_DOWN},
            RF={9: 0.1, 52: 0.1},
            LF={9: 0.1, 52: 0.1},
            hips={9: (0.06, 0, -0.35), 16: (0, 0.12, 0), 22: (0, -0.12, 0), 31: (0.06, 0, 0), 41: (0.06, 0, 0)},
            spine={9: (0.22, 0, -0.45), 16: (0, 0.14, 0.25), 22: (-0.08, -0.12, 0.2), 31: (0.24, 0, 0), 41: (0.2, 0, 0)},
            head={9: (0, 0, 0.4), 16: (0, 0, 0.35), 24: (0, 0, 0.2), 31: (-0.16, 0, 0), 41: (-0.16, 0, 0)},
            lift={9: -0.2, OFF: -0.06, 19: 0.3, DOWN: -0.04, 31: -0.25, 41: -0.23, 54: -0.05},
            fR={8: (0.1, 0, 0), OFF: (0.08, 0, 0), 19: (0.02, 0.06, 0.5), DOWN: (0.14, -0.1, 0), 48: (0.14, -0.1, 0), 53: (0.06, -0.05, 0.05), 58: None},
            fL={8: (0.1, 0, 0), OFF: (0.08, 0, 0), 19: (0.04, -0.12, 0.34), DOWN: (0.12, 0.14, 0), 50: (0.12, 0.14, 0), 55: (0.05, 0.06, 0.05), 60: None},
        ),
        turns={0: 0.0, OFF - 1: 0.0, DOWN + 1: 2 * math.pi, 62: 2 * math.pi},
        sway={9: (-0.08, 0), OFF: (0, 0), DOWN: (0, 0), 31: (0, -0.08), 41: (0, -0.07), 54: (0, 0)},
        soles={OFF: (0.3, 0.3), 19: (0.8, 0.8), DOWN: (0.1, 0.1), 31: (0, 0)},
    )


def mixed(a, z, share):
    """Everything two shapes hold, part of the way from one to the other."""
    if isinstance(a, dict):
        return {name: mixed(a[name], z[name], share) for name in a}
    if isinstance(a, tuple):
        return tuple(mixed(p, q, share) for p, q in zip(a, z))
    return a + (z - a) * share


# Frames over which one bending turns into the next, and how high a foot steps to its new place meanwhile.
JOIN, STEP = 10, 0.07
# Each bending of his entrance: the frame its own clip would have begun on, and the one it takes over at
# (ENTRANCE in tenzai/entrance.ts).
FLOW = ((tide, 0, 0), (quake, 37, 42), (flare, 79, 83), (gust, 111, 115))


def intro():
    """The four bendings in one breath: each grows out of the last one's follow-through, his feet stepping across."""
    parts = [(bending()[0], begins, takes) for bending, begins, takes in FLOW]

    def shape(f):
        at = max(i for i, (_, _, takes) in enumerate(parts) if f >= takes)
        moved, begins, takes = parts[at]
        now = moved(f - begins)
        if at > 0 and f < takes + JOIN:
            share = (f - takes) / JOIN
            before, began, _ = parts[at - 1]
            old = before(f - began)
            now, new = mixed(old, now, share * share * (3 - 2 * share)), now
            for side in SIDES:
                far = math.dist(old["feet"][side][:2], new["feet"][side][:2])
                out_, ahead, up = now["feet"][side]
                now["feet"][side] = (out_, ahead, up + min(STEP, far * 0.5) * math.sin(math.pi * share))
        return now

    return shape, FLOW[-1][1] + 62


# Both fists come down and the elements answer (CONVERGE_SECONDS in tenzai/entrance.ts).
CALLED = 36


def converge():
    """Plants himself wide, gathers everything from the ground to over his head, and brings it down into himself."""
    low, side, crown, core = (0.2, 0.24, -0.44), (0.52, 0.1, 0.04), (0.04, 0.16, 0.44), (0.1, 0.16, -0.24)
    strain = (0.005, 0.005, 0.008)
    arms = {8: low, 18: side, 28: crown, CALLED: core, 52: core}
    palms = {8: PALM_UP, 18: (1, 0.2, 0.3, 0, 0, 1), 28: (-0.6, 0.2, 0.8, 0, 0, -1), CALLED: PALM_UP, 52: PALM_UP, 62: FREE}
    elbows = {8: WIDE, 28: WIDE, CALLED: (0.9, 0.7, -0.4), 52: (0.9, 0.7, -0.4)}
    fists = {8: 0.2, 28: 0.15, CALLED - 3: 1.4, 54: 1.4}
    return carried(
        act(
            70,
            extra=beat(CALLED + 1, 52, 5, R=strain, L=strain),
            living=True,
            R=arms,
            L=arms,
            RE=elbows,
            LE=elbows,
            RH=palms,
            LH=palms,
            RF=fists,
            LF=fists,
            hips={8: (0.05, 0, 0), 28: (-0.04, 0, 0), CALLED: (0.06, 0, 0), 52: (0.05, 0, 0)},
            spine={8: (0.24, 0, 0), 28: (-0.24, 0, 0), CALLED: (0.12, 0, 0), 52: (0.02, 0, 0)},
            head={8: (0.08, 0, 0), 28: (-0.18, 0, 0), CALLED: (0.06, 0, 0), 52: (-0.08, 0, 0)},
            lift={8: -0.17, 28: -0.05, CALLED: -0.24, 52: -0.21, 64: -0.04},
            shoulder={28: 0.2, CALLED: 0.02},
            fR={3: None, 6: (0.1, 0, 0.06), 9: (0.2, 0, 0), 56: (0.2, 0, 0), 60: (0.1, 0, 0.05), 64: None},
            fL={9: None, 13: (0.1, 0, 0.06), 16: (0.2, 0, 0), 60: (0.2, 0, 0), 64: (0.1, 0, 0.05), 68: None},
        ),
        sway={6: (0.05, 0), 13: (-0.05, 0), 20: (0, 0), 58: (0.04, 0), 64: (-0.02, 0)},
    )


bake(*{f.__name__: f for f in (tide, quake, flare, gust, intro, converge)}[clip]())
