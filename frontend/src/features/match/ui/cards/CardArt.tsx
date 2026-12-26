"use client";

import { useState } from "react";
import type { CardId } from "@/game/domain/cards/catalog";
import { ART } from "./art";
import { ArcaneScene } from "./art/ArcaneScene";

/** Background gradient behind each card's artwork. */
export const CARD_PALETTE: Readonly<Record<CardId, { from: string; to: string }>> = {
  windStep: { from: "#3b82f6", to: "#1e3a8a" },
  healingHerb: { from: "#16a34a", to: "#052e16" },
  arcaneShield: { from: "#0891b2", to: "#083344" },
  berserkFury: { from: "#dc2626", to: "#450a0a" },
  arcaneBlast: { from: "#2563eb", to: "#0b1540" },
  blindingFlash: { from: "#f59e0b", to: "#78350f" },
  mysticGate: { from: "#7c3aed", to: "#1e1b4b" },
  fateRune: { from: "#ea580c", to: "#431407" },
  ancientScroll: { from: "#a16207", to: "#292524" },
  luckyCharm: { from: "#22c55e", to: "#14532d" },
  friendlyShove: { from: "#38bdf8", to: "#14532d" },
  sharedBreath: { from: "#34d399", to: "#134e4a" },
  battleCry: { from: "#f59e0b", to: "#7f1d1d" },
  oracleEye: { from: "#6d28d9", to: "#0f0a2e" },
  ancestralAwakening: { from: "#f59e0b", to: "#451a03" },
  fateSwap: { from: "#0d9488", to: "#1e1b4b" },
  abyssCall: { from: "#7f1d1d", to: "#09090b" },
  celestialLight: { from: "#fef9c3", to: "#ca8a04" },
  heavenlyAegis: { from: "#e0f2fe", to: "#0369a1" },
  ascension: { from: "#fae8ff", to: "#7e22ce" },
  hellDebt: { from: "#fdba74", to: "#450a0a" },
  shootingStar: { from: "#818cf8", to: "#0f0a2e" },
  answeredPrayer: { from: "#fde68a", to: "#3730a3" },
  goldenHourglass: { from: "#fbbf24", to: "#1e1b4b" },
  coinToss: { from: "#f59e0b", to: "#4c0519" },
  markedCard: { from: "#fbbf24", to: "#3f0d12" },
  bluff: { from: "#a21caf", to: "#1c0a24" },
  roulette: { from: "#dc2626", to: "#1c1917" },
  allIn: { from: "#fcd34d", to: "#7f1d1d" },
  enchantedKiss: { from: "#fb7185", to: "#4c0519" },
  forcedWaltz: { from: "#f43f5e", to: "#1f0510" },
  borrowedHeart: { from: "#fda4af", to: "#881337" },
  loveShield: { from: "#e11d48", to: "#0f0207" },
  grandBall: { from: "#ffe4e6", to: "#9f1239" },
  whistle: { from: "#7f1d1d", to: "#0c0a09" },
  preyScent: { from: "#991b1b", to: "#1c1917" },
  metamorphosis: { from: "#b91c1c", to: "#1a0508" },
  brood: { from: "#9f1239", to: "#140a0a" },
  crimsonMoon: { from: "#ef4444", to: "#0a0203" },
  blindJustice: { from: "#fde68a", to: "#78350f" },
  confiscation: { from: "#d6d3d1", to: "#292524" },
  justiceMark: { from: "#fbbf24", to: "#451a03" },
  containmentDecree: { from: "#a8a29e", to: "#1c1917" },
  finalJudgment: { from: "#fef3c7", to: "#92400e" },
  hotBlood: { from: "#ef4444", to: "#450a0a" },
  emberStep: { from: "#f97316", to: "#431407" },
  scarletFever: { from: "#dc2626", to: "#1c0505" },
  pureFuel: { from: "#f59e0b", to: "#7c2d12" },
  scarletSupernova: { from: "#fde68a", to: "#7f1d1d" },
  voidHunger: { from: "#4c1d95", to: "#000000" },
  hungryRift: { from: "#6d28d9", to: "#09090b" },
  voidEcho: { from: "#7c3aed", to: "#030712" },
  riftCall: { from: "#5b21b6", to: "#0a0a0a" },
  voidApex: { from: "#7c3aed", to: "#0a0a0a" },
  bloodTear: { from: "#b91c1c", to: "#0a0a0a" },
  scarletMirage: { from: "#9f1239", to: "#0c0a09" },
  amaterasuBreeze: { from: "#3f3f46", to: "#000000" },
  susanooSword: { from: "#e11d48", to: "#1e1b4b" },
  eternalEclipse: { from: "#dc2626", to: "#000000" },
  frostBreath: { from: "#a5f3fc", to: "#164e63" },
  slipperyTrack: { from: "#67e8f9", to: "#0c4a6e" },
  crystalWings: { from: "#e0f2fe", to: "#1e3a8a" },
  glacialHarvest: { from: "#7dd3fc", to: "#0f172a" },
  absoluteZero: { from: "#f0f9ff", to: "#082f49" },
  silentStep: { from: "#475569", to: "#0f0a1a" },
  ghostTrap: { from: "#6d28d9", to: "#0f0a1a" },
  hollowClone: { from: "#64748b", to: "#020617" },
  hollowMirror: { from: "#7c3aed", to: "#0c0a1f" },
  facelessEclipse: { from: "#b91c1c", to: "#020617" },
  purifyingUndertow: { from: "#fbbf24", to: "#083344" },
  reverseCurrent: { from: "#22d3ee", to: "#0c1a3a" },
  currentTunnel: { from: "#06b6d4", to: "#082f49" },
  seaDragonDive: { from: "#2dd4bf", to: "#042f2e" },
  sunkenDeluge: { from: "#fde68a", to: "#083344" },
  selfFlagellation: { from: "#9f1239", to: "#1c0a0a" },
  bloodAndAshSeals: { from: "#be123c", to: "#292524" },
  tamperedClause: { from: "#e11d48", to: "#1c1917" },
  cursedHandSpasm: { from: "#b91c1c", to: "#2e1065" },
  livingGrimoire: { from: "#dc2626", to: "#3b0764" },
  sealedScroll: { from: "#a8a29e", to: "#292524" },
  scentOfBlood: { from: "#e0f2fe", to: "#7f1d1d" },
  doubleImpact: { from: "#bae6fd", to: "#1e3a8a" },
  glacialPunch: { from: "#a5f3fc", to: "#0c4a6e" },
  avalanche: { from: "#f0f9ff", to: "#1e293b" },
  glacialHunt: { from: "#e0f2fe", to: "#082f49" },
  swiftPrayer: { from: "#fef9c3", to: "#1e3a8a" },
  graceFlight: { from: "#fde68a", to: "#334155" },
  firmamentPortal: { from: "#fffbeb", to: "#475569" },
  holyPillar: { from: "#fef3c7", to: "#78350f" },
  seraphJudgment: { from: "#fde047", to: "#1e293b" },
  darkRite: { from: "#7f1d1d", to: "#0a0a0a" },
  celestialDesecration: { from: "#fbbf24", to: "#450a0a" },
  abyssRift: { from: "#dc2626", to: "#1c0505" },
  ashAura: { from: "#78716c", to: "#450a0a" },
  apocalypseFall: { from: "#ef4444", to: "#0c0a09" },
  tectonicFortification: { from: "#a16207", to: "#1c1917" },
  riptideLash: { from: "#0284c7", to: "#082f49" },
  forcedTailwind: { from: "#34d399", to: "#022c22" },
  elementalExchange: { from: "#f97316", to: "#1e1b4b" },
  elementalConvergence: { from: "#67e8f9", to: "#0f172a" },
  catalyticStep: { from: "#10b981", to: "#052e16" },
  polarityContamination: { from: "#a855f7", to: "#1e1b4b" },
  graveyardRaider: { from: "#6ee7b7", to: "#18181b" },
  strictEquivalence: { from: "#8b5cf6", to: "#0f172a" },
  magnumOpus: { from: "#dc2626", to: "#1c1917" },
  malwareInjection: { from: "#65a30d", to: "#0f172a" },
  overloadThruster: { from: "#0284c7", to: "#0f172a" },
  firewallLock: { from: "#0369a1", to: "#082f49" },
  dataCollapse: { from: "#7c3aed", to: "#0f172a" },
  apocalypseProtocol: { from: "#b91c1c", to: "#0f172a" },
};

/** Painted illustrations (public/cards/); the drawn artwork stays as the fallback if one fails to load. */
const CARD_IMAGES: Partial<Record<CardId, string>> = {
  windStep: "/cards/windStep.webp",
  whistle: "/cards/whistle.webp",
  preyScent: "/cards/preyScent.webp",
  metamorphosis: "/cards/metamorphosis.webp",
  brood: "/cards/brood.webp",
  crimsonMoon: "/cards/crimsonMoon.webp",
  healingHerb: "/cards/healingHerb.webp",
  arcaneShield: "/cards/arcaneShield.webp",
  ancientScroll: "/cards/ancientScroll.webp",
  luckyCharm: "/cards/luckyCharm.webp",
  berserkFury: "/cards/berserkFury.webp",
  oracleEye: "/cards/oracleEye.webp",
  voidHunger: "/cards/voidHunger.webp",
  hungryRift: "/cards/hungryRift.webp",
  voidEcho: "/cards/voidEcho.webp",
  riftCall: "/cards/riftCall.webp",
  voidApex: "/cards/voidApex.webp",
  blindJustice: "/cards/blindJustice.webp",
  confiscation: "/cards/confiscation.webp",
  justiceMark: "/cards/justiceMark.webp",
  containmentDecree: "/cards/containmentDecree.webp",
  finalJudgment: "/cards/finalJudgment.webp",
  hotBlood: "/cards/hotBlood.webp",
  emberStep: "/cards/emberStep.webp",
  scarletFever: "/cards/scarletFever.webp",
  pureFuel: "/cards/pureFuel.webp",
  scarletSupernova: "/cards/scarletSupernova.webp",
  tectonicFortification: "/cards/tectonicFortification.webp",
  elementalExchange: "/cards/elementalExchange.webp",
  riptideLash: "/cards/riptideLash.webp",
  forcedTailwind: "/cards/forcedTailwind.webp",
  elementalConvergence: "/cards/elementalConvergence.webp",
  arcaneBlast: "/cards/arcaneBlast.webp",
  mysticGate: "/cards/mysticGate.webp",
  ancestralAwakening: "/cards/ancestralAwakening.webp",
  abyssCall: "/cards/abyssCall.webp",
  fateRune: "/cards/fateRune.webp",
  fateSwap: "/cards/fateSwap.webp",
  markedCard: "/cards/markedCard.webp",
  bluff: "/cards/bluff.webp",
  roulette: "/cards/roulette.webp",
  allIn: "/cards/allIn.webp",
  catalyticStep: "/cards/catalyticStep.webp",
  polarityContamination: "/cards/polarityContamination.webp",
  graveyardRaider: "/cards/graveyardRaider.webp",
  strictEquivalence: "/cards/strictEquivalence.webp",
  magnumOpus: "/cards/magnumOpus.webp",
  malwareInjection: "/cards/malwareInjection.webp",
  overloadThruster: "/cards/overloadThruster.webp",
  firewallLock: "/cards/firewallLock.webp",
  dataCollapse: "/cards/dataCollapse.webp",
  apocalypseProtocol: "/cards/apocalypseProtocol.webp",
  bloodTear: "/cards/bloodTear.webp",
  scarletMirage: "/cards/scarletMirage.webp",
  amaterasuBreeze: "/cards/amaterasuBreeze.webp",
  susanooSword: "/cards/susanooSword.webp",
  eternalEclipse: "/cards/eternalEclipse.webp",
  frostBreath: "/cards/frostBreath.webp",
  slipperyTrack: "/cards/slipperyTrack.webp",
  crystalWings: "/cards/crystalWings.webp",
  glacialHarvest: "/cards/glacialHarvest.webp",
  absoluteZero: "/cards/absoluteZero.webp",
  silentStep: "/cards/silentStep.webp",
  ghostTrap: "/cards/ghostTrap.webp",
  hollowClone: "/cards/hollowClone.webp",
  hollowMirror: "/cards/hollowMirror.webp",
  facelessEclipse: "/cards/facelessEclipse.webp",
  purifyingUndertow: "/cards/purifyingUndertow.webp",
  reverseCurrent: "/cards/reverseCurrent.webp",
  currentTunnel: "/cards/currentTunnel.webp",
  seaDragonDive: "/cards/seaDragonDive.webp",
  sunkenDeluge: "/cards/sunkenDeluge.webp",
  selfFlagellation: "/cards/selfFlagellation.webp",
  bloodAndAshSeals: "/cards/bloodAndAshSeals.webp",
  tamperedClause: "/cards/tamperedClause.webp",
  cursedHandSpasm: "/cards/cursedHandSpasm.webp",
  livingGrimoire: "/cards/livingGrimoire.webp",
  scentOfBlood: "/cards/scentOfBlood.webp",
  doubleImpact: "/cards/doubleImpact.webp",
  glacialPunch: "/cards/glacialPunch.webp",
  avalanche: "/cards/avalanche.webp",
  glacialHunt: "/cards/glacialHunt.webp",
  swiftPrayer: "/cards/swiftPrayer.webp",
  graceFlight: "/cards/graceFlight.webp",
  firmamentPortal: "/cards/firmamentPortal.webp",
  holyPillar: "/cards/holyPillar.webp",
  seraphJudgment: "/cards/seraphJudgment.webp",
  darkRite: "/cards/darkRite.webp",
  celestialDesecration: "/cards/celestialDesecration.webp",
  abyssRift: "/cards/abyssRift.webp",
  ashAura: "/cards/ashAura.webp",
  apocalypseFall: "/cards/apocalypseFall.webp",
  coinToss: "/cards/coinToss.webp",
  blindingFlash: "/cards/blindingFlash.webp",
  celestialLight: "/cards/celestialLight.webp",
  heavenlyAegis: "/cards/heavenlyAegis.webp",
  ascension: "/cards/ascension.webp",
  enchantedKiss: "/cards/enchantedKiss.webp",
  forcedWaltz: "/cards/forcedWaltz.webp",
  borrowedHeart: "/cards/borrowedHeart.webp",
  loveShield: "/cards/loveShield.webp",
  grandBall: "/cards/grandBall.webp",
  friendlyShove: "/cards/friendlyShove.webp",
  sharedBreath: "/cards/sharedBreath.webp",
  battleCry: "/cards/battleCry.webp",
  sealedScroll: "/cards/sealedScroll.webp",
  hellDebt: "/cards/hellDebt.webp",
  shootingStar: "/cards/shootingStar.webp",
  answeredPrayer: "/cards/answeredPrayer.webp",
  goldenHourglass: "/cards/goldenHourglass.webp",
};

/** The painted image to show, or null to draw the card (no image, or this one already failed to load). */
export function cardImage(cardId: CardId, failedSrc: string | null): string | null {
  const image = CARD_IMAGES[cardId];
  return image && image !== failedSrc ? image : null;
}

export function CardArt({ cardId }: { cardId: CardId }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const image = cardImage(cardId, failedSrc);
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- a tiny static file, not worth next/image's loader.
      <img
        src={image}
        alt=""
        draggable={false}
        className="h-full w-full object-cover"
        aria-hidden
        onError={() => setFailedSrc(image)}
        // An image that failed before hydration never fires onError, so check it once mounted.
        ref={(el) => {
          if (el?.complete && el.naturalWidth === 0) setFailedSrc(image);
        }}
      />
    );
  }
  return <DrawnArt cardId={cardId} />;
}

/** The procedural SVG artwork, which every card has, staged as a small spell scene. */
export function DrawnArt({ cardId }: { cardId: CardId }) {
  const { from, to } = CARD_PALETTE[cardId];
  return (
    <svg viewBox="0 0 100 70" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      <ArcaneScene seed={cardId} from={from} to={to}>
        {ART[cardId]}
      </ArcaneScene>
    </svg>
  );
}
