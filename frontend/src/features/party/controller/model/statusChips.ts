import { ELEMENT_NAME } from "@/features/match/ui/hud/effectCopy/tenzai";
import { isMorwen } from "@/game/domain/characters/morwen/beasts";
import { websOn } from "@/game/domain/characters/morwen/spider";
import type { Beast } from "@/game/domain/characters/morwen/types";
import type { Player } from "@/game/domain/types";
import { condenserLabel } from "@/features/match/ui/hud/effectCopy/alchemist";
import { isAlchemist } from "@/game/domain/characters/alchemist/inversion";
import { inBrownout, isAlva, isBlackedOut, OVERLOAD_ROUNDS } from "@/game/domain/characters/alva/systems";

/** A short status shown under the phone's character: what's on them right now. */
export interface StatusChip {
  label: string;
  tone: "good" | "bad" | "info";
}

const turns = (count: number) => (count === 1 ? "1 turno" : `${count} turnos`);

/** What's on a player right now, good first, in a few words each (the board's auras, as text). */
export function statusChips(player: Player, beasts: readonly Beast[] = []): StatusChip[] {
  const chips: StatusChip[] = [];
  if (player.shielded) chips.push({ label: "Escudo Arcano", tone: "good" });
  if (player.spectralArmour > 0) chips.push({ label: `Armadura · ${turns(player.spectralArmour)}`, tone: "good" });
  if (player.divineAegis > 0) chips.push({ label: `Égide · ${turns(player.divineAegis)}`, tone: "good" });
  if (player.untamed > 0) chips.push({ label: `Indomável · ${turns(player.untamed)}`, tone: "good" });
  if (player.morwen.moon > 0) chips.push({ label: `Lua Carmesim · ${turns(player.morwen.moon)}`, tone: "good" });
  if (player.morwen.cling) chips.push({ label: "Grudada num rival", tone: "good" });
  if (isMorwen(player))
    chips.push({
      label: player.morwen.doll === 0 ? "Boneco de Vodu pronto" : `Boneco volta em ${player.morwen.doll} usos`,
      tone: "info",
    });
  if (player.swallowed) chips.push({ label: "Dentro do sapo", tone: "bad" });
  if (websOn(beasts, player.id).length > 0) chips.push({ label: "Preso na teia: sem portais", tone: "bad" });
  if (player.diceBoost !== null || player.diceBonuses.length > 0) chips.push({ label: "Dado turbinado", tone: "good" });
  if (player.luckRigged) chips.push({ label: "Carta Marcada: dado da sorte garantido", tone: "good" });
  if (player.crown !== null) chips.push({ label: "Coroa", tone: "good" });
  if (player.skipTurns > 0)
    chips.push({ label: `Perde a vez${player.skipTurns > 1 ? ` ×${player.skipTurns}` : ""}`, tone: "bad" });
  if (player.chained > 0) chips.push({ label: `Acorrentado · ${turns(player.chained)}`, tone: "bad" });
  if (player.silencedTurns > 0) chips.push({ label: "Silenciado", tone: "bad" });
  if (player.voidBound)
    chips.push({ label: `No Vazio · ${turns(player.voidBound.turns)} (o dado move o Zarek)`, tone: "bad" });
  if (isBlackedOut(player)) chips.push({ label: "Apagão do PEM", tone: "bad" });
  if (inBrownout(player)) chips.push({ label: "Subtensão", tone: "bad" });
  if (player.corrupted > 0) chips.push({ label: `Corrompidas ×${player.corrupted}`, tone: "bad" });
  if (player.burning > 0) chips.push({ label: `Pegando fogo · ${turns(player.burning)}`, tone: "bad" });
  if (player.snowbound)
    chips.push({
      label: `Preso na neve · ${player.snowbound.rounds === 1 ? "1 rodada" : `${player.snowbound.rounds} rodadas`}`,
      tone: "bad",
    });
  if (player.bjorn.doubleImpact > 0) chips.push({ label: "Impacto Duplo", tone: "good" });
  if (player.soulMark) chips.push({ label: `Alma marcada ×${player.soulMark.wounds.length}`, tone: "bad" });
  if (player.moveDebt > 0) chips.push({ label: `Peso Glacial −${player.moveDebt}`, tone: "bad" });
  if (player.prophecy) chips.push({ label: "Sob profecia", tone: "bad" });
  if (player.charm)
    chips.push({
      label: `Encantado · ${player.charm.rounds === 1 ? "1 rodada" : `${player.charm.rounds} rodadas`} (não ataque a Encantadora)`,
      tone: "bad",
    });
  if (player.enchantress.loveShield) chips.push({ label: "Escudo de Amor armado", tone: "good" });
  if (player.soakedBy) chips.push({ label: "Encharcado: dado pela metade", tone: "bad" });
  if (player.hand.some((card) => card.scroll)) chips.push({ label: "Contrato envenenado", tone: "bad" });
  if (player.reversedRolls > 0) chips.push({ label: `Tempo invertido ×${player.reversedRolls}`, tone: "bad" });
  if (player.containedRolls > 0) chips.push({ label: `Dado contido ×${player.containedRolls}`, tone: "bad" });
  if (player.justiceMarks > 0) chips.push({ label: `Marcas da Justiça ×${player.justiceMarks}`, tone: "info" });
  if (player.akane.innerFlame > 0) chips.push({ label: `Chama Interna ${player.akane.innerFlame}`, tone: "info" });
  if (player.tenzai.converged > 0)
    chips.push({ label: `Convergência · ${turns(player.tenzai.converged)}`, tone: "good" });
  if (player.tenzai.combustion) chips.push({ label: "Dado de combustão", tone: "good" });
  if (isAlchemist(player))
    chips.push({
      label: condenserLabel(player.alchemist),
      tone: "info",
    });
  if (isAlva(player)) chips.push({ label: `Sobrecarga ${player.alva.overload}/${OVERLOAD_ROUNDS}`, tone: "info" });
  if (player.tenzai.orbit.length > 0)
    chips.push({
      label: `Órbita ${player.tenzai.orbit.map((element) => ELEMENT_NAME[element]).join(" · ")}`,
      tone: "info",
    });
  return chips;
}
