import { model, type CharacterDefinition } from "../types";

export const witch = {
  name: "Morwen",
  epithet: "A Bruxa Carmesim",
  color: "#ef4444",
  model: model("witch"),
  chair: "crimsonThrone",
  ability: "beastCall",
  playable: true,
  holdsStaff: true,
  castImpactSeconds: 1.25,
  shieldColor: "#ef4444",
  stage: "witchHollow",
} as const satisfies CharacterDefinition;
