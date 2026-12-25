import { model, type CharacterDefinition } from "../types";

export const enchantress = {
  name: "Encantadora Carmesim",
  epithet: "Feiticeira de sangue",
  color: "#f43f5e",
  model: model("enchantress"),
  ability: "crimsonBall",
  playable: true,
  chair: "roseThrone",
  stage: "crimsonSanctuary",
  introBag: true,
  // From just inside the railing under the arches (the handbag walk lasts 3.67 s); the blown kiss is on her spot.
  introWalk: { distance: 1.05, seconds: 3.67 },
  // Her hand comes off her lips 1.25 s into the kiss, which starts 0.3 s after the walk; the heart swells there first.
  introKiss: { seconds: 5 },
} as const satisfies CharacterDefinition;
