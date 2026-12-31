# Akane's clips that need his fingers: the snap that lights his fire, and the flame he plays with on a fingertip.
#   akane.py -- <idle.glb> <out.glb> <snap|signature>   (see gesture.py)
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, beat

OUT, WIDE, DOWN = (0.7, 0.4, -1), (1, 0.25, -0.35), (0.35, 0.2, -1)
FREE = (0,) * 6
POCKET, POCKET_ELBOW = (0.1, -0.02, -0.4), (0.8, 0.9, 0)

# The snap, in frames (introChair in his sheet).
SNAPPED = 24


def snap():
    """Raises a hand beside his face without hurry, snaps his fingers and leaves the forefinger up."""
    raised = (0.14, 0.32, 0.08)
    return act(
        66,
        living=True,
        R={16: raised, 21: (0.14, 0.31, 0.06), SNAPPED: (0.13, 0.33, 0.1), 46: (0.13, 0.33, 0.09)},
        RE={16: DOWN, 46: DOWN},
        RH={16: (-0.2, 0.15, 1, -0.7, 0.4, 0.1), 21: (-0.25, 0.1, 1, -0.7, 0.4, 0.1), SNAPPED: (-0.1, 0.35, 1, -0.6, 0.6, 0.1), 46: (-0.1, 0.3, 1, -0.6, 0.6, 0.1), 58: FREE},
        RF={14: 1.2, 46: 1.2},
        RI={14: 0.35, 21: 0.4, SNAPPED: 0.12, 46: 0.15},
        RM={14: 0.75, 21: 0.7, SNAPPED: 1.35, 46: 1.3},
        L={14: POCKET, 50: POCKET},
        LE={14: POCKET_ELBOW, 50: POCKET_ELBOW},
        LF={14: 0.9, 50: 0.9},
        spine={16: (-0.02, 0, -0.08), SNAPPED: (-0.05, 0, -0.12), 46: (-0.05, 0, -0.1)},
        head={16: (0.1, 0.06, 0.06), 21: (0.12, 0.06, 0.06), SNAPPED: (-0.08, 0.1, 0.05), 46: (-0.08, 0.1, 0.05)},
        hips={16: (0, 0.05, 0), 46: (0, 0.05, 0)},
        fR={12: (0.05, -0.05, 0), 54: (0.05, -0.05, 0)},
    )


# The flame's life on his fingertip, in frames: lit, blown at (fingerFlame in his sheet).
LIT, BLOWN = 16, 70


def signature():
    """A flame lit on one fingertip: he draws a ring with it, brings it to his lips and blows it at whoever watches."""
    up = (0.06, 0.38, 0.06)
    pointing, by_lips = (-0.1, 0.2, 1, -0.6, 0.8, 0), (-0.75, 0.35, 0.45, 0.1, -0.7, 0.6)
    return act(
        118,
        living=True,
        R={LIT - 2: up, 24: up, 31: (0.14, 0.4, 0.14), 38: (0.06, 0.4, 0.22), 45: (-0.02, 0.4, 0.14), 52: up, 64: (-0.08, 0.3, 0.07), BLOWN: (-0.08, 0.3, 0.07), 78: (0.24, 0.42, -0.02), 94: (0.24, 0.42, -0.02)},
        RE={LIT - 2: DOWN, 52: DOWN, 64: OUT, 78: DOWN, 94: DOWN},
        RH={LIT - 2: pointing, 52: pointing, 64: by_lips, BLOWN: by_lips, 78: (0.3, 1, 0.2, 0, 0, 1), 94: (0.3, 1, 0.2, 0, 0, 1), 108: FREE},
        RF={12: 1.35, BLOWN: 1.35, 78: 0.15, 94: 0.2},
        RI={12: 0.02, BLOWN: 0.05, 78: 0.1, 94: 0.15},
        L={14: POCKET, 100: POCKET},
        LE={14: POCKET_ELBOW, 100: POCKET_ELBOW},
        LF={14: 0.9, 100: 0.9},
        hips={14: (0, 0.05, 0), 100: (0, 0.05, 0)},
        spine={LIT: (0, 0, 0.04), 38: (-0.04, 0, 0), 64: (-0.08, 0, 0.06), BLOWN - 2: (-0.1, 0, 0.06), BLOWN + 3: (0.12, 0, 0), 80: (0, 0, -0.08), 94: (0, 0, -0.08)},
        head={LIT: (0.08, 0, -0.1), 31: (0.0, 0, -0.14), 45: (0.0, 0, 0), 52: (0.06, 0, -0.06), 64: (0.02, 0, 0), BLOWN - 2: (-0.06, 0, 0), BLOWN + 3: (0.16, 0, 0), 82: (-0.06, 0.12, 0), 94: (-0.06, 0.12, 0)},
        fR={12: (0.05, -0.06, 0), 102: (0.05, -0.06, 0)},
        extra=beat(84, 94, 1, head=(0.05, 0, 0)),
    )


bake(*{f.__name__: f for f in (snap, signature)}[sys.argv[-1]]())
