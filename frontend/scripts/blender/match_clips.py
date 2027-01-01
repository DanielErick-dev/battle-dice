# Clips of the match made on the character's own body, in place of the exports they came with (kept in parts/). The clip
# is named after its file, which is how build-characters.mjs finds it.
#   match_clips.py -- <idle.glb> <out.glb> <clip>   (see gesture.py)
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, beat, clip

# As in signature.py: wrists from the shoulder (out, ahead, up), hands as fingers then palm.
OUT, WIDE = (0.7, 0.3, -1), (1, 0.2, -0.4)
FREE = (0,) * 6


def call_for_help():
    """Going under: both arms flung up, clutching at the air one after the other, face to the sky. A loop."""
    high, low = (0.16, 0.12, 0.54), (0.3, 0.2, 0.36)
    grab, open_ = (0, 0.4, 1, 0, 1, 0), (0.2, 0.1, 1, 0, 1, 0)
    turns = lambda one, other: {0: one, 12: other, 24: one, 36: other, 48: one}
    return act(
        48,
        loop=True,
        R=turns(high, low),
        L=turns(low, high),
        RE={0: WIDE, 48: WIDE},
        LE={0: WIDE, 48: WIDE},
        RH=turns(open_, grab),
        LH=turns(grab, open_),
        RF=turns(0.05, 0.9),
        LF=turns(0.9, 0.05),
        spine=turns((-0.12, 0.16, 0.1), (-0.04, -0.16, -0.1)),
        head=turns((-0.45, -0.1, 0.15), (-0.35, 0.1, -0.15)),
        shoulder={0: 0.3, 48: 0.3},
        lift=turns(0.0, -0.05),
        extra=beat(0, 48, 9, head=(0.02, 0.02, 0), spine=(0.015, 0, 0)),
    )


def leap():
    """Gathers, springs and flies forwards through something, arms first. Ends in the air."""
    behind, ahead = (0.24, -0.34, -0.3), (0.02, 0.5, 0.16)
    return act(
        30,
        loop=True,
        **{side: {0: None, 9: behind, 16: (0.12, 0.44, 0.1), 21: ahead, 30: ahead} for side in "RL"},
        **{side + "E": {0: None, 9: (0.6, 1, 0), 18: OUT, 30: OUT} for side in "RL"},
        **{side + "F": {0: 0.4, 16: 0.1, 30: 0.1} for side in "RL"},
        lift={0: 0.0, 9: -0.24, 15: 0.08, 22: 0.3, 30: 0.26},
        hips={0: None, 9: (0.3, 0, 0), 16: (0.5, 0, 0), 23: (0.95, 0, 0), 30: (1.1, 0, 0)},
        spine={0: None, 9: (0.5, 0, 0), 16: (-0.1, 0, 0), 30: (-0.2, 0, 0)},
        head={0: None, 9: (-0.35, 0, 0), 16: (-0.3, 0, 0), 30: (-0.5, 0, 0)},
        fR={0: None, 10: None, 16: (0, -0.3, 0.1), 23: (0, -0.62, 0.62), 30: (0, -0.72, 0.72)},
        fL={0: None, 9: None, 15: (0, 0.12, 0.22), 23: (0, -0.45, 0.56), 30: (0, -0.62, 0.66)},
        toes={0: 0.0, 10: 0.0, 16: 0.7, 23: 1.3, 30: 1.4},
    )


def warm_hands():
    """By the campfire: palms held out to the heat, rubbed together, held out again. Out of the idle and back to it."""
    heat, near = (-0.04, 0.38, -0.22), (-0.13, 0.27, -0.2)
    to_fire, rub = (0, 0.7, 0.7, 0, 0.8, -0.5), (-0.2, 1, 0.4, -1, 0, 0.2)
    side = lambda s: {
        s: {18: heat, 62: heat, 72: near, 102: near, 114: heat, 146: heat},
        s + "E": {18: OUT, 146: OUT},
        s + "H": {18: to_fire, 62: to_fire, 72: rub, 102: rub, 114: to_fire, 146: to_fire},
        s + "F": {18: 0.12, 62: 0.16, 72: 0.1, 102: 0.1, 114: 0.12, 146: 0.14},
    }

    def alive(f, now):
        # Rubbing: one palm up as the other goes down.
        edge = max(0.0, min(1.0, (f - 71) / 5, (103 - f) / 5))
        slide = 0.035 * edge * math.sin((f - 71) * 0.95)
        for name, way in (("R", 1), ("L", -1)):
            out_, ahead, up = now[name]
            now[name] = (out_, ahead + slide * way, up + slide * way * 0.4)
        # Breath, and the weight going from foot to foot.
        now["spine"] = tuple(v + d for v, d in zip(now["spine"], (0.015 * math.sin(f * 0.13), 0, 0)))

    return act(
        168,
        **side("R"),
        **side("L"),
        spine={18: (0.14, 0, 0), 62: (0.17, 0.03, 0), 86: (0.1, -0.03, 0), 114: (0.16, 0, 0.05), 146: (0.14, 0, 0)},
        hips={40: (0.03, 0.03, 0), 86: (0.02, -0.03, 0), 130: (0.03, 0.02, 0)},
        head={18: (0.16, 0, 0), 50: (0.2, 0.05, 0), 72: (0.24, 0, 0), 96: (0.02, 0, 0.3), 108: (0.02, 0, 0.3), 124: (0.18, 0, 0), 146: (0.14, 0, 0)},
        shoulder={18: 0.08, 72: 0.16, 102: 0.14, 146: 0.06},
        lift={40: -0.03, 86: -0.015, 130: -0.03},
        extra=alive,
    )


def chat():
    """Talking to whoever is beside them: an open hand, then both, a shrug and a nod. Out of the idle and back to it."""
    # The elbows stay by the ribs.
    low = (0.12, 0.8, -1)
    return act(
        120,
        R={12: (0.12, 0.28, -0.28), 24: (0.2, 0.32, -0.22), 34: (0.1, 0.28, -0.29), 46: (0.22, 0.26, -0.24), 60: (0.26, 0.2, -0.22), 72: (0.26, 0.2, -0.21), 88: (0.16, 0.26, -0.26), 102: (0.14, 0.18, -0.36)},
        L={36: None, 48: (0.2, 0.24, -0.27), 60: (0.26, 0.2, -0.22), 72: (0.26, 0.2, -0.21), 90: (0.18, 0.12, -0.42), 106: None},
        RE={12: low, 102: low},
        LE={48: low, 90: low},
        RH={12: (0.2, 0.8, 0.4, -0.5, 0, 0.8), 24: (0.6, 0.8, 0.2, 0, 0, 1), 34: (0.2, 0.9, 0.3, -0.6, 0, 0.7), 46: (0.8, 0.7, 0.1, 0, 0, 1), 72: (1, 0.5, 0.1, 0, 0, 1), 88: (0.1, 0.9, 0.3, -1, 0, 0.3), 102: FREE},
        LH={36: FREE, 48: (0.8, 0.7, 0.1, 0, 0, 1), 72: (1, 0.5, 0.1, 0, 0, 1), 90: FREE},
        RF={12: 0.25, 24: 0.1, 72: 0.1, 88: 0.35},
        LF={48: 0.12, 72: 0.12},
        shoulder={54: 0.0, 62: 0.24, 72: 0.22, 82: 0.0},
        spine={12: (0.03, 0, 0.05), 34: (0.06, 0.03, 0.08), 62: (-0.04, 0, 0.02), 90: (0.04, -0.03, 0.05)},
        hips={30: (0, 0.03, 0), 90: (0, -0.03, 0)},
        head={12: (0, 0.04, 0.1), 22: (0.08, 0.04, 0.12), 30: (-0.02, 0.02, 0.1), 46: (0.04, -0.04, 0.12), 62: (-0.05, 0.16, 0.08), 74: (-0.04, 0.14, 0.08), 86: (0.12, 0, 0.1), 93: (-0.02, 0, 0.1), 100: (0.1, 0, 0.08), 107: (0, 0, 0.05)},
        lift={30: -0.02, 90: -0.02},
    )


# Face down on the ground (model units): hips this low, the legs straight out behind.
PRONE = -0.8
FLAT = 1.5


def dragged():
    """Hauled off by one ankle, face down: the free leg kicks, the hands claw at the ground going by. A loop."""
    far, near = (0.1, 0.52, -0.02), (0.24, 0.22, -0.04)
    claw = (0, 1, -0.2, 0, -0.3, -1)
    turns = lambda one, other: {0: one, 12: other, 24: one, 36: other, 48: one}
    still = lambda value: {0: value, 48: value}
    return act(
        48,
        loop=True,
        R=turns(far, near),
        L=turns(near, far),
        RE=still((1, 0.2, 0.5)),
        LE=still((1, 0.2, 0.5)),
        RH=still(claw),
        LH=still(claw),
        RF=turns(0.15, 1.0),
        LF=turns(1.0, 0.15),
        lift=still(PRONE),
        hips=turns((FLAT, 0.1, 0.07), (FLAT, -0.1, -0.07)),
        spine=turns((-0.2, 0.06, 0.12), (-0.2, -0.06, -0.12)),
        head=turns((-0.75, 0, 0.2), (-0.6, 0, -0.25)),
        fR=still((-0.04, -0.84, 0.28)),
        fL={0: (0.1, -0.8, 0.1), 8: (0.16, -0.62, 0.3), 16: (0.1, -0.82, 0.06), 28: (0.18, -0.56, 0.34), 38: (0.1, -0.82, 0.08), 48: (0.1, -0.8, 0.1)},
        toes=still(1.3),
        extra=beat(0, 48, 8, head=(0.02, 0.03, 0), spine=(0.015, 0, 0.01)),
    )


def get_up():
    """Off the ground after the drag, and it costs them: the arms give way once, then up by way of hands and knees,
    a hand pushing on the good knee, bent over the bitten leg before they stand straight."""
    ahead, under = (0.1, 0.5, -0.02), (0.2, 0.06, -0.1)
    floor = (0, 1, -0.1, 0, 0, -1)
    knee, thigh = (0.02, 0.3, -0.34), (0.06, 0.16, -0.46)
    onto = (0, 0.7, -0.7, -0.3, -0.4, -0.5)
    return act(
        112,
        R={0: ahead, 12: under, 26: (0.18, 0.12, -0.34), 34: (0.24, 0.1, -0.14), 40: (0.24, 0.1, -0.14), 54: (0.12, 0.06, -0.5), 66: (0.14, 0.1, -0.5), 78: thigh, 94: thigh, 106: None},
        L={0: (0.24, 0.22, -0.04), 12: under, 26: (0.18, 0.12, -0.34), 34: (0.24, 0.1, -0.14), 40: (0.24, 0.1, -0.14), 54: (0.12, 0.06, -0.5), 64: knee, 80: knee, 94: None},
        **{side + "E": {0: (1, 0.2, 0.5), 26: (1, 0.9, 0.3), 54: (0.8, 1, 0), 70: (0.8, 0.7, 0), 100: None} for side in "RL"},
        RH={0: floor, 66: floor, 78: onto, 94: onto, 106: FREE},
        LH={0: floor, 54: floor, 64: onto, 80: onto, 92: FREE},
        RF={0: 0.6, 12: 0.1, 66: 0.1, 78: 0.5},
        LF={0: 0.6, 12: 0.1, 54: 0.1, 64: 0.5},
        lift={0: PRONE, 14: PRONE, 26: PRONE + 0.06, 34: PRONE, 42: PRONE, 54: -0.46, 64: -0.44, 72: -0.4, 84: -0.12, 94: -0.08, 112: 0.0},
        hips={0: (FLAT, 0, 0), 14: (FLAT, 0, 0), 26: (1.34, 0.05, 0), 34: (FLAT, 0.04, 0), 42: (FLAT, 0, 0), 54: (1.15, 0, 0), 64: (0.75, 0.06, 0), 72: (0.6, 0.06, 0), 84: (0.36, 0.08, 0), 96: (0.2, 0.05, 0), 112: None},
        spine={0: (-0.2, 0, 0), 14: (-0.1, 0, 0), 26: (-0.5, 0.05, 0.05), 34: (0, 0, 0.1), 42: (0, 0, 0), 54: (0.05, 0, 0), 66: (0.25, 0.05, 0), 84: (0.5, 0.06, -0.08), 96: (0.3, 0.05, -0.04), 112: None},
        head={0: (-0.6, 0, 0), 14: (-0.2, 0, 0), 26: (-0.6, 0, 0.1), 34: (0.1, 0.1, 0.3), 42: (0, 0.1, 0.25), 54: (-0.1, 0, 0), 66: (-0.3, 0, 0.1), 84: (0.15, 0, -0.1), 96: (0.1, 0, -0.1), 112: None},
        fR={0: (-0.02, -0.8, 0.1), 42: (-0.02, -0.8, 0.1), 54: (0, -0.4, 0.09), 72: (0, -0.4, 0.09), 84: (0, -0.14, 0.02), 92: None},
        fL={0: (0.08, -0.8, 0.1), 42: (0.08, -0.8, 0.1), 54: (0, -0.4, 0.09), 63: (0.02, 0.14, 0.06), 67: (0.02, 0.16, 0), 84: (0.02, 0.1, 0), 98: None},
        toes={0: 1.3, 42: 1.3, 54: 1.0, 72: 0.8, 84: 0.2, 92: 0.0},
        extra=lambda f, now: (beat(16, 30, 4, spine=(0.03, 0.02, 0), lift=0.006)(f, now), beat(44, 90, 8, spine=(0.02, 0.015, 0), head=(0.02, 0, 0))(f, now)),
    )


CLIPS = {
    "help": call_for_help,
    "leap": leap,
    "warm": warm_hands,
    "chat": chat,
    "dragged": dragged,
    "getUp": get_up,
}
bake(*CLIPS[clip]())
