/** Card effects on the figures and the board: auras, swirls, the shield and the one-shot casts. */
import { AWAKENING_BONUS } from "@/game/domain/cards/effects";
import type { DiceBonus, DiceBoost } from "@/game/domain/types";
import { ArcaneBeam, HealBurst, ShieldBubble } from "../vfx/CardEffects";
import { EnergyAura } from "../vfx/EnergyAura";
import { EnergySwirl, type SwirlPalette } from "../vfx/EnergySwirl";
import { tokenPosition } from "../token/tokenPlacement";
import type { BoardFx, TokenFx } from "./types";

export function PoweredAura({ token }: { token: TokenFx }) {
  return <EnergyAura active={token.isPowered || isAwakened(token.player.diceBonuses)} />;
}

/** Berserk Fury's double die; the Fallen Angel's ability flares it too. */
export function RedAura({ token }: { token: TokenFx }) {
  return (
    <EnergyAura
      active={token.player.diceBoost?.kind === "double" || (token.charred && token.abilityCast !== null)}
      palette="red"
    />
  );
}

/** The dice card waiting for the next roll: energy round the body, never an icon over the head. */
export function DiceSwirl({ token }: { token: TokenFx }) {
  const palette = swirlFor(token.player.diceBoost, token.player.diceBonuses);
  return palette && <EnergySwirl key={palette} palette={palette} />;
}

export function ShieldFx({ token }: { token: TokenFx }) {
  const { shielded, spectralArmour } = token.player;
  // Inside her Susanoo the shield waits; it shows again once the Susanoo is gone.
  const underSusanoo = token.character?.armourLook === "susanoo" && spectralArmour > 0;
  return (
    shielded &&
    !underSusanoo && (
      <ShieldBubble color={token.character?.shieldColor} winged={hasGreatWings(token)} seated={token.live.seated} />
    )
  );
}

const WIND_SECONDS = 3;

export function WindStepFx({ token }: { token: TokenFx }) {
  return (
    token.cast?.card.cardId === "windStep" && (
      <EnergySwirl key={`wind${token.cast.id}`} palette="wind" seconds={WIND_SECONDS} />
    )
  );
}

export function HealingHerbFx({ token }: { token: TokenFx }) {
  return token.cast?.card.cardId === "healingHerb" && <HealBurst key={`heal${token.cast.id}`} />;
}

export function ArcaneBlastFx({ fx: { view, board, layout } }: { fx: BoardFx }) {
  const cast = view.fx.cast;
  return (
    cast?.card.cardId === "arcaneBlast" &&
    cast.targetId && (
      <ArcaneBeam
        key={`beam${cast.id}`}
        from={tokenPosition(view, board, layout, cast.playerId)}
        to={tokenPosition(view, board, layout, cast.targetId)}
      />
    )
  );
}

/** Ancestral Awakening shows as the golden aura for as long as its bonus lasts. */
function isAwakened(bonuses: readonly DiceBonus[]): boolean {
  return bonuses.some(({ amount }) => amount === AWAKENING_BONUS);
}

/** The swirl of the throw waiting for the roll, or Lucky Charm's. */
function swirlFor(boost: DiceBoost | null, bonuses: readonly DiceBonus[]): SwirlPalette | null {
  if (boost?.kind === "fixed") return "fate";
  if (boost?.kind === "best") return "oracle";
  if (bonuses.some(({ amount }) => amount !== AWAKENING_BONUS)) return "luck";
  return null;
}

/** Seraphiel's great wings stand out of the usual bubble; the fairy's small ones fit inside it. */
export function hasGreatWings(token: TokenFx): boolean {
  const wings = token.character?.wings;
  return wings === "seraph" || wings === "fallen";
}
