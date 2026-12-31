import { model, type CharacterDefinition } from "../types";

export const fairy = {
  name: "Fada Cristalina",
  epithet: "O encanto que cura o caminho",
  // Bright cyan, the glint of her crystals; brighter and greener than the Warden's blue.
  color: "#22d3ee",
  model: model("fairy"),
  ability: "fairyBloom",
  playable: true,
  shieldColor: "#22d3ee",
  wand: true,
  // Her intro: the wand draws a wide ring over her head, then she holds it upright before her face.
  introWand: { from: 0.7, to: 3.4 },
  gesture: { kind: "snowBreath", gatherSeconds: 0.6, blownSeconds: 60 / 24 },
  // "Onde eu passo... o caminho floresce em gelo." as the wand rises.
  introVoice: { src: "/audio/voices/fairy/fairy-intro.mp3", seconds: 0.5 },
  // Her hop on her own snow: a crouch, off the ground at 1.1 s, highest at 1.4 s, down at 1.8 s.
  hopTakeoffSeconds: 1.1,
  wings: "fairy",
  chair: "frostThrone",
  stage: "grove",
} as const satisfies CharacterDefinition;
