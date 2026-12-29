import { model, type CharacterDefinition } from "../types";

export const seraphiel = {
  name: "Seraphiel",
  epithet: "Asas que abençoam o caminho",
  color: "#fef3c7",
  model: model("seraphiel"),
  fallenModel: model("seraphielFallen"),
  ability: "seraphielBlessing",
  castBeatSeconds: 1.3,
  fallenAbility: "hellsDrag",
  playable: true,
  unlockLevel: 10,
  shieldColor: "#fde68a",
  wings: "seraph",
  fallenWings: "fallen",
  crown: "seraph",
  fallenCrown: "fallen",
  chair: "celestialThrone",
  fallenChair: "ashenThrone",
  descends: true,
  // Just after he lands at the end of the descent (DESCENT_SECONDS 5.2).
  introVoice: { src: "/audio/voices/seraphiel/seraphiel-intro.mp3", seconds: 5.4 },
  stage: "sanctuary",
  fallenMenu: {
    name: "Anjo Caído",
    epithet: "Asas que o inferno queimou",
    color: "#ef4444",
    descends: false,
    introBurstSeconds: 1.6,
    introVoice: { src: "/audio/voices/seraphiel/seraphiel-fell.mp3", seconds: 1.9 },
    stage: "scorchedSanctuary",
  },
} as const satisfies CharacterDefinition;
