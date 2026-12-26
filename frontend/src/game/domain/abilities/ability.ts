/** Each charges one step per own turn started, stays ready until used, and empties when used. */
export type AbilityId =
  | "doubleCast" // two cards this turn
  | "crimsonBall" // the Crimson Enchantress's: dances her charmed; her charm is the passive (characters/enchantress/)
  | "theVoid" // Zarek's: swallows the harm he stops on when offered, sets it down anew (characters/zarek/)
  | "fourElements" // Tenzai's: earth wall, water bond, fire die or wind heist (characters/tenzai/)
  | "fireZone" // Akane's: sets the tiles ahead alight; Brilliant Impetus is his passive (characters/akane/)
  | "seraphielBlessing" // a random heaven blessing or heaven card (characters/seraphiel/)
  | "hellsDrag" // the Fallen Angel pulls an opponent into hell; with nobody in reach it stays unusable
  | "abyssalDominion" // Auric's: floods the tiles ahead and opens a whirlpool (characters/auric/)
  | "untamed" // nothing harms the Berserker for a while; trampling is his passive (characters/bjorn/)
  | "silentVerdict" // Themis's: armed once charged, turns what's aimed at her on the attacker (characters/themis/)
  | "timeWarp" // halts or reverses an opponent on the same tile; alone, an extra turn
  | "empPulse" // Unidade Alva's EMP: opponents lose cards and abilities, then moves are halved (characters/alva/)
  | "beastCall" // Morwen's: a wolf, a spider or frogs on the board; the Voodoo Doll is her passive (characters/morwen/)
  | "grandInversion" // the Alchemist's: tiles turn against her opponents and in her favour (characters/alchemist/)
  | "dormantFury" // this turn's roll times DORMANT_FURY_MULTIPLIER, card modifiers included
  | "arrowRain" // characters/archer/
  | "cardGamble" // characters/jester/
  | "resurrection" // characters/necromancer/
  | "poisonedContract" // the Flesh Scribe's: sealed scrolls that poison a hand (characters/scribe/)
  | "faceTheft" // the Shadow Warden's: takes an opponent's ability to fire later (characters/warden/)
  | "fairyBloom" // characters/fairy/
  | "ocularAwakening" // black fire or Spectral Armour, characters/kage/
  | "weeding"; // Vinicius's: passive, he hoes out any trap he stops on (characters/vinicius/)

/** Ocular Awakening's flames or armour, Time Warp's halt or reverse, Card Gamble's "fortune" (thrown for cards). */
export type AbilityPower = "flames" | "armour" | "halt" | "reverse" | "fortune";

export function needsDiscardChoice(ability: AbilityId | null): boolean {
  return ability === "resurrection";
}

/** Offered by the board rather than used from the button (the Void's stealing aside, see abilityBlocker). */
export function isReactive(ability: AbilityId): boolean {
  return ability === "theVoid" || ability === "silentVerdict";
}

/** Always on, nothing to charge or use. */
export function isPassive(ability: AbilityId | null): boolean {
  return ability === "weeding";
}
