# The gesture each character makes as they use their ability in the match (`cast`), on their own body; some are also
# their entrance on the menu (`intro`), where nobody made them a better one.
#   casts.py -- <idle.glb> <out.glb> cast|intro <character id>   (see gesture.py)
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from archery import shot
from gesture import act, bake, beat

who = sys.argv[-1]

# Wrists from the shoulder on Zarek's arms (gesture.py scales them): out to their side, ahead, up.
# Hands: where the fingers run, then where the palm faces, in the same terms.
PALM_UP, PALM_DOWN, STOP = (0, 1, 0.1, 0, 0, 1), (0, 1, 0, 0, 0, -1), (0, 0.1, 1, 0, 1, 0)
# Closed round an upright pole.
GRIP = (0, 1, 0, -1, 0, 0)
OUT, WIDE, DOWN = (0.7, 0.3, -1), (1, 0.2, -0.4), (0.3, 0.6, -1)


def morwen():
    """Lifts her staff, bangs it on the ground, and with the other hand draws a beast up out of nowhere."""
    held, raised, struck = (0.1, 0.34, -0.2), (0.16, 0.34, 0.26), (0.1, 0.36, -0.24)
    low, claw = (0.16, 0.3, -0.34), (0.32, 0.26, 0.38)
    return act(
        76,
        R={12: held, 26: raised, 31: struck, 34: (0.1, 0.36, -0.215), 38: struck, 62: struck},
        RE={12: OUT, 62: OUT},
        RH={8: GRIP, 64: GRIP},
        RF={8: 1.1, 64: 1.1},
        L={26: (0.3, 0.02, -0.36), 32: low, 38: low, 54: claw, 62: claw},
        LE={26: OUT, 62: OUT},
        LH={32: PALM_UP, 62: PALM_UP},
        LF={26: 0.2, 38: 0.35, 54: 0.75, 62: 0.75},
        spine={12: (0, 0, 0.05), 26: (-0.12, 0, 0.1), 31: (0.17, 0, -0.04), 38: (0.15, 0, -0.04), 54: (-0.08, 0, 0.1), 62: (-0.06, 0, 0.08)},
        head={26: (-0.14, 0, 0), 31: (0.12, 0, 0), 38: (0.08, 0, 0.1), 54: (-0.16, 0, 0.16), 62: (-0.12, 0, 0.12)},
        lift={26: 0, 31: -0.06, 38: -0.045, 54: 0},
        extra=beat(54, 62, 3, L=(0.004, 0, 0.007)),
    )


def both(**tracks):
    """The same for both arms: `arm`, `elbow`, `hand` and `fist` tracks."""
    names = {"arm": "{}", "elbow": "{}E", "hand": "{}H", "fist": "{}F"}
    return {names[track].format(side): keys for track, keys in tracks.items() for side in "RL"}


# Digging into the ground, and the palms turned back to him as what they hold comes up.
DIG, HAUL = (0, 0.7, -1, 0, -0.6, -1), (-0.1, 0.4, 1, 0, -1, 0.4)
SPREAD = (0.35, 0.1, 1, 0.2, 1, 0.1)


def necromancer():
    """Drives both claws into the ground, heaves, and rips the dead up out of it with his arms flung wide."""
    dug, stuck, chest, thrown = (0.2, 0.36, -0.42), (0.19, 0.33, -0.36), (0.36, 0.26, -0.02), (0.36, 0.14, 0.3)
    return act(
        74,
        **both(
            arm={6: (0.3, 0.16, -0.1), 14: dug, 20: stuck, 25: dug, 33: chest, 40: thrown, 56: thrown},
            elbow={6: WIDE, 14: (1, 0.1, 0.2), 25: (1, 0.1, 0.2), 33: (1, 0.2, 0.1), 40: (1, 0.2, -0.3), 56: (1, 0.2, -0.3)},
            hand={6: PALM_DOWN, 14: DIG, 25: DIG, 34: HAUL, 40: SPREAD, 56: SPREAD},
            fist={6: 0.15, 13: 0.3, 17: 1.0, 33: 1.0, 40: 0.35, 56: 0.4},
        ),
        spine={6: (-0.1, 0, 0), 14: (0.5, 0, 0), 25: (0.46, 0, 0), 40: (-0.3, 0, 0), 56: (-0.26, 0, 0)},
        hips={14: (0.14, 0, 0), 25: (0.14, 0, 0), 40: (0, 0, 0)},
        head={6: (-0.1, 0, 0), 14: (0.05, 0, 0), 25: (-0.1, 0, 0), 40: (-0.34, 0, 0), 56: (-0.3, 0, 0)},
        lift={6: 0.0, 14: -0.13, 25: -0.13, 40: 0.0},
        fR={14: (0.05, 0.08, 0), 56: (0.05, 0.08, 0)},
        fL={14: (0.05, -0.05, 0), 56: (0.05, -0.05, 0)},
        extra=beat(40, 56, 6, R=(0.006, 0, 0.012), L=(-0.006, 0, 0.012)),
    )


def raising():
    """His entrance: arms swept out low and wide, then drawn up and up, fingers clawed, until the bones stand round him."""
    low, side, high = (0.34, 0.24, -0.34), (0.44, 0.16, -0.04), (0.3, 0.16, 0.36)
    return act(
        100,
        **both(
            arm={12: low, 22: side, 35: high, 68: high, 80: (0.42, 0.18, -0.12)},
            elbow={12: (1, 0.4, 0.1), 35: (1, 0.35, -0.2), 68: (1, 0.35, -0.2), 80: WIDE},
            hand={12: (0.3, 0.7, -0.6, 0, 0, -1), 22: (0.6, 0.6, 0.2, 0, 0, 1), 35: SPREAD, 68: SPREAD, 80: PALM_DOWN},
            fist={12: 0.55, 22: 0.7, 35: 0.35, 68: 0.45, 80: 0.2},
        ),
        spine={12: (0.36, 0, 0), 35: (-0.24, 0, 0), 52: (-0.28, 0.03, 0.05), 68: (-0.24, 0, 0), 80: (0.06, 0, 0)},
        hips={12: (0.1, 0, 0), 35: (0, 0, 0)},
        head={12: (0.16, 0, 0), 35: (-0.3, 0, 0), 52: (-0.34, 0, 0.1), 68: (-0.3, 0, -0.06), 80: (0.1, 0, 0)},
        lift={12: -0.09, 35: 0.0},
        fR={12: (0.06, 0.05, 0), 68: (0.06, 0.05, 0)},
        fL={12: (0.06, -0.04, 0), 68: (0.06, -0.04, 0)},
        extra=beat(35, 70, 9, R=(0.006, 0, 0.014), L=(-0.006, 0, 0.014)),
    )


def alva():
    """Folds in round her core as it winds up, then snaps open: the pulse goes off."""
    folded, burst = (-0.12, 0.28, -0.1), (0.44, 0.02, -0.12)
    return act(
        62,
        **both(
            arm={14: folded, 22: (-0.14, 0.25, -0.12), 26: burst, 42: burst},
            elbow={14: (1, 0.2, -0.5), 22: (1, 0.2, -0.5), 26: (0.6, 1, -0.2), 42: (0.6, 1, -0.2)},
            hand={26: (1, 0.2, 0.3, 0, 1, 0), 42: (1, 0.2, 0.3, 0, 1, 0)},
            fist={14: 1.1, 22: 1.2, 26: 0.0, 42: 0.05},
        ),
        spine={14: (0.3, 0, 0), 22: (0.36, 0, 0), 26: (-0.24, 0, 0), 42: (-0.18, 0, 0)},
        head={14: (0.3, 0, 0), 22: (0.34, 0, 0), 26: (-0.26, 0, 0), 42: (-0.16, 0, 0)},
        lift={14: -0.06, 22: -0.09, 26: 0.0},
        fR={26: (0.05, 0.05, 0), 42: (0.05, 0.05, 0)},
        extra=beat(12, 22, 6, R=(0.004, 0, 0.004), L=(0.004, 0, 0.004)),
    )


def jester():
    """Sweeps a hand across as if fanning a deck, picks one, and flicks it up over her shoulder with a tilt of the head."""
    left, right, pick, flick = (-0.2, 0.36, -0.12), (0.4, 0.3, -0.06), (0.16, 0.38, -0.1), (0.24, 0.16, 0.34)
    return act(
        64,
        R={9: left, 19: right, 25: pick, 28: (0.16, 0.36, -0.16), 33: flick, 48: flick},
        RE={9: OUT, 28: OUT, 33: WIDE, 48: WIDE},
        RH={9: PALM_DOWN, 19: PALM_DOWN, 25: PALM_UP, 33: (0.2, 0.2, 1, 0, 1, 0), 48: (0.2, 0.2, 1, 0, 1, 0)},
        RF={9: 0.05, 19: 0.1, 27: 0.9, 32: 0.9, 34: 0.05, 48: 0.2},
        L={9: (0.16, -0.02, -0.34), 33: (0.14, -0.04, -0.34), 48: (0.14, -0.04, -0.34)},
        LE={9: (1, 0.6, 0), 48: (1, 0.6, 0)},
        LF={9: 0.9, 48: 0.9},
        spine={9: (0.1, 0, 0.26), 19: (0.1, 0, -0.24), 28: (0.12, 0, 0), 34: (-0.12, -0.1, -0.1), 48: (-0.12, -0.1, -0.1)},
        head={9: (0.1, 0, 0.2), 19: (0.1, 0, -0.2), 28: (0.16, 0, 0), 34: (-0.1, 0.26, 0.1), 48: (-0.1, 0.26, 0.1)},
        lift={19: -0.02, 28: -0.045, 34: 0.0},
    )


def scribe():
    """Holds the contract out on one palm, signs it with a slash of the pen, and pushes it on whoever must pay."""
    palm, over, signed, pushed = (0.02, 0.4, -0.14), (0.2, 0.36, 0.1), (-0.12, 0.4, -0.06), (0.04, 0.6, -0.02)
    return act(
        66,
        L={10: palm, 28: palm, 36: pushed, 50: pushed},
        LE={10: OUT, 50: OUT},
        LH={10: PALM_UP, 28: PALM_UP, 36: STOP, 50: STOP},
        LF={10: 0.15, 28: 0.15, 36: 0.0, 50: 0.0},
        R={10: (0.16, 0.3, 0.0), 17: over, 24: signed, 28: signed, 36: (0.3, 0.02, -0.2), 50: (0.3, 0.02, -0.2)},
        RE={10: WIDE, 28: WIDE, 36: OUT, 50: OUT},
        RF={8: 1.0, 50: 1.0},
        spine={10: (0.12, 0, 0), 17: (0.06, 0, -0.14), 24: (0.16, 0, 0.1), 36: (0.2, 0, -0.2), 50: (0.18, 0, -0.18)},
        head={10: (0.24, 0, 0.1), 24: (0.26, 0, 0.08), 36: (0.02, -0.1, 0.16), 50: (0.02, -0.1, 0.16)},
        fL={36: (0, -0.12, 0), 50: (0, -0.12, 0)},
        lift={36: -0.03, 50: -0.03},
    )


def themis():
    """Brings her sword up before her, then points a whole arm at the one judged and holds it there."""
    raised, pointing = (0.02, 0.34, -0.06), (0.02, 0.62, 0.02)
    return act(
        68,
        R={14: raised, 22: raised, 52: (0.16, 0.24, -0.2)},
        RE={14: WIDE, 52: OUT},
        RF={6: 1.0, 60: 1.0},
        L={14: (0.12, 0.1, -0.4), 24: pointing, 50: pointing},
        LE={14: OUT, 50: OUT},
        LH={24: PALM_DOWN, 50: PALM_DOWN},
        LF={18: 0.9, 50: 0.9},
        LI={18: 0.6, 24: 0.0, 50: 0.0},
        spine={14: (-0.04, 0, 0), 24: (0.06, 0, -0.26), 50: (0.05, 0, -0.24)},
        head={14: (0.14, 0, 0), 24: (0.0, 0, 0.22), 50: (-0.04, 0, 0.2)},
        fL={24: (0, -0.1, 0), 50: (0, -0.1, 0)},
        lift={24: -0.02, 50: -0.02},
    )


def auric():
    """Gathers the sea in one low sweep from side to side, then lifts it with both arms."""
    return act(
        74,
        R={10: (-0.2, 0.36, -0.26), 22: (0.34, 0.32, -0.28), 28: (0.24, 0.34, -0.34), 40: (0.32, 0.26, 0.3), 56: (0.32, 0.26, 0.3)},
        L={10: (0.36, 0.28, -0.24), 22: (-0.16, 0.36, -0.26), 28: (0.24, 0.34, -0.34), 40: (0.32, 0.26, 0.3), 56: (0.32, 0.26, 0.3)},
        RE={10: OUT, 28: OUT, 40: WIDE, 56: WIDE},
        LE={10: OUT, 28: OUT, 40: WIDE, 56: WIDE},
        RH={10: PALM_DOWN, 22: PALM_DOWN, 28: PALM_UP, 40: (0.3, 0.6, 0.5, 0, -0.3, 1), 56: (0.3, 0.6, 0.5, 0, -0.3, 1)},
        LH={10: PALM_DOWN, 22: PALM_DOWN, 28: PALM_UP, 40: (0.3, 0.6, 0.5, 0, -0.3, 1), 56: (0.3, 0.6, 0.5, 0, -0.3, 1)},
        RF={10: 0.12, 40: 0.25, 56: 0.25},
        LF={10: 0.12, 40: 0.25, 56: 0.25},
        spine={10: (0.18, 0, 0.34), 22: (0.18, 0, -0.34), 28: (0.26, 0, 0), 40: (-0.2, 0, 0), 56: (-0.18, 0, 0)},
        head={10: (0.1, 0, 0.1), 22: (0.1, 0, -0.1), 28: (0.1, 0, 0), 40: (-0.26, 0, 0), 56: (-0.2, 0, 0)},
        lift={10: -0.05, 22: -0.05, 28: -0.1, 40: 0.0},
        fR={22: (0.08, 0, 0), 56: (0.08, 0, 0)},
        fL={10: (0.08, 0, 0), 56: (0.08, 0, 0)},
    )


def warden():
    """Reaches for a face, tears it off the air, and draws it down over his own."""
    far, torn, brow, chin = (0.04, 0.6, 0.06), (0.14, 0.3, 0.02), (-0.14, 0.22, 0.24), (-0.14, 0.24, 0.04)
    return act(
        72,
        R={12: far, 17: (0.03, 0.62, 0.05), 24: torn, 34: brow, 46: chin, 54: (0.1, 0.3, -0.24)},
        RE={12: OUT, 24: OUT, 34: WIDE, 46: WIDE, 54: OUT},
        RH={12: STOP, 17: STOP, 24: (0, 0.6, 0.6, -1, 0, 0), 34: (-0.7, 0.2, 0.7, 0, -1, 0), 46: (-0.8, 0.2, 0.4, 0, -1, 0)},
        RF={12: 0.25, 17: 1.0, 24: 1.1, 34: 0.35, 46: 0.3},
        L={12: (0.26, -0.1, -0.36), 46: (0.24, -0.06, -0.36)},
        LF={12: 0.7, 46: 0.7},
        spine={12: (0.2, 0, 0.24), 17: (0.22, 0, 0.26), 24: (-0.04, 0, -0.18), 34: (0.1, 0, 0), 46: (0.16, 0, 0), 54: (-0.06, 0, 0)},
        head={12: (-0.04, 0, -0.2), 24: (0, 0, 0.1), 34: (0.14, 0, 0), 46: (0.3, 0, 0), 54: (-0.12, 0, 0)},
        fR={12: (0, -0.12, 0), 24: (0, -0.12, 0), 34: (0, 0, 0)},
        lift={12: -0.035, 17: -0.04, 34: -0.01, 46: -0.03},
    )


def kage():
    """Covers her face with a spread hand, head low, and throws it aside: the eyes are open."""
    face, aside = (-0.13, 0.24, 0.16), (0.46, 0.2, 0.0)
    return act(
        62,
        R={12: face, 23: face, 28: aside, 46: aside},
        RE={12: WIDE, 23: WIDE, 28: (0.4, 0.8, -0.5), 46: (0.4, 0.8, -0.5)},
        RH={12: (-0.5, 0.2, 1, 0, -1, 0), 23: (-0.5, 0.2, 1, 0, -1, 0), 28: (1, 0.4, 0.1, 0, 0, -1), 46: (1, 0.4, 0.1, 0, 0, -1)},
        RF={12: 0.12, 23: 0.2, 28: 0.05, 46: 0.1},
        L={12: (0.2, 0.02, -0.4), 28: (0.24, -0.12, -0.36), 46: (0.24, -0.12, -0.36)},
        LF={12: 0.8, 46: 0.9},
        spine={12: (0.2, 0, 0.08), 23: (0.24, 0, 0.1), 28: (-0.1, 0, -0.14), 46: (-0.06, 0, -0.12)},
        head={12: (0.3, 0, 0.05), 23: (0.36, 0, 0.05), 28: (-0.1, 0, 0.12), 46: (-0.02, 0, 0.1)},
        lift={23: -0.03, 28: 0.0},
    )


def seraphiel():
    """Gathers a light between his palms at the chest and lifts it, opening his arms over the road ahead."""
    cupped, risen, open_ = (-0.12, 0.28, -0.12), (-0.06, 0.32, 0.16), (0.36, 0.3, 0.16)
    return act(
        72,
        **both(
            arm={14: cupped, 20: (-0.12, 0.27, -0.14), 30: risen, 40: open_, 56: open_},
            elbow={14: (1, 0.2, -0.6), 30: OUT, 40: OUT, 56: OUT},
            hand={14: (0, 0.7, 0.7, -1, 0, 0.3), 20: (0, 0.7, 0.7, -1, 0, 0.3), 30: (0, 0.5, 1, -0.6, -0.5, 0.4), 40: (0.5, 0.8, 0.2, 0, 0, 1), 56: (0.5, 0.8, 0.2, 0, 0, 1)},
            fist={14: 0.35, 30: 0.25, 40: 0.08, 56: 0.12},
        ),
        spine={14: (0.14, 0, 0), 20: (0.16, 0, 0), 30: (-0.06, 0, 0), 40: (-0.16, 0, 0), 56: (-0.14, 0, 0)},
        head={14: (0.28, 0, 0), 20: (0.3, 0, 0), 30: (-0.1, 0, 0), 40: (-0.2, 0, 0), 56: (-0.12, 0, 0)},
        lift={20: -0.03, 34: 0.012, 40: 0.0},
    )


def seraphielFallen():
    """Raises an open claw, closes it on someone far off, and wrenches them down into the ground."""
    high, shut, down = (0.14, 0.4, 0.3), (0.12, 0.36, 0.26), (0.18, 0.34, -0.42)
    return act(
        74,
        R={14: high, 24: shut, 28: (0.14, 0.34, 0.32), 34: down, 52: down},
        RE={14: WIDE, 28: WIDE, 34: WIDE, 52: WIDE},
        RH={14: SPREAD, 24: SPREAD, 34: (0, 1, -0.5, 0, 0, -1), 52: (0, 1, -0.5, 0, 0, -1)},
        RF={14: 0.3, 18: 0.35, 24: 1.2, 52: 1.2},
        L={14: (0.26, -0.06, -0.32), 34: (0.34, -0.14, -0.2), 52: (0.34, -0.14, -0.2)},
        LE={14: OUT, 34: WIDE, 52: WIDE},
        LF={14: 0.8, 52: 1.0},
        spine={14: (-0.14, 0, -0.1), 28: (-0.2, 0, -0.14), 34: (0.46, 0, 0.16), 52: (0.42, 0, 0.14)},
        head={14: (-0.12, 0, 0.1), 28: (-0.14, 0, 0.12), 34: (-0.16, 0, -0.05), 52: (-0.22, 0, -0.04)},
        lift={28: 0.0, 34: -0.13, 52: -0.12},
        fR={34: (0.04, 0.12, 0), 52: (0.04, 0.12, 0)},
        fL={34: (0.04, -0.1, 0), 52: (0.04, -0.1, 0)},
        extra=beat(34, 52, 5, R=(0.006, 0, 0.008)),
    )


def tideCaller():
    """Auric's entrance: a hand laid on the water, turned over, and the sea drawn up in it until his fist closes on it."""
    low, up, fist = (0.24, 0.32, -0.32), (0.22, 0.34, 0.12), (0.24, 0.24, 0.2)
    return act(
        96,
        R={14: (0.3, 0.3, -0.2), 26: low, 52: up, 62: fist, 78: fist},
        RE={14: OUT, 26: OUT, 52: OUT, 62: WIDE, 78: WIDE},
        RH={14: PALM_DOWN, 26: PALM_DOWN, 34: PALM_UP, 52: PALM_UP, 62: (0, 0.2, 1, 0, -1, 0), 78: (0, 0.2, 1, 0, -1, 0)},
        RF={14: 0.1, 34: 0.2, 52: 0.35, 60: 1.2, 78: 1.2},
        L={26: (0.22, -0.06, -0.36), 78: (0.22, -0.08, -0.36)},
        LF={26: 0.5, 62: 1.0, 78: 1.0},
        spine={26: (0.24, 0, 0.12), 52: (-0.06, 0, 0), 62: (-0.12, 0, -0.08), 78: (-0.12, 0, -0.08)},
        head={26: (0.16, 0, -0.12), 52: (-0.06, 0, -0.1), 62: (-0.1, 0, 0.06), 78: (-0.12, 0, 0.06)},
        lift={26: -0.07, 52: 0.0},
        extra=beat(34, 60, 8, R=(0.003, 0, 0.01)),
    )


def apparition():
    """The Warden's entrance: hunched as if hung from a hook, he uncoils, claws trailing up, and his head cocks at who's there."""
    hung, claw = (0.18, 0.26, -0.46), (0.36, 0.2, -0.06)
    return act(
        104,
        **both(
            arm={14: hung, 30: hung, 54: claw, 82: claw},
            elbow={14: OUT, 54: (1, 0.3, 0), 82: (1, 0.3, 0)},
            hand={14: (0, 0.2, -1, 0, -1, 0), 30: (0, 0.2, -1, 0, -1, 0), 54: SPREAD, 82: SPREAD},
            fist={14: 0.1, 30: 0.15, 54: 0.6, 82: 0.7},
        ),
        spine={14: (0.62, 0, 0.08), 30: (0.58, 0, -0.08), 54: (-0.1, 0, 0), 82: (-0.04, 0, 0)},
        head={14: (0.4, 0, 0), 30: (0.42, 0, 0), 54: (-0.06, 0, 0), 62: (0.06, 0.42, 0), 78: (0.06, 0.42, 0), 88: (0, 0, 0)},
        lift={14: -0.12, 30: -0.12, 54: 0.0},
        extra=beat(54, 84, 7, R=(0.004, 0, 0.006), L=(-0.004, 0, 0.006)),
    )


def ember():
    """Kage's entrance: a hand seal at the lips, eyes down; it breaks, a hand sweeps the hair aside, and she looks up."""
    seal, brow, back = (-0.15, 0.26, 0.0), (-0.1, 0.22, 0.2), (0.3, 0.06, 0.16)
    return act(
        96,
        R={16: seal, 40: seal, 52: brow, 62: back, 74: (0.26, 0.02, -0.2)},
        L={16: seal, 40: seal, 52: (0.16, 0.06, -0.38), 74: (0.2, -0.06, -0.38)},
        RE={16: OUT, 40: OUT, 52: WIDE, 62: WIDE, 74: OUT},
        LE={16: OUT, 40: OUT, 52: OUT},
        RH={16: (-0.2, 0.2, 1, -1, 0, 0), 40: (-0.2, 0.2, 1, -1, 0, 0), 52: (-0.6, 0.2, 0.8, 0, -1, 0), 62: (0.6, 0, 0.8, 0, -1, 0)},
        LH={16: (-0.2, 0.2, 1, -1, 0, 0), 40: (-0.2, 0.2, 1, -1, 0, 0)},
        RF={16: 0.9, 40: 0.9, 52: 0.15, 74: 0.7},
        LF={16: 0.9, 40: 0.9, 52: 0.6, 74: 0.8},
        RI={16: 0.0, 40: 0.0},
        LI={16: 0.0, 40: 0.0},
        spine={16: (0.12, 0, 0), 40: (0.14, 0, 0), 62: (-0.06, 0, -0.16), 80: (-0.02, 0, -0.1)},
        head={16: (0.3, 0, 0), 40: (0.34, 0, 0), 52: (0.24, 0, 0.1), 62: (-0.08, 0.08, 0.14), 80: (-0.04, 0, 0.08)},
        lift={40: -0.02, 62: 0.0},
    )


# When he touches down, in frames (DESCENT_SECONDS in HeavenDescent.tsx, 5.2 s).
TOUCHDOWN = 125


def descent(last, after):
    """Seraphiel comes down with his arms open and his feet trailing, and takes the ground on bent knees."""
    aloft, wide, braced = (0.34, 0.1, -0.24), (0.38, 0.14, -0.12), (0.3, 0.18, -0.36)
    down = TOUCHDOWN
    return dict(
        last=last,
        arm={0: aloft, 40: wide, 84: aloft, down - 6: wide, down + 5: braced, down + 14: braced, **after["arm"]},
        elbow={0: OUT, down + 14: OUT, **after["elbow"]},
        hand={0: PALM_DOWN, down + 14: PALM_DOWN, **after["hand"]},
        fist={0: 0.15, down: 0.2, **after["fist"]},
        spine={0: (0.06, 0, 0), 60: (0.1, 0, 0), down - 4: (0.0, 0, 0), down + 5: (0.36, 0, 0), down + 14: (0.32, 0, 0), **after["spine"]},
        head={0: (0.2, 0, 0), 60: (0.24, 0, 0), down - 4: (0.2, 0, 0), down + 5: (0.3, 0, 0), down + 14: (0.26, 0, 0), **after["head"]},
        lift={0: 0.0, down - 1: 0.0, down + 5: -0.17, down + 14: -0.15, **after["lift"]},
        fR={0: (0, -0.1, 0.05), down - 14: (0, -0.08, 0.04), down: (0, 0.02, 0), last - 12: (0, 0.02, 0)},
        fL={0: (0, -0.03, 0.02), down - 14: (0, -0.02, 0.02), down: (0, 0, 0)},
    )


def landing():
    """...then rises and opens his arms to whoever watches."""
    up, open_ = TOUCHDOWN + 32, (0.38, 0.28, 0.1)
    k = descent(
        TOUCHDOWN + 72,
        dict(
            arm={up: open_, up + 18: open_},
            elbow={up: OUT, up + 18: OUT},
            hand={up: (0.5, 0.8, 0.2, 0, 0, 1), up + 18: (0.5, 0.8, 0.2, 0, 0, 1)},
            fist={up: 0.08, up + 18: 0.12},
            spine={up: (-0.14, 0, 0), up + 18: (-0.12, 0, 0)},
            head={up: (-0.16, 0, 0), up + 18: (-0.1, 0, 0)},
            lift={up: 0.0},
        ),
    )
    arms = both(**{track: k.pop(track) for track in ("arm", "elbow", "hand", "fist")})
    return act(k.pop("last"), **arms, **k)


def unchained():
    """The fallen one's entrance: bent over his fists, he strains, and breaks loose with his chest thrown open."""
    curled, thrown = (0.1, 0.24, -0.3), (0.42, -0.02, -0.16)
    return act(
        90,
        **both(
            arm={14: curled, 34: (0.09, 0.22, -0.28), 41: thrown, 66: thrown},
            elbow={14: (1, 0, 0), 34: (1, 0, 0), 41: WIDE, 66: WIDE},
            hand={41: (0.4, 0.4, -0.4, 0, 1, 0.4), 66: (0.4, 0.4, -0.4, 0, 1, 0.4)},
            fist={14: 1.2, 34: 1.3, 41: 0.7, 66: 0.9},
        ),
        spine={14: (0.5, 0, 0), 34: (0.58, 0, 0), 41: (-0.3, 0, 0), 66: (-0.24, 0, 0)},
        head={14: (0.36, 0, 0), 34: (0.4, 0, 0), 41: (-0.32, 0, 0), 66: (-0.12, 0, 0)},
        lift={14: -0.09, 34: -0.12, 41: 0.0},
        fR={41: (0.07, 0.05, 0), 66: (0.07, 0.05, 0)},
        fL={41: (0.07, -0.05, 0), 66: (0.07, -0.05, 0)},
        extra=beat(16, 34, 4, R=(0.004, 0, 0.004), L=(-0.004, 0, 0.004)),
    )


def archer():
    """Leans back and looses high over the road: the volley comes down out of the sky."""
    return shot(nock=30, drawn=46, loosed=60, held=72, last=92, rise=0.88)


def firstArrow():
    """The archer's entrance: the same shot, slower and a little above whoever is watching."""
    return shot(nock=36, drawn=56, loosed=76, held=90, last=112, rise=0.3)


GESTURES = {f.__name__: f for f in (
    morwen, necromancer, alva, jester, scribe, themis, auric, warden, kage, seraphiel, seraphielFallen, archer,
)}
# An entrance of their own, where it isn't the same gesture.
ENTRANCES = {
    "archer": firstArrow,
    "necromancer": raising,
    "auric": tideCaller,
    "warden": apparition,
    "kage": ember,
    "seraphiel": landing,
    "seraphielFallen": unchained,
}
clip = sys.argv[sys.argv.index("--") + 3]
bake(*(ENTRANCES.get(who, GESTURES[who]) if clip == "intro" else GESTURES[who])())
