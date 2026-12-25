# Clips of the match made on the character's own body, in place of the exports they came with (kept in parts/). The clip
# is named after its file, which is how build-characters.mjs finds it.
#   match_clips.py -- <idle.glb> <out.glb> <clip>   (see gesture.py)
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, beat, clip

# As in signature.py: wrists from the shoulder (out, ahead, up), hands as fingers then palm.
OUT, WIDE, DOWN = (0.7, 0.3, -1), (1, 0.2, -0.4), (0.3, 0.6, -1)
PALM_UP, PALM_DOWN, STOP = (0, 1, 0.1, 0, 0, 1), (0, 1, 0, 0, 0, -1), (0, 0.1, 1, 0, 1, 0)
FREE = (0,) * 6


def stance(back, ahead, start, end):
    """The right foot goes `back`, the left one `ahead`, between two frames."""
    return {
        "fR": {start - 9: None, start: (0.08, back, 0), end: (0.08, back, 0)},
        "fL": {start - 9: None, start: (0.08, ahead, 0), end: (0.08, ahead, 0)},
    }


def water_push():
    """Tenzai's water: the arms drawn back like a swell, over the top, and the wave let go with both palms."""
    back, over, push, ebb = (0.3, -0.2, -0.2), (0.12, 0.12, 0.28), (0.0, 0.56, 0.04), (0.04, 0.5, -0.12)
    ebbing = (0, 0.7, 0.6, 0, 1, -0.4)
    return act(
        60,
        R={9: (0.12, 0.36, -0.24), 19: back, 27: over, 35: push, 44: ebb},
        L={9: (0.06, 0.4, -0.2), 20: (-0.12, 0.12, -0.16), 28: (0.06, 0.18, 0.26), 35: push, 44: ebb},
        RE={9: OUT, 19: (1, 0.6, -0.2), 44: OUT},
        LE={9: OUT, 44: OUT},
        RH={9: PALM_UP, 19: (0.3, -0.4, -0.6, 0, 0.3, -1), 27: (0, 0.5, 1, 0, 1, 0), 35: STOP, 44: ebbing},
        LH={9: PALM_UP, 20: (-0.4, 0.6, 0, 0, 0, -1), 28: (0, 0.5, 1, 0, 1, 0), 35: STOP, 44: ebbing},
        RF={9: 0.15, 44: 0.12},
        LF={9: 0.15, 44: 0.12},
        spine={9: (0.06, 0, 0.1), 19: (-0.02, -0.06, -0.55), 27: (-0.16, 0, -0.1), 35: (0.24, 0, 0.12), 44: (0.18, 0, 0.08)},
        hips={19: (-0.03, 0, -0.18), 35: (0.08, 0, 0.05), 44: (0.05, 0, 0.03)},
        head={19: (0, 0, 0.4), 27: (-0.05, 0, 0.05), 35: (-0.12, 0, -0.08)},
        lift={9: -0.07, 19: -0.13, 27: -0.05, 35: -0.15, 46: -0.12},
        **stance(-0.24, 0.24, 10, 48),
    )


def fire_strikes():
    """Tenzai's fire: a jab, then the whole body behind a long thrust that lets the flame go."""
    chamber, jab, thrust = (0.14, 0.02, -0.3), (0.0, 0.56, 0.02), (-0.04, 0.6, 0.04)
    return act(
        52,
        R={8: chamber, 17: (0.16, -0.06, -0.26), 22: thrust, 34: thrust, 41: (0.12, 0.3, -0.3)},
        L={8: chamber, 12: jab, 15: jab, 21: chamber, 34: chamber},
        RE={8: (0.3, 1, -0.2), 17: (0.3, 1, 0), 22: OUT, 34: OUT},
        LE={8: (0.3, 1, -0.2), 12: OUT, 15: OUT, 21: (0.4, 1, 0), 34: (0.4, 1, 0)},
        RF={6: 1.5, 40: 1.5},
        LF={6: 1.5, 40: 1.5},
        spine={8: (0.05, 0, 0), 12: (0.1, 0, -0.35), 17: (0.04, 0, -0.45), 22: (0.26, 0, 0.42), 34: (0.24, 0, 0.4)},
        hips={12: (0, 0, -0.1), 17: (0, 0, -0.2), 22: (0.1, 0, 0.16), 34: (0.1, 0, 0.16)},
        head={12: (0, 0, 0.3), 17: (0, 0, 0.4), 22: (-0.14, 0, -0.36), 34: (-0.14, 0, -0.34)},
        lift={8: -0.09, 17: -0.12, 22: -0.2, 34: -0.19},
        fR={5: (0.06, 0, 0), 12: (0.1, -0.12, 0), 22: (0.1, -0.34, 0), 36: (0.1, -0.34, 0), 48: None},
        fL={12: (0.06, 0.1, 0), 17: (0.06, 0.2, 0.09), 22: (0.06, 0.36, 0), 36: (0.06, 0.36, 0), 43: (0.03, 0.16, 0.05), 50: None},
        extra=beat(23, 34, 4, R=(0.005, 0, 0.007)),
    )


def air_spiral():
    """Tenzai's wind: one long circle with both arms, up on his toes at the top, thrown wide open."""
    top, open_, ebbing = (0, 0.2, 1, 0, 1, 0), (1, 0.2, 0.5, 0, 1, 0), (1, 0.2, 0.1, 0, 0.4, -1)
    wide, settled = (0.52, 0.12, 0.1), (0.48, 0.1, -0.08)
    return act(
        54,
        R={9: (0.0, 0.34, -0.34), 18: (-0.28, 0.32, 0.0), 26: (0.04, 0.16, 0.44), 33: wide, 42: settled},
        L={9: (0.36, 0.1, -0.28), 18: (0.4, 0.02, 0.06), 26: (0.1, 0.16, 0.46), 33: wide, 42: settled},
        RE={9: OUT, 18: WIDE, 26: WIDE, 42: DOWN},
        LE={9: OUT, 18: (0.6, 0.8, -0.6), 26: WIDE, 42: DOWN},
        RH={9: PALM_UP, 18: (-0.6, 0.6, 0.4, 0, 0, 1), 26: top, 33: open_, 42: ebbing},
        LH={9: PALM_DOWN, 26: top, 33: open_, 42: ebbing},
        RF={9: 0.1, 42: 0.06},
        LF={9: 0.1, 42: 0.06},
        spine={9: (0.16, 0.1, -0.35), 18: (0.05, 0.1, 0.4), 26: (-0.2, 0, 0.1), 33: (-0.1, 0, 0), 42: (0.02, 0, 0)},
        hips={9: (0.05, 0, -0.15), 18: (0, 0, 0.15), 26: (-0.03, 0, 0)},
        head={9: (0.05, 0, -0.1), 18: (0, 0, 0.1), 26: (-0.28, 0, 0), 33: (-0.08, 0, 0)},
        lift={9: -0.15, 18: -0.1, 26: 0.05, 33: -0.03, 40: -0.06},
        toes={18: 0.0, 26: 0.42, 32: 0.0},
        fR={9: (0.1, 0, 0), 20: (0.1, 0, 0), 26: (0.1, 0, 0.05), 32: (0.1, 0, 0), 44: (0.1, 0, 0)},
        fL={9: (0.1, 0.05, 0), 20: (0.1, 0.05, 0), 26: (0.1, 0.05, 0.05), 32: (0.1, 0.05, 0), 44: (0.1, 0.05, 0)},
    )


# Knuckles together before the belly, as he gathers the four elements.
JOINED, JOINED_ELBOW, JOINED_HAND = (-0.1, 0.24, -0.33), (1, 0.25, -0.5), (-1, 0.25, 0, 0, -0.4, -1)
SEATED = -0.82


def lotus_sit():
    """Crosses his ankles and folds down into the lotus, the fists coming together."""
    return act(
        52,
        loop=True,
        seat={0: 0.0, 8: 0.0, 40: 1.0, 52: 1.0},
        lift={0: 0.0, 6: -0.03, 40: SEATED - 0.02, 46: SEATED, 52: SEATED},
        spine={0: None, 20: (0.42, 0, 0), 38: (0.16, 0, 0), 46: (0.0, 0, 0), 52: (0.02, 0, 0)},
        head={0: None, 20: (-0.16, 0, 0), 46: (0.12, 0, 0), 52: (0.1, 0, 0)},
        **{side: {0: None, 18: (0.34, 0.26, -0.28), 34: (0.3, 0.3, -0.28), 48: JOINED, 52: JOINED} for side in "RL"},
        **{side + "E": {0: None, 18: WIDE, 48: JOINED_ELBOW, 52: JOINED_ELBOW} for side in "RL"},
        **{side + "H": {0: FREE, 34: FREE, 48: JOINED_HAND, 52: JOINED_HAND} for side in "RL"},
        **{side + "F": {0: 0.4, 34: 0.4, 48: 1.45, 52: 1.45} for side in "RL"},
    )


def lotus_breath():
    """Held there, breathing: a loop."""
    high = (-0.1, 0.25, -0.31)
    return act(
        96,
        loop=True,
        seat={0: 1.0, 96: 1.0},
        lift={0: SEATED, 48: SEATED + 0.006, 96: SEATED},
        spine={0: (0.02, 0, 0), 48: (-0.05, 0, 0), 96: (0.02, 0, 0)},
        head={0: (0.1, 0, 0), 48: (0.03, 0, 0), 96: (0.1, 0, 0)},
        shoulder={0: 0.0, 48: 0.06, 96: 0.0},
        **{side: {0: JOINED, 48: high, 96: JOINED} for side in "RL"},
        **{side + "E": {0: JOINED_ELBOW, 96: JOINED_ELBOW} for side in "RL"},
        **{side + "H": {0: JOINED_HAND, 96: JOINED_HAND} for side in "RL"},
        **{side + "F": {0: 1.45, 96: 1.45} for side in "RL"},
    )


# The Fairy's wand leaves her fist halfway between her fingers and her thumb (see FrostWand): these aim it.
AHEAD, UPRIGHT, UP_AHEAD = (0, 0.72, -0.69, -1, 0, 0), (0, 0.72, 0.69, -1, 0, 0), (0, 1, 0, -1, 0, 0)


def wand_point():
    """The Fairy's cast: the wand up by her ear, then down at what she's enchanting."""
    cocked, aimed = (0.2, 0.06, 0.24), (0.02, 0.56, 0.02)
    return act(
        64,
        R={10: cocked, 15: (0.2, 0.0, 0.26), 21: aimed, 42: aimed, 50: (0.12, 0.34, -0.24)},
        RE={10: WIDE, 21: OUT, 42: OUT},
        RH={10: (0, -0.2, 1, -1, 0, 0), 15: (0, -0.35, 1, -1, 0, 0), 21: AHEAD, 42: AHEAD, 50: UP_AHEAD},
        RF={6: 1.15, 52: 1.15},
        L={10: (0.2, 0.34, -0.1), 21: (0.36, -0.16, -0.22), 42: (0.36, -0.14, -0.24)},
        LE={10: OUT, 21: (0.5, 0.8, -0.4), 42: (0.5, 0.8, -0.4)},
        LF={10: 0.1, 42: 0.15},
        spine={10: (-0.1, 0, -0.25), 15: (-0.14, 0, -0.32), 21: (0.14, 0, 0.3), 42: (0.1, 0, 0.26)},
        hips={15: (0, 0, -0.08), 21: (0.05, 0, 0.1), 42: (0.03, 0, 0.08)},
        head={10: (0, 0, 0.18), 21: (0.02, 0, -0.28), 42: (0.02, 0.05, -0.24)},
        lift={15: -0.02, 21: -0.07, 42: -0.05},
        fL={13: None, 21: (0.02, 0.2, 0), 46: (0.02, 0.2, 0), 56: None},
        extra=beat(22, 42, 3, R=(0.008, 0, 0.008)),
    )


def wand_intro():
    """The Fairy's intro: draws a wide ring of snow over her head, then brings the wand before her face, upright."""
    face, offered = (0.0, 0.34, -0.04), (0.42, 0.12, -0.16)
    return act(
        100,
        R={12: (0.24, 0.3, -0.16), 24: (0.46, 0.14, 0.12), 34: (0.14, 0.1, 0.5), 44: (-0.16, 0.24, 0.36), 56: (0.02, 0.5, 0.04), 68: face, 86: face},
        RE={12: OUT, 24: WIDE, 44: WIDE, 56: OUT, 86: OUT},
        RH={12: UP_AHEAD, 24: (0.6, 0.3, 0.6, 0, 0.6, -0.6), 34: (0, -0.3, 1, -0.4, 1, 0), 44: (-0.6, 0.2, 0.7, 0, 1, 0), 56: AHEAD, 68: UPRIGHT, 86: UPRIGHT},
        RF={8: 1.15, 90: 1.15},
        L={12: (0.2, 0.1, -0.4), 34: (0.44, 0.06, -0.06), 56: (0.4, -0.08, -0.2), 68: offered, 86: offered},
        LE={34: DOWN, 56: (0.5, 0.8, -0.4), 68: DOWN, 86: DOWN},
        LH={34: (1, 0.3, 0.2, 0, 0.3, -1), 56: FREE, 68: (1, 0.4, 0.1, 0, 0, 1), 86: (1, 0.4, 0.1, 0, 0, 1)},
        LF={20: 0.1, 86: 0.1},
        spine={12: (0.05, 0, -0.15), 24: (-0.05, -0.1, -0.35), 34: (-0.2, 0, 0), 44: (-0.1, 0.1, 0.35), 56: (0.12, 0, 0.2), 68: (0, 0.04, 0), 86: (0, 0.04, 0)},
        hips={24: (0, 0, -0.1), 44: (0, 0, 0.1), 56: (0.04, 0, 0.05)},
        head={12: (0.05, 0, -0.2), 24: (-0.1, 0, -0.1), 34: (-0.34, 0, 0), 44: (-0.25, 0, -0.1), 56: (0.05, 0, -0.18), 68: (0.05, 0.1, 0), 86: (0.02, 0.1, 0)},
        lift={12: -0.02, 34: 0.02, 56: -0.08, 68: 0.0},
        toes={24: 0.0, 34: 0.3, 44: 0.1, 54: 0.0},
        fL={48: None, 56: (0.02, 0.18, 0), 64: (0.02, 0.18, 0), 74: None},
    )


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


CLIPS = {
    "water-push": water_push,
    "fire-strikes": fire_strikes,
    "air-spiral": air_spiral,
    "lotus-sit": lotus_sit,
    "lotus-breath": lotus_breath,
    "wand-point": wand_point,
    "wand-intro": wand_intro,
    "help": call_for_help,
    "leap": leap,
    "warm": warm_hands,
    "chat": chat,
}
bake(*CLIPS[clip]())
