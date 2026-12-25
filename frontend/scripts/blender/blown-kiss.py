# The Enchantress's blown kiss (docs/assets.md).
#   PYTHONPATH=~/.local/share/blender-py blender -b --python blown-kiss.py -- <intro-kiss.glb> <out.glb>
import math
import os
import sys

from mathutils import Quaternion, Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from enchantress_arm import animate, between, reach  # noqa: E402

LAST = 84
# Fingertips on her lips, then the open hand out in front: the fingers' line and the palm's facing.
LIPS = {"fingers": Vector((0.34, 0.3, 0.89)), "palm": Vector((0.25, 0.95, -0.25))}
SENT = {"fingers": Vector((0.1, -0.97, 0.2)), "palm": Vector((0.62, 0.2, 0.76))}
SENT_WRIST = Vector((-0.08, -0.27, -0.15))
ELBOW_AT_LIPS = Vector((-0.5, -0.12, -1.0))
ELBOW_SENT = Vector((-0.45, 0.1, -1.0))
UP_AT, AWAY_AT, SENT_AT, DOWN_AT = 17, 27, 38, 58


def body(frame):
    # A nod into her fingers, then the chin follows the kiss out.
    nod = between(frame, 6, UP_AT) * (1 - between(frame, AWAY_AT, SENT_AT))
    blow = between(frame, AWAY_AT, SENT_AT) * (1 - between(frame, DOWN_AT, LAST - 4))
    return (
        ("Spine2", 0.03 * nod + 0.05 * blow, 0.0, 0.0),
        ("Neck", 0.05 * nod + 0.05 * blow, 0.05 * nod, 0.0),
        ("Head", 0.09 * nod - 0.07 * blow, 0.06 * nod + 0.05 * blow, 0.0),
    )


def gesture(frame, mouth):
    sent = between(frame, AWAY_AT, SENT_AT)
    # Round the outside of the turn, not through a zero-length average.
    over = LIPS["fingers"].rotation_difference(SENT["fingers"])
    fingers = Quaternion().slerp(over, sent) @ LIPS["fingers"]
    at_lips = mouth + Vector((-0.012, -0.022, 0.004)) - LIPS["fingers"].normalized() * reach
    # Out and under, so the open hand never crosses her face.
    wrist = at_lips.lerp(mouth + SENT_WRIST, sent) + Vector((-0.03, -0.05, -0.1)) * math.sin(math.pi * sent)
    # Fingers together and barely bent at the lips, opening out as the kiss leaves them.
    curl = {"Index": 0.16, "Middle": 0.2, "Ring": 0.28, "Pinky": 0.34}
    return {
        "raised": between(frame, 2, UP_AT) * (1 - between(frame, DOWN_AT, LAST - 4)),
        "wrist": wrist,
        "fingers": fingers,
        "palm": LIPS["palm"].lerp(SENT["palm"], sent),
        "elbow": ELBOW_AT_LIPS.lerp(ELBOW_SENT, sent),
        "curl": {finger: amount * (1 - 0.75 * sent) for finger, amount in curl.items()},
    }


animate("kiss", LAST, gesture, body)
