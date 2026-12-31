# The Ancient Monk's own cast: he gathers the storm slowly, settles it, and lets it go through one open palm.
# And his entrance, the calm before the storm: an old man minding his beard, one stamp that brings the sky down, a bow.
#   monk.py -- <idle.glb> <out.glb> <cast|intro>   (see gesture.py)
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, beat, clip

FREE = (0,) * 6
OUT, WIDE = (0.7, 0.3, -1), (1, 0.2, -0.4)
PALM_UP, PALM_DOWN, STOP = (-0.5, 0.8, 0.1, 0, 0, 1), (-0.5, 0.8, 0, 0, 0, -1), (0, 0.15, 1, 0, 1, 0)
# His palm lands, in frames (castImpactSeconds in his sheet).
STRUCK = 62


def cast():
    """Sinks into a wide stance, draws the air up in a great circle, presses it down to his belly, and strikes."""
    low, side, crown = (0.12, 0.3, -0.38), (0.5, 0.12, 0.04), (0.06, 0.22, 0.4)
    belly, cocked, palm = (-0.08, 0.26, -0.26), (0.14, -0.02, -0.2), (-0.06, 0.6, 0.02)
    circle = {12: low, 24: side, 34: crown, 46: belly}
    turning = {12: PALM_UP, 24: (1, 0.2, 0.4, 0, 0, 1), 34: (-0.7, 0.3, 0.7, 0, 0, -1), 46: PALM_DOWN}
    return act(
        96,
        extra=beat(STRUCK + 1, STRUCK + 13, 4, R=(0.004, 0.006, 0.004)),
        living=True,
        R={**circle, 54: cocked, 57: cocked, STRUCK: palm, 78: palm},
        L={**circle, 56: (0.02, 0.36, -0.1), STRUCK: (0.12, 0.04, -0.24), 78: (0.12, 0.04, -0.24)},
        RE={12: WIDE, 46: WIDE, 56: (0.6, 1, -0.2), STRUCK: OUT, 78: OUT},
        LE={12: WIDE, 46: WIDE, STRUCK: (0.6, 1, -0.2), 78: (0.6, 1, -0.2)},
        RH={**turning, 55: PALM_UP, STRUCK: STOP, 78: STOP, 88: FREE},
        LH={**turning, STRUCK: PALM_UP, 78: PALM_UP, 88: FREE},
        RF={12: 0.12, 46: 0.12, 55: 0.6, STRUCK: 0.03, 78: 0.05},
        LF={12: 0.12, 46: 0.12, STRUCK: 1.1, 78: 1.1},
        hips={46: (0.04, 0, 0), 56: (0.04, 0, -0.3), STRUCK: (0.06, 0, 0.28), 78: (0.06, 0, 0.26)},
        spine={12: (0.2, 0, 0), 24: (0, 0, 0), 34: (-0.18, 0, 0), 46: (0.08, 0, 0), 56: (0.04, 0, -0.34), STRUCK: (0.16, 0, 0.36), 78: (0.14, 0, 0.34)},
        head={12: (0.12, 0, 0), 34: (-0.2, 0, 0), 46: (0.1, 0, 0), 56: (0, 0, 0.5), STRUCK: (-0.06, 0, -0.5), 78: (-0.06, 0, -0.48)},
        lift={12: -0.12, 34: -0.03, 46: -0.14, 56: -0.13, STRUCK: -0.17, 78: -0.16},
        fR={8: (0.12, 0, 0), 54: (0.12, 0, 0), 58: (0.1, -0.16, 0.06), STRUCK: (0.06, -0.3, 0), 80: (0.06, -0.3, 0), 90: None},
        fL={12: (0.12, 0, 0), 82: (0.12, 0.04, 0), 92: None},
    )


# His foot comes down and the bolts with it (introStrikeSeconds in his sheet).
STAMPED = 92


def intro():
    """Hands behind his back, he strokes his beard; then sinks, draws the storm in overhead, and stamps it down."""
    behind, chin, tip = (-0.1, -0.17, -0.34), (-0.17, 0.27, 0.02), (-0.16, 0.25, -0.16)
    low, side, crown, belly = (0.14, 0.3, -0.38), (0.52, 0.12, 0.04), (0.05, 0.2, 0.42), (0.12, 0.3, -0.3)
    clasped = (-0.17, 0.34, -0.12)
    storm = {62: low, 72: side, 82: crown, 86: crown, STAMPED: belly, 104: belly, 114: clasped, 126: clasped}
    turning = {62: PALM_UP, 72: (1, 0.2, 0.4, 0, 0, 1), 82: (-0.7, 0.3, 0.7, 0, 0, -1), STAMPED: PALM_DOWN, 104: PALM_DOWN}
    return act(
        138,
        extra=beat(STAMPED + 1, 104, 5, R=(0.005, 0.005, 0.008), L=(0.005, 0.005, 0.008)),
        living=True,
        R={12: behind, 19: behind, 27: chin, 34: tip, 40: chin, 48: tip, **storm},
        L={12: behind, 50: behind, **storm},
        RE={12: (0.9, 0.6, -0.4), 27: (0.8, 0.1, -0.8), 48: (0.8, 0.1, -0.8), 62: WIDE, 104: WIDE, 114: WIDE, 126: WIDE},
        LE={12: (0.9, 0.6, -0.4), 50: (0.9, 0.6, -0.4), 62: WIDE, 104: WIDE, 114: WIDE, 126: WIDE},
        RH={12: (-0.7, 0, -0.5, 0, -1, 0), 19: (-0.7, 0, -0.5, 0, -1, 0), 27: (-0.5, 0.1, 0.8, 0, -1, 0.1), 34: (-0.7, 0.2, 0.4, 0, -1, 0.2), 40: (-0.5, 0.1, 0.8, 0, -1, 0.1), 48: (-0.7, 0.2, 0.3, 0, -1, 0.2), **turning, 114: (-0.5, 0.2, 0.8, -1, 0, 0), 126: (-0.5, 0.2, 0.8, -1, 0, 0), 134: FREE},
        LH={12: (-0.7, 0, -0.5, 0, -1, 0), 50: (-0.7, 0, -0.5, 0, -1, 0), **turning, 114: (-0.3, 0.2, 0.9, -1, 0, 0), 126: (-0.3, 0.2, 0.9, -1, 0, 0), 134: FREE},
        RF={12: 0.5, 27: 0.7, 48: 0.8, 62: 0.12, 104: 0.1, 114: 1.4, 126: 1.4},
        LF={12: 0.7, 50: 0.7, 62: 0.12, 104: 0.1, 114: 0.05, 126: 0.05},
        hips={12: (-0.04, 0, 0), 48: (-0.04, 0, 0), 62: (0.04, 0, 0), 82: (-0.03, 0, 0), STAMPED: (0.08, 0, 0), 104: (0.06, 0, 0), 120: (0.12, 0, 0)},
        spine={12: (-0.03, 0, 0), 27: (0.05, 0, -0.08), 48: (0.05, 0, -0.06), 62: (0.2, 0, 0), 82: (-0.2, 0, 0), STAMPED: (0.26, 0, 0), 104: (0.2, 0, 0), 112: (0.0, 0, 0), 121: (0.34, 0, 0), 128: (0.2, 0, 0)},
        head={12: (-0.04, 0, 0), 24: (0.1, 0.06, 0.16), 34: (0.18, 0.08, 0.12), 42: (0.12, 0.08, 0.14), 50: (-0.06, 0, 0), 62: (0.1, 0, 0), 82: (-0.24, 0, 0), STAMPED: (-0.12, 0, 0), 104: (-0.12, 0, 0), 112: (-0.02, 0, 0), 121: (0.2, 0, 0)},
        lift={12: 0.0, 48: 0.0, 62: -0.15, 82: -0.04, STAMPED: -0.22, 104: -0.19, 114: -0.01},
        shoulder={82: 0.2, STAMPED: 0.0},
        fR={78: None, 86: (0.06, 0.12, 0.36), STAMPED - 1: (0.16, 0.06, 0.02), STAMPED: (0.16, 0.06, 0), 106: (0.16, 0.06, 0), 110: (0.08, 0.03, 0.05), 114: None},
        fL={54: None, 57: (0.06, 0, 0.05), 61: (0.14, 0, 0), 112: (0.14, 0, 0), 116: (0.06, 0, 0.05), 120: None},
    )


bake(*{"cast": cast, "intro": intro}[clip]())
