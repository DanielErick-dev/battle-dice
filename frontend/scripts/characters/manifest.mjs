// Clips each character's GLB is built from. Folder layout and naming: docs/assets.md.
// Ids match CHARACTERS in src/features/characters/index.ts and name the source folders.

export const REQUIRED_CLIPS = ["idle", "run"];
export const OPTIONAL_CLIPS = [
  "intro",
  "showcase",
  "cast",
  "dash",
  "land",
  "shove",
  "knocked",
  "rest",
  "hop",
  "brake",
  "sit",
  "guard",
  "scoff",
  "strike",
  "fume",
  // Tenzai's four bendings, his Convergence and the reactions everyone borrows from him.
  "quake",
  "tide",
  "flare",
  "gust",
  "converge",
  "vault",
  "punch",
  "ouch",
  // The Enchantress's Grand Ball (her Crimson Ball is her cast).
  "dance",
  // Her blown kiss, made in Blender (scripts/blender/enchantress.py).
  "kiss",
  // Her finger wagged "no" at a charmed attacker, from the same script.
  "refuse",
  "signature",
  // On the podium: the champion's jump, their joy in a loop and the beaten's sorrow; then everyone's emotes. All Blender's
  // (scripts/blender/podium.py).
  "victory",
  "triumph",
  "defeat",
  "laugh",
  "wave",
  // Dragged into hell, arms up; and diving into a portal (match_clips.py, Tenzai's bendings are tenzai.py's).
  "help",
  "leap",
  // Kage Rubra after her signs: throwing the black fire, and calling up the Susanoo (kage.py).
  "ignite",
  "summon",
  // Waiting round the camp's fire: warming their hands, talking to whoever is beside them (match_clips.py).
  "warm",
  "chat",
  // Hauled off by the wolf, face down, and the hard way back to their feet (match_clips.py).
  "dragged",
  "getUp",
];

// Clips borrowed by everyone without their own (one fall and one way of sitting fit every body).
export const SHARED_CLIPS = {
  knocked: "zarek",
  rest: "auric",
  vault: "zephyr",
  punch: "zephyr",
  ouch: "zephyr",
  victory: "zarek",
  triumph: "zarek",
  defeat: "zarek",
  laugh: "zarek",
  wave: "zarek",
  help: "zarek",
  leap: "zarek",
  warm: "zarek",
  chat: "zarek",
  dragged: "zarek",
  getUp: "zarek",
};

/** Clips played on one spot (menu stage, ability), so the figure never wanders off it. A `dance` steps round and back. */
export const IN_PLACE_CLIPS = [
  "intro",
  "showcase",
  "cast",
  "land",
  "dash",
  "shove",
  "knocked",
  "rest",
  "hop",
  "brake",
  "sit",
  "guard",
  "scoff",
  "strike",
  "fume",
  // The token's own walk carries the figure over the wall: the export's run-up would fly it ahead, then snap back.
  "vault",
  "kiss",
  "refuse",
  "signature",
  "victory",
  "triumph",
  "defeat",
  "laugh",
  "wave",
  "help",
  "leap",
  "warm",
  "chat",
  "dragged",
  "getUp",
];
/** Share of travel an in-place clip keeps: a dash lunges forward a little yet stays on its tile. */
export const KEPT_TRAVEL = { dash: 0.4 };

/** The edge of Kage's right upper lid, from the pupil, as shares of her height. */
const LID = [
  [-0.0075, 0.0022],
  [-0.004, 0.0033],
  [0, 0.0031],
  [0.003, 0.0024],
  [0.006, 0.0006],
];

/** The same of the Enchantress's. */
const ROSE_LID = [
  [-0.0075, 0.0012],
  [-0.004, 0.0023],
  [0, 0.0024],
  [0.003, 0.0018],
  [0.0065, -0.0008],
];

const mirrored = (lid) => lid.map(([x, y]) => [-x, y]).reverse();

/** How far round from the front the edges of the Enchantress's open skirt run, at the hem and at the waist (1 is all the way). */
const SKIRT_EDGE = [0.222, 0.137];

// `sequences` build a clip from files in parts/, played back to back (syntax: docs/assets.md).
const MODELS = {
  zarek: {
    sequences: { knocked: ["fall@0-1.3:grounded", "stand-up@1.5-6.4*1.4:grounded"] },
  },
  // Every clip but Meshy's run is made in Blender (enchantress.py).
  enchantress: {
    // Chains, belt and curls: finer than the others.
    vertices: 36_000,
    sequences: {
      idle: ["idle"],
      // The walk ends with her fingers on her lips, where the kiss is 17 frames in.
      intro: ["handbag-walk", "kiss@0.708"],
      kiss: ["kiss"],
      cast: ["ball-cast"],
      dance: ["ball-dance"],
    },
    keepFace: true,
    stainedEdge: 0,
    hairStrands: {
      strands: 3,
      links: 6,
      wide: 0.13,
      top: 0.875,
      end: 0.615,
      loose: 0.775,
      free: 0.87,
      // The halter's straps, as red as the hair, run down beside the neck.
      bare: [
        { across: 0.125, ahead: -0.02, below: 0.85 },
        { across: 0.05, ahead: 0.04, below: 0.915 },
      ],
      looks: ({ hue, saturation, light }) => (hue < 14 || hue > 345) && saturation > 0.5 && light > 0.19,
    },
    // An open skirt, hollow up to half her height, that touches the legs here and there.
    coat: { cut: 0.45, top: 0.548, hem: 0.163, opening: 0, edge: SKIRT_EDGE, strips: 9 },
    velvet: {
      waist: { from: 0.54, edge: 0.125 },
      below: { velvet: 0.625, skin: 0.84 },
      shoulders: { from: 0.765, across: 0.125, skin: [205, 163, 152] },
      hair: [118, 10, 16],
      skirt: [122, 10, 26],
      legs: [62, 9, 24],
      hem: { from: 0.176, to: 0.216, runes: 36, gold: [236, 178, 84] },
    },
    // The art's rose-gold irises and vivid lips, which Meshy left grey and dark wine.
    closeUps: {
      iris: "rose",
      front: 0.09,
      eyes: [
        { x: -0.0181, y: 0.9211, r: 0.0039, lid: ROSE_LID },
        { x: 0.0179, y: 0.9212, r: 0.0039, lid: mirrored(ROSE_LID) },
      ],
      lips: { x: 0, y: 0.8835, half: 0.0165, colour: [206, 20, 40], line: [0.14, 0.08] },
    },
  },
  morwen: {
    vertices: 16_000,
    liftShadows: 1,
    // Fingers to close round her staff (see mittens.mjs).
    mittens: { knuckles: 0.092, middle: 0.13, thumb: { from: 0.05, beyond: 0.042 } },
  },
  alchemist: {},
  monk: {
    vertices: 30_000,
    keepFace: true,
    stainedEdge: 0,
    retargetParts: true,
    // His intro and his cast are made in Blender (monk.py).
    sequences: { dash: ["lunge@0.4"], land: ["landing@0.85"] },
  },
  archer: {
    // Long hair Meshy rigged to the arms, by its colour and how far from them it hangs (see hair.mjs).
    armHair: { looks: ({ saturation, light }) => light > 0.45 && saturation < 0.2, off: 0.03, above: "elbow" },
    // Long cloth hanging between the legs, by how far from their bones it starts (see skirt.mjs).
    legSkirt: { off: 0.04 },
    // Fingers to close round the bow: her rig has none (see mittens.mjs).
    mittens: { knuckles: 0.095, middle: 0.135, thumb: { from: 0.043, beyond: 0.034 } },
    vertices: 27_000,
    liftShadows: 1,
    keepFace: true,
    eyes: { good: -1, x: 0.0187, y: 0.9255, reach: 0.0175 },
  },
  jester: {},
  // His entrance is made in Blender (casts.py, "raising").
  necromancer: {
    vertices: 30_000,
    liftShadows: 1.6,
    keepFace: true,
    stainedEdge: 0,
    sequences: { intro: ["raising"] },
  },
  scribe: { sequences: { intro: ["write@0-3.85", "arms-up"] } },
  warden: {},
  // Her coat, hair and sleeves are all black: the paint tells the locks over her face by how thin they are.
  kage: {
    vertices: 27_000,
    // The art's washed black: its worn cloth shows in the game's night.
    liftShadows: 2.4,
    weave: 1.2,
    keepFace: true,
    stainedEdge: 0,
    sleeves: { below: 0.7, body: 0.06 },
    // Hollow up to 0.4 of her height; its slit opens a little to her right.
    coat: {
      cut: 0.4,
      top: 0.49,
      hem: 0.17,
      opening: -0.28,
      strips: 10,
      hooks: [
        [0.02, 1.13, 0.19],
        [0.075, 1.125, 0.178],
        [0.125, 1.13, 0.15],
      ],
    },
    // Meshy's own chain down her hair, root to tip.
    hairFall: {
      chain: ["Bone_026", "Bone_025", "Bone_024", "Bone_023", "Bone_022", "Bone_021", "Bone_020"],
      below: 0.88,
    },
    hairTips: { thin: 0.006, low: 0.83, high: 0.965, back: 0.0, mouth: 0.012, colour: [24, 23, 25] },
    closeUps: {
      iris: "sharingan",
      front: 0.0685,
      eyes: [
        { x: -0.0189, y: 0.91105, r: 0.0043, lid: LID },
        { x: 0.0203, y: 0.91095, r: 0.0043, lid: mirrored(LID) },
      ],
    },
  },
  // Her intro and cast hold the wand (made in Blender).
  fairy: {
    vertices: 34_000,
    handSkin: true,
    keepFace: true,
    stainedEdge: 0,
    retargetParts: true,
    hairStrands: {
      strands: 3,
      links: 6,
      wide: 0.12,
      top: 0.87,
      end: 0.575,
      loose: 0.7,
      free: 0.86,
      // Her gown is as white as her hair, which all hangs behind her.
      bare: [{ across: 1, ahead: -0.02, below: 0.9 }],
      looks: ({ hue, saturation }) => hue > 170 && hue < 230 && saturation > 0.08,
    },
    coat: { cut: 0.42, top: 0.55, hem: 0.405, opening: 0.3, strips: 10 },
    sequences: { intro: ["wand-intro"], cast: ["wand-point"], hop: ["hop"] },
  },
  zephyr: {
    // The grandmaster (2026-12-31). His entrance, his bendings and his own gesture are made on this body (scripts/blender/tenzai.py,
    // signature.py); what still lives in parts/ was made on his first ones.
    vertices: 30_000,
    keepFace: true,
    stainedEdge: 0,
    retargetParts: true,
    sequences: {
      punch: ["punch"],
      ouch: ["ouch"],
      // From take-off to landing, quick enough to clear the wall at the tile's start within one step; its forward
      // travel is pinned (IN_PLACE_CLIPS), the walk carries him over.
      vault: ["vault@0.25-1.5*1.6"],
    },
  },
  // Themis: every gesture is made in Blender (themis.py), her fist closed round the sword.
  themis: {
    vertices: 30_000,
    keepFace: true,
    stainedEdge: 0,
    retargetParts: true,
    hairStrands: {
      strands: 5,
      links: 4,
      wide: 0.12,
      top: 0.84,
      end: 0.69,
      loose: 0.78,
      free: 0.86,
      bare: [],
      looks: ({ hue, light }) => light < 0.3 && (hue < 45 || hue > 330),
    },
    coat: { cut: 0.36, top: 0.49, hem: 0.115, opening: 0.95, strips: 12 },
    // Her crown's rays stand over her: she is as tall as anyone without them.
    bodyTop: 0.895,
    grip: "guard",
    sequences: { intro: ["intro"], cast: ["cast"], guard: ["guard"], scoff: ["scoff"] },
  },
  // Akane: his intro gets up off his chair (the export sits still until 1.4 s and is up by 3.1) and snaps his fingers
  // (cut as the hand comes down, for idle to take over).
  akane: {
    vertices: 28_000,
    keepFace: true,
    stainedEdge: 0,
    fringe: ({ hue, saturation }) => (hue < 12 || hue > 345) && saturation > 0.55,
    retargetParts: true,
    sequences: {
      intro: ["stand-up@1.4-3.1", "snap"],
      cast: ["cast"],
      strike: ["strike"],
      fume: ["fume"],
    },
  },
  // Only the first thrust: the export walks on into a second push.
  bjorn: { sequences: { shove: ["shove@0.05-0.55"] } },
  auric: {
    vertices: 30_000,
    keepFace: true,
    stainedEdge: 0,
    retargetParts: true,
    hairStrands: {
      strands: 3,
      links: 4,
      wide: 0.09,
      top: 0.915,
      end: 0.838,
      loose: 0.8,
      free: 0.93,
      // His beard and his collar are as golden as his hair, which hangs behind his ears.
      bare: [
        { across: 1, ahead: 0, below: 0.93 },
        { across: 1, ahead: -1, below: 0.838 },
        { beyond: 0.125, across: 1, ahead: -1, below: 0.857 },
      ],
      looks: ({ hue, saturation, light }) => hue > 25 && hue < 52 && saturation > 0.2 && light > 0.25,
    },
    coat: { cut: 0.38, top: 0.56, hem: 0.31, opening: 0.4, strips: 11 },
    // His sitting, everyone's, was made on his first body.
    sequences: { rest: ["rest"] },
  },
  seraphiel: {},
  // Seraphiel after the Fall (CharacterDefinition.fallenModel), not a playable character.
  seraphielFallen: {},
  // His plates are stiff metal: the fine rivets and gears need the triangles more than any cloth does.
  cronos: { vertices: 30_000, keepFace: true, stainedEdge: 0 },
  // Unidade Alva: switched off, head bowed. Only the bowed stretch of the export (it bows from 0 to 0.87 s and lifts
  // back after 2.1), slowed into a ~1.5 s hold; the intro's crossfade then lifts the neck straight into the idle.
  alva: { sequences: { intro: ["power-on@0.9-1.7*0.45"] } },
  vinicius: {
    // Fingers to close round the hoe (see mittens.mjs).
    mittens: { knuckles: 0.105, middle: 0.145, thumb: { from: 0.035, beyond: 0.038 } },
  },
};

export const CHARACTER_MODELS = Object.fromEntries(Object.entries(MODELS).map(([id, model]) => [id, { id, ...model }]));
