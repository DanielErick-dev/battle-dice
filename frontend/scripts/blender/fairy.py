# The Fairy's clips, on a rig with fingers: the two with her wand, and the snow she blows off her hands.
#   fairy.py -- <idle.glb> <out.glb> <wand-intro|wand-point|signature>   (see gesture.py)
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, beat

OUT, WIDE, DOWN = (0.7, 0.3, -1), (1, 0.2, -0.4), (0.2, 0.3, -1)
FREE = (0,) * 6
GRIP = 1.25
# The wand leaves her fist halfway between her fingers and her thumb (see FrostWand): these aim it.
AHEAD, UPRIGHT, UP_AHEAD = (0, 0.72, -0.69, -1, 0, 0), (0, 0.72, 0.69, -1, 0, 0), (0, 1, 0, -1, 0, 0)


def wand_point():
    """Her cast: the wand up by her ear, then down at what she's enchanting."""
    cocked, aimed = (0.2, 0.06, 0.24), (0.02, 0.56, 0.02)
    return act(
        64,
        living=True,
        R={10: cocked, 15: (0.2, 0.0, 0.26), 21: aimed, 42: aimed, 50: (0.12, 0.34, -0.24)},
        RE={10: WIDE, 21: OUT, 42: OUT},
        RH={10: (0, -0.2, 1, -1, 0, 0), 15: (0, -0.35, 1, -1, 0, 0), 21: AHEAD, 42: AHEAD, 50: UP_AHEAD},
        RF={5: GRIP, 54: GRIP},
        L={10: (0.2, 0.34, -0.1), 21: (0.36, -0.16, -0.22), 42: (0.36, -0.14, -0.24)},
        LE={10: OUT, 21: (0.5, 0.8, -0.4), 42: (0.5, 0.8, -0.4)},
        LH={10: (0.3, 0.9, 0.3, 0, 0.3, -1), 21: (0.8, -0.2, 0.2, 0, 0, -1), 42: (0.8, -0.2, 0.2, 0, 0, -1), 54: FREE},
        LF={10: 0.25, 42: 0.3},
        LI={10: 0.05, 42: 0.08},
        spine={10: (-0.1, 0, -0.25), 15: (-0.14, 0, -0.32), 21: (0.14, 0, 0.3), 42: (0.1, 0, 0.26)},
        hips={15: (0, 0, -0.08), 21: (0.05, 0, 0.1), 42: (0.03, 0, 0.08)},
        head={10: (0, 0, 0.18), 21: (0.02, 0, -0.28), 42: (0.02, 0.05, -0.24)},
        lift={15: -0.02, 21: -0.07, 42: -0.05},
        fL={13: None, 21: (0.02, 0.2, 0), 46: (0.02, 0.2, 0), 56: None},
        extra=beat(22, 42, 3, R=(0.008, 0, 0.008)),
    )


def wand_intro():
    """Her entrance: draws a wide ring of snow over her head, then brings the wand before her face, upright."""
    face, offered = (0.0, 0.34, -0.04), (0.42, 0.12, -0.16)
    return act(
        100,
        living=True,
        R={12: (0.24, 0.3, -0.16), 24: (0.46, 0.14, 0.12), 34: (0.14, 0.1, 0.5), 44: (-0.16, 0.24, 0.36), 56: (0.02, 0.5, 0.04), 68: face, 86: face},
        RE={12: OUT, 24: WIDE, 44: WIDE, 56: OUT, 86: OUT},
        RH={12: UP_AHEAD, 24: (0.6, 0.3, 0.6, 0, 0.6, -0.6), 34: (0, -0.3, 1, -0.4, 1, 0), 44: (-0.6, 0.2, 0.7, 0, 1, 0), 56: AHEAD, 68: UPRIGHT, 86: UPRIGHT},
        RF={7: GRIP, 92: GRIP},
        L={12: (0.2, 0.1, -0.4), 34: (0.44, 0.06, -0.06), 56: (0.4, -0.08, -0.2), 68: offered, 86: offered},
        LE={34: DOWN, 56: (0.5, 0.8, -0.4), 68: DOWN, 86: DOWN},
        LH={34: (1, 0.3, 0.2, 0, 0.3, -1), 56: FREE, 68: (1, 0.4, 0.1, 0, 0, 1), 86: (1, 0.4, 0.1, 0, 0, 1)},
        LF={20: 0.3, 86: 0.3},
        LI={20: 0.08, 86: 0.08},
        spine={12: (0.05, 0, -0.15), 24: (-0.05, -0.1, -0.35), 34: (-0.2, 0, 0), 44: (-0.1, 0.1, 0.35), 56: (0.12, 0, 0.2), 68: (0, 0.04, 0), 86: (0, 0.04, 0)},
        hips={24: (0, 0, -0.1), 44: (0, 0, 0.1), 56: (0.04, 0, 0.05)},
        head={12: (0.05, 0, -0.2), 24: (-0.1, 0, -0.1), 34: (-0.34, 0, 0), 44: (-0.25, 0, -0.1), 56: (0.05, 0, -0.18), 68: (0.05, 0.1, 0), 86: (0.02, 0.1, 0)},
        lift={12: -0.02, 34: 0.02, 56: -0.08, 68: 0.0},
        toes={24: 0.0, 34: 0.3, 44: 0.1, 54: 0.0},
        fL={48: None, 56: (0.02, 0.18, 0), 64: (0.02, 0.18, 0), 74: None},
    )


# The snow gathers in her hands and leaves them, in frames (snowBreath in her sheet).
GATHERED, BLOWN = 18, 60


def signature():
    """Snow gathers in her cupped hands; she lifts it to her lips, blows it away and curtsies after it."""
    cupped, lips, sent, skirt = (-0.09, 0.33, -0.16), (-0.095, 0.27, 0.0), (0.06, 0.42, -0.04), (0.32, 0.1, -0.36)
    bowl, open_ = (-0.45, 0.9, 0.1, -0.35, 0, 1), (0.35, 0.9, 0.15, 0, 0, 1)
    pinched = (0.5, 0.2, -0.9, 0, -0.6, -0.2)
    arms = {}
    for side in "RL":
        arms[side] = {GATHERED: cupped, 34: cupped, 48: lips, BLOWN: lips, 68: sent, 76: sent, 90: skirt, 108: skirt}
        arms[side + "E"] = {GATHERED: OUT, 76: OUT, 90: (1, 0.4, -0.2), 108: (1, 0.4, -0.2)}
        arms[side + "H"] = {GATHERED: bowl, BLOWN: bowl, 68: open_, 76: open_, 90: pinched, 108: pinched, 120: FREE}
        arms[side + "F"] = {GATHERED: 0.5, BLOWN: 0.45, 68: 0.08, 76: 0.12, 90: 0.9, 108: 0.9}
        arms[side + "I"] = {GATHERED: 0.35, BLOWN: 0.3, 68: 0.02, 76: 0.05, 90: 0.6, 108: 0.6}
    return act(
        128,
        living=True,
        **arms,
        spine={GATHERED: (0.06, 0, 0), 34: (0.08, 0, 0), 54: (-0.08, 0, 0), BLOWN: (-0.08, 0, 0), 66: (0.12, 0, 0), 76: (0.06, 0, 0), 96: (0.24, 0, 0), 106: (0.24, 0, 0), 120: (0, 0, 0)},
        head={GATHERED: (0.3, 0, 0), 34: (0.3, 0.06, 0), 50: (0.08, 0, 0), BLOWN: (-0.02, 0, 0), 66: (0.1, 0, 0), 76: (-0.06, 0.08, 0), 96: (0.16, 0.05, 0), 106: (0.12, 0.05, 0), 118: (-0.04, 0.12, 0)},
        fR={78: (0.0, 0.0, 0.0), 90: (-0.16, 0.2, 0.03), 108: (-0.16, 0.2, 0.03), 120: (0, 0, 0)},
        lift={78: 0, 96: -0.13, 106: -0.13, 120: 0},
        toes={48: 0.0, 60: 0.18, 70: 0.0},
    )


CLIPS = {"wand-intro": wand_intro, "wand-point": wand_point, "signature": signature}
bake(*CLIPS[sys.argv[-1]]())
