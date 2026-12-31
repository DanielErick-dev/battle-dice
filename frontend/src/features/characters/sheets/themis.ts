import { model, type CharacterDefinition } from "../types";

export const themis = {
  name: "Têmis",
  epithet: "A Juíza Vendada",
  color: "#2563eb",
  model: model("themis"),
  ability: "silentVerdict",
  castBeatSeconds: 1.1,
  playable: true,
  holdsSword: true,
  shieldColor: "#d4af37", // tribunal gold
  chair: "moonThrone",
  // Her intro at a stately pace; the beats are those of scripts/blender/themis.py.
  introSpeed: 0.95,
  introSword: { plantSeconds: 32 / 24, trembleSeconds: 60 / 24, riseSeconds: 78 / 24, catchSeconds: 90 / 24 },
  // Her intro line, as the sword strikes the ground.
  introVoice: { src: "/audio/voices/themis/themis-intro.mp3", seconds: 32 / 24 },
  gesture: { kind: "handScale", outSeconds: 0.7, weighSeconds: 1.3, levelSeconds: 3.3, awaySeconds: 4.4 },
  stage: "tribunal",
} as const satisfies CharacterDefinition;
