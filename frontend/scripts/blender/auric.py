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
        living=True,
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


# When the sea begins to give, in frames (PART_AT in his menu scenery).
PARTED = 46


def intro():
    """Drives both hands into the closed sea, strains against it, tears it open with his whole back and raises it."""
    joined, driven, strained = (-0.1, 0.24, -0.16), (-0.12, 0.5, -0.06), (-0.1, 0.51, -0.04)
    torn, wide, high = (0.3, 0.4, -0.02), (0.5, 0.06, -0.04), (0.36, 0.14, 0.4)
    # Palms together, then back to back with the thumbs down as he digs in, turning up once it gives.
    praying, digging, throwing = (-0.35, 0.6, 0.7, -1, 0.2, 0), (0.1, 1, 0.05, 1, 0.1, -0.35), (0.9, 0.45, 0.2, 0.5, 0.5, 0.35)
    offered, raised = (1, 0.2, 0.25, 0, 0.35, 1), (0.45, 0.15, 1, -0.3, 0.6, 0.5)
    return act(
        140,
        living=True,
        **both(
            at={15: joined, 20: joined, 31: driven, PARTED: strained, 55: torn, 66: wide, 74: wide, 92: high, 110: high, 126: (0.24, 0.12, -0.36)},
            elbow={15: (1, 0.1, -0.5), 31: (1, 0.1, -0.35), PARTED: (1, 0.1, -0.2), 55: (1, 0.3, -0.5), 66: DOWN, 92: OUT, 110: OUT},
            hand={14: praying, 21: praying, 32: digging, PARTED: digging, 56: throwing, 67: offered, 76: offered, 92: raised, 110: raised, 124: FREE},
            fist={14: 0.12, 31: 0.15, 38: 0.55, PARTED: 0.6, 58: 0.05, 76: 0.12, 92: 0.3, 110: 0.35},
        ),
        # The strain of it shaking down his arms.
        extra=beat(35, PARTED + 4, 5, R=(0.004, 0.003, 0.004), L=(-0.004, 0.003, -0.004), spine=(0.006, 0.006, 0)),
        hips={18: (0.05, 0, 0), 32: (0.12, 0, 0.1), PARTED: (0.14, 0, 0.1), 60: (-0.05, 0, 0), 74: (-0.03, 0, 0), 92: (-0.05, 0, 0), 110: (-0.05, 0, 0)},
        spine={16: (0.16, 0, 0), 32: (0.3, 0, 0.06), PARTED: (0.36, 0, 0.06), 60: (-0.2, 0, 0), 74: (-0.12, 0, 0), 92: (-0.24, 0, 0), 110: (-0.22, 0, 0)},
        head={15: (0.34, 0, 0), 22: (0.3, 0, 0), 32: (-0.14, 0, -0.06), PARTED: (-0.16, 0, -0.06), 60: (-0.02, 0, 0), 76: (0.02, 0, 0), 94: (-0.2, 0, 0), 112: (-0.16, 0, 0)},
        shoulder={16: 0.0, 34: 0.1, PARTED: 0.14, 62: -0.04, 76: 0, 92: 0.16, 110: 0.14},
        lift={16: -0.05, 32: -0.12, PARTED: -0.14, 60: -0.05, 74: -0.06, 92: -0.01, 110: -0.01},
        fR={20: None, 30: (0.04, -0.24, 0), 112: (0.04, -0.24, 0), 119: (0.02, -0.12, 0.04), 127: None},
        fL={18: (0.06, 0.1, 0), 118: (0.06, 0.1, 0), 128: None},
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
        living=True,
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
