import { model, type CharacterDefinition } from "../types";

export const monk = {
  name: "Monge Ancião",
  epithet: "A calma antes da tempestade",
  color: "#facc15",
  model: model("monk"),
  chair: "stormThrone",
  stage: "temple",
  ability: "dormantFury",
  playable: true,
  shieldColor: "#facc15",
  // Out of the dash he drops from the sky and touches down 0.4 s into his land clip.
  limbLightning: true,
  // His foot comes down (STAMPED in scripts/blender/monk.py).
  introStrikeSeconds: 92 / 24,
  // His palm lands (STRUCK in scripts/blender/monk.py).
  castBeatSeconds: 62 / 24,
  landImpactSeconds: 0.4,
} as const satisfies CharacterDefinition;
