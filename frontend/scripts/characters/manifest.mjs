// Clips each character's GLB is built from. Folder layout and naming: docs/assets.md.
// Ids match CHARACTERS in src/features/characters/index.ts and name the source folders.

export const REQUIRED_CLIPS = ["idle", "run"];
export const OPTIONAL_CLIPS = [
  "intro",
  "showcase",
  "cast",
  "float",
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
  // Tenzai's four bendings, his Convergence (sitting down, then held) and the reactions everyone borrows from him.
  "quake",
  "tide",
  "flare",
  "gust",
  "meditate",
  "lotus",
  "vault",
  "punch",
  "ouch",
  "limp",
  // The Enchantress's Grand Ball (her Crimson Ball is her cast).
  "dance",
  // Her blown kiss, made in Blender (scripts/blender/blown-kiss.py).
  "kiss",
  // Her finger wagged "no" at a charmed attacker, also from Blender (refusal.py).
  "refuse",
  "signature",
  // On the podium: the champion's jump, their joy in a loop and the beaten's sorrow; then everyone's emotes. All Blender's
  // (scripts/blender/podium.py).
  "victory",
  "triumph",
  "defeat",
  "laugh",
  "wave",
  // Dragged into hell, arms up; and diving into a portal (match_clips.py, as are Tenzai's bendings and the Fairy's wand).
  "help",
  "leap",
  // Kage Rubra after her signs: throwing the black fire, and calling up the Susanoo (kage.py).
  "ignite",
  "summon",
  // Waiting round the camp's fire: warming their hands, talking to whoever is beside them (match_clips.py).
  "warm",
  "chat",
];

// Clips borrowed by everyone without their own (one fall and one way of sitting fit every body).
export const SHARED_CLIPS = {
  knocked: "zarek",
  rest: "auric",
  vault: "zephyr",
  punch: "zephyr",
  ouch: "zephyr",
  limp: "zephyr",
  victory: "zarek",
  triumph: "zarek",
  defeat: "zarek",
  laugh: "zarek",
  wave: "zarek",
  help: "zarek",
  leap: "zarek",
  warm: "zarek",
  chat: "zarek",
};

/** Clips played on one spot (menu stage, ability), so the figure never wanders off it. A `dance` steps round and back. */
export const IN_PLACE_CLIPS = [
  "intro",
  "showcase",
  "cast",
  "float",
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
];
/** Share of travel an in-place clip keeps: a dash lunges forward a little yet stays on its tile. */
export const KEPT_TRAVEL = { dash: 0.4 };

// `sequences` build a clip from files in parts/, played back to back (syntax: docs/assets.md).
/** The edge of Kage's right upper lid, from the pupil, as shares of her height. */
const LID = [
  [-0.0075, 0.0022],
  [-0.004, 0.0033],
  [0, 0.0031],
  [0.003, 0.0024],
  [0.006, 0.0006],
];

const MODELS = {
  zarek: {
    sequences: { knocked: ["fall@0-1.3:grounded", "stand-up@1.5-6.4*1.4:grounded"] },
  },
  // Enchantress: her intro walks on with her handbag and ends on the blown kiss made in Blender, the same as in game.
  // Both dances are made in Blender (ball.py), in place of Meshy's pop routines.
  enchantress: {
    sequences: {
      intro: ["handbag-walk", "blown-kiss"],
      kiss: ["blown-kiss"],
      cast: ["ball-cast"],
      dance: ["ball-dance"],
    },
  },
  morwen: { vertices: 16_000, liftShadows: 1 },
  alchemist: {},
  monk: {
    sequences: { intro: ["sway", "spin"], dash: ["lunge@0.4"], land: ["landing@0.85"] },
  },
  archer: { vertices: 27_000, liftShadows: 1, keepFace: true, eyes: { good: -1, x: 0.0187, y: 0.9255, reach: 0.0175 } },
  jester: {},
  // His entrance is made in Blender (casts.py, "raising").
  necromancer: { sequences: { intro: ["raising"] } },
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
    sharingan: {
      front: 0.0685,
      eyes: [
        { x: -0.0189, y: 0.91105, r: 0.0043, lid: LID },
        { x: 0.0203, y: 0.91095, r: 0.0043, lid: LID.map(([x, y]) => [-x, y]).reverse() },
      ],
    },
  },
  // Her intro and cast hold the wand (made in Blender).
  fairy: { sequences: { intro: ["wand-intro"], cast: ["wand-point"] } },
  // Tenzai: he sits down into the lotus, then breathes in it (lotus) while he floats in his Convergence.
  zephyr: {
    // The Runebound Acolyte body (body.glb); every clip was made on his first body, so all of them live in parts/.
    body: "body",
    retargetParts: true,
    // His menu intro (his own export) hands over to the lotus, held floating (float); the bendings are match clips.
    sequences: {
      idle: ["idle"],
      run: ["run"],
      punch: ["punch"],
      ouch: ["ouch"],
      limp: ["limp"],
      intro: ["intro"],
      float: ["lotus-breath"],
      quake: ["quake*1.15"],
      // Made in Blender.
      tide: ["water-push"],
      flare: ["fire-strikes"],
      gust: ["air-spiral"],
      meditate: ["lotus-sit"],
      lotus: ["lotus-breath"],
      // From take-off to landing, quick enough to clear the wall at the tile's start within one step; its forward
      // travel is pinned (IN_PLACE_CLIPS), the walk carries him over.
      vault: ["vault@0.25-1.5*1.6"],
    },
  },
  // Themis: her intro plants the sword in the ground, kneeling, then rises and gestures (the scale appears in
  // her hand, see ThemisIntro); her verdict sweeps the attack aside with her arm. She sits and falls with the
  // shared clips.
  themis: {
    // Her parts were made on the Blindfolded Oracle body; her idle and run are the Lady Justice one's.
    retargetParts: true,
    // The sweep runs 0.4–2.1 s; the rest of the export just stands.
    sequences: { intro: ["sword-plant"], guard: ["negation@0.3-2.4"] },
  },
  // Akane: his intro gets up off his chair (the export sits still until 1.4 s and is up by 3.1) and snaps his fingers
  // (the flick at 0.65 s; cut as the hand comes down, for idle to take over).
  akane: { sequences: { intro: ["stand-up@1.4-3.1", "snap@0.1-1.35"] } },
  // Only the first thrust: the export walks on into a second push.
  bjorn: { sequences: { shove: ["shove@0.05-0.55"] } },
  auric: {},
  seraphiel: {},
  // Seraphiel after the Fall (CharacterDefinition.fallenModel), not a playable character.
  seraphielFallen: {},
  cronos: {},
  // Unidade Alva: switched off, head bowed. Only the bowed stretch of the export (it bows from 0 to 0.87 s and lifts
  // back after 2.1), slowed into a ~1.5 s hold; the intro's crossfade then lifts the neck straight into the idle.
  alva: { sequences: { intro: ["power-on@0.9-1.7*0.45"] } },
  vinicius: {},
};

export const CHARACTER_MODELS = Object.fromEntries(Object.entries(MODELS).map(([id, model]) => [id, { id, ...model }]));

/** Long hair Meshy rigged to the arms, by its colour and how far from them it hangs (see hair.mjs). */
export const HAIR = {
  enchantress: {
    looks: ({ hue, saturation, light }) => (hue < 14 || hue > 345) && saturation > 0.4 && light > 0.06,
    off: 0.012,
    above: "elbow",
  },
  // Hair and bodice share their blue: only the distance tells them apart.
  fairy: { looks: () => true, off: 0.05 },
  archer: { looks: ({ saturation, light }) => light > 0.45 && saturation < 0.2, off: 0.03, above: "elbow" },
};

/** Long cloth hanging between the legs, by how far from their bones it starts (see skirt.mjs). */
export const SKIRTS = {
  archer: { off: 0.04 },
};
