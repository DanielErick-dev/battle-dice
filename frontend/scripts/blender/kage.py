# Kage Rubra's own clips, on a rig with fingers: her jutsu are hand signs, one after the other.
#   kage.py -- <idle.glb> <out.glb> <cast|ignite|summon|intro|signature>   (see gesture.py)
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, beat

OUT, WIDE = (0.7, 0.3, -1), (1, 0.2, -0.4)
FREE = (0,) * 6
STRAIGHT, FOLDED = 0.0, 1.25
UP = (-0.15, 0.15, 1, -1, 0, 0)

# The signs, both hands before her chest. Wrist, hand (see `point`), index and middle fingers, ring and little ones; the
# left hand's own where the two differ.
SNAKE = {"at": (-0.13, 0.3, -0.12), "hand": (-0.3, 0.5, 1, -1, 0, 0), "tips": 1.0, "rest": 1.0}
BOAR = {"at": (-0.115, 0.31, -0.02), "hand": (-0.35, 0.6, -0.8, -0.4, -0.8, -0.3), "tips": 0.35, "rest": 0.35}
RAM = {"at": (-0.14, 0.29, -0.02), "hand": UP, "tips": STRAIGHT, "rest": FOLDED, "left": {"at": (-0.13, 0.31, -0.1), "tips": 1.0}}
BIRD = {"at": (-0.12, 0.33, -0.08), "hand": (-0.45, 1, 0.25, -0.6, -0.3, -0.6), "tips": 0.1, "rest": 0.7}
TIGER = {"at": (-0.145, 0.25, 0.0), "hand": UP, "tips": STRAIGHT, "rest": FOLDED}
SIGN_TRACKS = ("R", "L", "RE", "LE", "RH", "LH", "RF", "LF", "RI", "LI", "RM", "LM")


def signs(timed):
    """Tracks through `timed` signs, (first frame, last frame, sign): each snaps into place and pushes out a little."""
    tracks = {name: {} for name in SIGN_TRACKS}
    for first, last, sign in timed:
        for side in "RL":
            made = {**sign, **(sign.get("left", {}) if side == "L" else {})}
            out, ahead, up = made["at"]
            for frame, push in ((first, 0.0), (min(first + 2, last), 0.025), (last, 0.0)):
                tracks[side][frame] = (out, ahead + push, up)
                tracks[side + "E"][frame] = OUT
                tracks[side + "H"][frame] = made["hand"]
                tracks[side + "F"][frame] = made["rest"]
                tracks[side + "I"][frame] = tracks[side + "M"][frame] = made["tips"]
    return tracks


def then(tracks, **more):
    """`tracks` with further keys on some of them."""
    return {name: {**tracks.get(name, {}), **more.get(name, {})} for name in {**tracks, **more}}


def cast():
    """Four signs, each quicker than the last, and on the tiger's she looks up: the eyes are open."""
    made = signs([(7, 12, SNAKE), (15, 19, BOAR), (22, 25, RAM), (29, 48, TIGER)])
    return act(
        48,
        living=True,
        **then(
            made,
            spine={7: (0.08, 0, 0), 25: (0.14, 0, 0), 32: (0.16, 0, 0), 40: (0.02, 0, 0), 48: (0.02, 0, 0)},
            head={7: (0.22, 0, 0), 25: (0.34, 0, 0), 33: (0.38, 0, 0), 39: (-0.04, 0, 0), 48: (-0.04, 0, 0)},
            lift={25: -0.03, 33: -0.05, 40: -0.02, 48: -0.02},
            fR={9: (0.03, -0.05, 0), 48: (0.03, -0.05, 0)},
            fL={9: (0.03, 0.06, 0), 48: (0.03, 0.06, 0)},
        ),
    )


# When the fire catches and when the Susanoo starts to rise, in frames (kindleMs and summonMs in features/shared/config.ts).
IGNITED, SUMMONED = 22, 18


def ignite():
    """Out of the tiger's sign a spread hand covers one eye, and thrown aside it sets fire to where she looks."""
    face, aside = (-0.13, 0.24, 0.16), (0.46, 0.24, 0.02)
    over, thrown = (-0.5, 0.2, 1, 0, -1, 0), (1, 0.5, 0.1, 0, 0.3, -1)
    return act(
        60,
        living=True,
        **then(
            signs([(0, 3, TIGER)]),
            R={9: face, 17: face, IGNITED: aside, 42: aside},
            RE={9: WIDE, 17: WIDE, IGNITED: (0.4, 0.8, -0.5), 42: (0.4, 0.8, -0.5)},
            RH={9: over, 17: over, IGNITED: thrown, 42: thrown, 54: FREE},
            RF={9: 0.12, 17: 0.22, IGNITED: 0.0, 42: 0.1},
            RI={9: 0.05, 17: 0.12, IGNITED: 0.0, 42: 0.05},
            RM={9: 0.1, 17: 0.18, IGNITED: 0.0, 42: 0.08},
            L={9: (0.02, 0.24, -0.16), 17: (0.02, 0.24, -0.16), IGNITED: (0.24, -0.14, -0.34), 42: (0.24, -0.14, -0.34)},
            LH={17: UP, IGNITED: FREE},
            LF={IGNITED: 0.9, 42: 0.9},
            LI={17: STRAIGHT, IGNITED: 0.9, 42: 0.9},
            LM={17: STRAIGHT, IGNITED: 0.9, 42: 0.9},
            spine={0: (0.02, 0, 0), 9: (0.2, 0, 0.1), 17: (0.28, 0, 0.16), IGNITED: (-0.08, 0, -0.22), 42: (-0.04, 0, -0.18)},
            head={0: (-0.04, 0, 0), 9: (0.3, 0, 0.05), 17: (0.36, 0, 0.05), IGNITED: (0.0, 0, 0.2), 42: (0.02, 0, 0.16)},
            fR={0: (0.03, -0.05, 0), 9: (0.03, -0.05, 0), IGNITED: (0.08, 0.14, 0), 42: (0.08, 0.14, 0), 54: (0, 0, 0)},
            fL={0: (0.03, 0.06, 0), 17: (0.03, 0.06, 0), 42: (0.05, -0.06, 0), 54: (0, 0, 0)},
            lift={0: -0.02, 17: -0.07, IGNITED: -0.06, 42: -0.05, 54: 0.0},
        ),
    )


def summon():
    """Out of the tiger's sign she sinks, dragging something heavy up with both fists, and throws her arms open to it."""
    low, wide = (0.1, 0.26, -0.44), (0.42, 0.14, 0.2)
    grip, open_ = (0, 0.7, -0.7, 0, 0.5, 0.7), (0.5, 0.3, 0.8, 0.1, 0.6, 0.7)
    arms = {}
    for side in "RL":
        arms[side] = {9: low, 16: low, 27: wide, 62: (0.4, 0.16, 0.14)}
        arms[side + "E"] = {9: OUT, 16: OUT, 27: (0.8, 0.5, -0.6), 62: (0.8, 0.5, -0.6)}
        arms[side + "H"] = {9: grip, 16: grip, 27: open_, 62: open_, 76: FREE}
        for finger, spread in (("F", 0.35), ("I", 0.15), ("M", 0.25)):
            arms[side + finger] = {9: 1.1, 16: 1.35, 27: spread, 62: spread + 0.1}
    return act(
        84,
        living=True,
        extra=beat(9, 19, 4, R=(0.006, 0, 0.006), L=(-0.006, 0, 0.006)),
        **then(
            signs([(0, 3, TIGER)]),
            **arms,
            spine={0: (0.02, 0, 0), 9: (0.5, 0, 0), 16: (0.56, 0, 0), 27: (-0.24, 0, 0), 46: (-0.16, 0, 0), 62: (-0.18, 0, 0)},
            head={0: (-0.04, 0, 0), 9: (0.3, 0, 0), 16: (0.34, 0, 0), 27: (-0.26, 0, 0), 46: (-0.06, 0, 0), 62: (-0.04, 0, 0)},
            fR={0: (0.03, -0.05, 0), 9: (0.09, -0.03, 0), 62: (0.09, -0.03, 0), 76: (0, 0, 0)},
            fL={0: (0.03, 0.06, 0), 9: (0.09, 0.05, 0), 62: (0.09, 0.05, 0), 76: (0, 0, 0)},
            lift={0: -0.02, 9: -0.12, 16: -0.16, 27: -0.01, 62: -0.02, 76: 0.0},
            shoulder={16: 0.0, 27: 0.12, 62: 0.08, 76: 0.0},
        ),
    )


def intro():
    """Her entrance: signs with her eyes down, a hand over her face and through her hair, and at last she looks up."""
    brow, back = (-0.1, 0.22, 0.2), (0.32, 0.08, 0.16)
    over = (-0.6, 0.2, 0.8, 0, -1, 0)
    made = signs([(12, 17, BIRD), (21, 26, SNAKE), (30, 34, RAM), (39, 62, TIGER)])
    return act(
        122,
        living=True,
        **then(
            made,
            R={74: brow, 86: back, 98: (0.26, 0.02, -0.2)},
            RE={74: WIDE, 86: WIDE, 98: OUT},
            RH={74: over, 86: (0.6, 0, 0.8, 0, -1, 0), 104: FREE},
            RF={74: 0.15, 86: 0.1, 98: 0.6},
            RI={74: 0.1, 86: 0.05, 98: 0.6},
            RM={74: 0.12, 86: 0.08, 98: 0.6},
            L={74: (0.16, 0.06, -0.38), 98: (0.2, -0.06, -0.38)},
            LE={74: OUT},
            LH={62: UP, 74: FREE},
            LF={74: 0.6, 98: 0.8},
            LI={74: 0.6, 98: 0.8},
            LM={74: 0.6, 98: 0.8},
            spine={12: (0.08, 0, 0), 39: (0.14, 0, 0), 62: (0.16, 0, 0), 86: (-0.06, 0, -0.16), 106: (-0.02, 0, -0.1)},
            head={12: (0.26, 0, 0), 39: (0.34, 0, 0), 62: (0.36, 0, 0), 74: (0.24, 0, 0.1), 86: (-0.08, 0.08, 0.14), 106: (-0.04, 0, 0.08)},
            lift={39: -0.03, 62: -0.03, 86: 0.0},
        ),
    )


def signature():
    """Draws a kunai off her sash, holds it across her eyes and cuts the air; then hangs it back (SashKunai.tsx)."""
    sash, guard, cut = (-0.13, 0.2, -0.42), (-0.16, 0.3, 0.1), (0.42, 0.26, -0.12)
    crossed, away, back = (-1, 0.1, 0.1, 0, -1, 0), (0.7, 0.7, 0, 0, 0, -1), (1, 0.2, -0.2)
    seal = (-0.05, 0.24, -0.06)
    return act(
        122,
        living=True,
        R={14: sash, 20: sash, 32: guard, 60: guard, 67: cut, 86: cut, 102: sash, 108: sash},
        RE={14: back, 20: back, 32: (1, -0.1, 0.1), 60: (1, -0.1, 0.1), 67: OUT, 86: OUT, 102: back, 108: back},
        RH={32: crossed, 60: crossed, 67: away, 86: away, 100: FREE},
        RF={12: 0.2, 19: FOLDED, 103: FOLDED, 109: 0.2},
        # The other hand makes half a tiger's sign under the blade.
        L={22: (0.18, 0, -0.42), 34: seal, 60: seal, 67: (0.22, -0.1, -0.34), 86: (0.22, -0.1, -0.34)},
        LE={34: OUT, 60: OUT, 67: (0.8, 0.9, 0), 86: (0.8, 0.9, 0)},
        LH={24: FREE, 34: UP, 60: UP, 67: FREE},
        LF={34: FOLDED, 60: FOLDED, 67: 1.0, 86: 1.0},
        LI={34: STRAIGHT, 60: STRAIGHT, 67: 1.0, 86: 1.0},
        LM={34: STRAIGHT, 60: STRAIGHT, 67: 1.0, 86: 1.0},
        spine={14: (0.1, 0, 0.12), 20: (0.1, 0, 0.12), 32: (0.12, 0, 0.26), 60: (0.16, 0, 0.32), 67: (0.12, 0, -0.42), 86: (0.08, 0, -0.34), 102: (0.08, 0, 0.12)},
        head={14: (0.3, 0, 0.1), 20: (0.3, 0, 0.1), 32: (0.1, 0, -0.24), 60: (0.1, 0, -0.3), 67: (0, 0, 0.36), 86: (0, 0, 0.3), 102: (0.26, 0, 0.05)},
        fR={32: (0.04, -0.12, 0), 60: (0.04, -0.12, 0), 67: (0.06, 0.1, 0), 86: (0.06, 0.1, 0), 100: (0, 0, 0)},
        fL={32: (0.04, 0.1, 0), 86: (0.04, 0.1, 0), 100: (0, 0, 0)},
        lift={20: 0, 32: -0.06, 60: -0.09, 67: -0.07, 86: -0.06, 102: 0},
    )


bake(*{f.__name__: f for f in (cast, ignite, summon, intro, signature)}[sys.argv[-1]]())
