# Auric's own clips, on a rig with fingers: the tide called up out of the ground, his entrance and the coin he tosses.
#   auric.py -- <idle.glb> <out.glb> <cast|intro|signature>   (see gesture.py)
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, beat

OUT, WIDE, DOWN = (0.7, 0.4, -1), (1, 0.25, -0.35), (0.3, 0.3, -1)
FREE = (0,) * 6
OFFERED = (-0.1, 1, 0.05, -0.1, -0.05, 1)
PALM_DOWN, PALM_UP, PALM_OUT = (0.1, 1, -0.1, 0, 0, -1), (0.35, 0.9, 0.1, -0.1, 0, 1), (0.15, 0.3, 1, 0, 1, -0.1)


def both(**tracks):
    """The same for both arms: `at`, `elbow`, `hand`, `fist`."""
    names = {"at": "", "elbow": "E", "hand": "H", "fist": "F"}
    return {side + names[name]: track for name, track in tracks.items() for side in "RL"}


# When the wave stands at its highest, in frames (castBeatSeconds in his sheet).
RISEN = 36


def cast():
    """Both hands sink to the water, haul it up over his head with his whole back, and throw the wave forward."""
    over, under, high, broken = (0.12, 0.36, -0.36), (0.02, 0.4, -0.42), (0.26, 0.14, 0.46), (0.07, 0.52, 0.02)
    return act(
        88,
        **both(
            at={10: over, 20: under, RISEN: high, 47: high, 55: broken, 68: broken},
            elbow={10: WIDE, 20: WIDE, RISEN: WIDE, 47: WIDE, 55: OUT, 68: OUT},
            hand={10: PALM_DOWN, 17: PALM_DOWN, 23: PALM_UP, RISEN: (0.2, 0.2, 0.9, -0.3, 0.5, 0.9), 47: (0.2, 0.2, 0.9, -0.3, 0.5, 0.9), 55: PALM_OUT, 68: PALM_OUT, 80: FREE},
            fist={10: 0.12, 20: 0.35, RISEN: 0.45, 47: 0.5, 55: 0.05, 68: 0.12},
        ),
        extra=beat(RISEN, 48, 3, R=(0.006, 0, 0.006), L=(-0.006, 0, 0.006)),
        spine={10: (0.2, 0, 0.12), 20: (0.42, 0, -0.06), RISEN: (-0.24, 0, 0), 47: (-0.28, 0, 0), 55: (0.24, 0, 0), 68: (0.2, 0, 0)},
        head={10: (0.1, 0, 0), 20: (0.05, 0, 0), RISEN: (-0.24, 0, 0), 47: (-0.2, 0, 0), 55: (-0.16, 0, 0), 68: (-0.14, 0, 0)},
        shoulder={20: 0, RISEN: 0.18, 47: 0.18, 55: 0.04},
        lift={10: -0.06, 20: -0.17, RISEN: -0.02, 47: -0.03, 55: -0.12, 68: -0.1, 80: 0},
        fR={8: (0.1, 0.1, 0), 49: (0.1, 0.1, 0), 55: (0.1, 0.12, 0), 70: (0.1, 0.12, 0), 82: (0, 0, 0)},
        fL={12: (0.1, -0.1, 0), 47: (0.1, -0.1, 0), 51: (0.08, -0.22, 0.05), 55: (0.06, -0.32, 0), 70: (0.06, -0.32, 0), 80: (0, 0, 0)},
    )


def intro():
    """A fist over his heart, head bowed; then he opens the whole horizon with one arm, and the other."""
    heart, open_, lifted = (-0.16, 0.2, -0.1), (0.46, 0.2, 0.0), (0.36, 0.2, 0.14)
    pressed, offered = (-1, 0.15, 0.25, 0, -1, 0), (1, 0.5, 0.15, 0, 0.1, 1)
    return act(
        128,
        R={16: heart, 36: heart, 58: open_, 74: open_, 88: lifted, 104: lifted},
        RE={16: (1, -0.1, -0.5), 36: (1, -0.1, -0.5), 58: DOWN, 104: DOWN},
        RH={16: pressed, 36: pressed, 46: (0.2, 1, 0.1, 0, 0, 1), 58: offered, 104: offered, 118: FREE},
        RF={14: 1.4, 36: 1.4, 50: 0.1, 104: 0.15},
        L={16: (0.08, -0.12, -0.42), 46: (0.08, -0.12, -0.42), 70: open_, 88: lifted, 104: lifted},
        LE={16: (1, 0.7, 0), 46: (1, 0.7, 0), 70: DOWN, 104: DOWN},
        LH={48: FREE, 70: offered, 104: offered, 118: FREE},
        LF={16: 0.9, 46: 0.9, 66: 0.1, 104: 0.15},
        spine={16: (0.12, 0, 0.08), 36: (0.16, 0, 0.1), 58: (-0.06, 0, -0.3), 74: (-0.06, 0, 0.1), 88: (-0.18, 0, 0), 104: (-0.18, 0, 0)},
        head={16: (0.32, 0, 0), 36: (0.36, 0, 0), 58: (-0.04, 0, -0.34), 74: (-0.04, 0, 0.2), 88: (-0.12, 0, 0), 104: (-0.12, 0, 0)},
        shoulder={74: 0, 88: 0.08, 104: 0.08},
        lift={16: -0.02, 36: -0.03, 58: -0.02, 88: 0.01},
        fR={40: None, 54: (0.1, -0.06, 0), 106: (0.1, -0.06, 0), 120: None},
        fL={16: (0.04, 0.05, 0), 106: (0.04, 0.05, 0)},
    )


# The coin's beats, in frames: off his thumb, back in his hand, shown on his palm (coinToss in his sheet).
FLICKED, CAUGHT, SHOWN = 27, 50, 72


def signature():
    """Flips a gold coin off his thumb, watches it turn and snatches it out of the air; then shows whose it is now."""
    ready, dip, up, snatched = (-0.02, 0.36, -0.16), (-0.02, 0.36, -0.2), (-0.01, 0.37, -0.05), (0.02, 0.4, 0.02)
    chest, shown = (-0.1, 0.26, -0.12), (0.0, 0.42, -0.12)
    thumb_up = (-0.25, 1, 0.1, -1, 0, 0.15)
    return act(
        112,
        R={14: ready, 22: ready, 25: dip, FLICKED: up, 34: ready, 44: (0.0, 0.38, -0.1), CAUGHT: snatched, 54: (0.0, 0.36, -0.2), 62: chest, SHOWN: shown, 92: shown},
        RE={14: DOWN, 54: DOWN, 62: OUT, SHOWN: DOWN, 92: DOWN},
        RH={14: thumb_up, 34: thumb_up, 44: PALM_UP, CAUGHT: (0, 0.8, 0.5, -0.4, 0.4, 0.9), 54: (0, 1, 0, -0.3, 0, -1), 62: (-0.8, 0.5, 0.2, 0, -1, 0.1), 66: thumb_up, SHOWN: OFFERED, 92: OFFERED, 104: FREE},
        RF={12: 1.35, FLICKED: 1.35, 33: 0.3, 46: 0.2, CAUGHT: 1.35, 64: 1.35, SHOWN: 0.2, 88: 0.2, 95: 1.2},
        RI={12: 1.0, 25: 1.1, FLICKED: 0.7, 33: 0.2, 46: 0.15, CAUGHT: 1.35, 64: 1.35, SHOWN: 0.12, 88: 0.12, 95: 1.2},
        L={16: (0.1, -0.1, -0.38), 92: (0.1, -0.1, -0.38)},
        LE={16: (1, 0.7, 0), 92: (1, 0.7, 0)},
        LF={16: 1.0, 92: 1.0},
        spine={14: (0.04, 0, 0.06), FLICKED: (-0.04, 0, 0.02), 38: (-0.08, 0, 0), CAUGHT: (0.0, 0, 0.04), 54: (0.08, 0, 0.1), SHOWN: (0.02, 0, 0.14), 92: (0.02, 0, 0.14)},
        head={14: (0.2, 0, -0.1), 25: (0.2, 0, -0.1), 34: (-0.3, 0, -0.06), 42: (-0.26, 0, -0.06), CAUGHT: (0.06, 0, -0.08), 62: (0.12, 0, -0.06), SHOWN: (-0.04, 0.08, -0.1), 92: (-0.04, 0.08, -0.1)},
        lift={25: -0.02, FLICKED: 0.0, 54: -0.02, SHOWN: 0},
        fR={12: (0.05, -0.06, 0), 96: (0.05, -0.06, 0)},
        fL={12: (0.05, 0.05, 0), 96: (0.05, 0.05, 0)},
    )


bake(*{f.__name__: f for f in (cast, intro, signature)}[sys.argv[-1]]())
