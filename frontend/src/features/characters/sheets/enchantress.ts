import { model, type CharacterDefinition } from "../types";

export const enchantress = {
  name: "Afrodite",
  epithet: "A Encantadora Carmesim",
  color: "#f43f5e",
  model: model("enchantress"),
  ability: "crimsonBall",
  playable: true,
  chair: "roseThrone",
  stage: "crimsonSanctuary",
  // Put away as her left hand comes off her hip.
  introBag: { seconds: 5 },
  // From just inside the railing under the arches (WALKED, WALK and STEADY in enchantress.py); the blown kiss is on her spot.
  introWalk: { distance: 1.05, seconds: 76 / 24, steady: 0.68 },
  // Her hand comes off her lips 1.25 s into the kiss; the walk (80 frames) hands over to it 17 frames in.
  introKiss: { seconds: (80 - 17) / 24 + 1.25 },
} as const satisfies CharacterDefinition;
