# The Ancient Monk's own cast: he gathers the storm slowly, settles it, and lets it go through one open palm.
#   monk.py -- <idle.glb> <out.glb> cast   (see gesture.py)
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, beat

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


bake(*cast())
