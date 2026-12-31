import { useState } from "react";
import type { CardTable } from "@/game/domain/cards/blocker";
import { CARD_CATALOG, type CardId } from "@/game/domain/cards/catalog";
import type { CardChoice } from "@/game/domain/cards/choice";
import { FUSION_COPIES, fusibleInHand } from "@/game/domain/cards/fusion";
import { HAND_LIMIT, SACRIFICE_ENERGY } from "@/game/domain/cards/hand";
import type { CardInstance, Player } from "@/game/domain/types";
import { cn } from "@/lib/utils";
import {
  cardBlockReason,
  cardTargetsFor,
  exchangeElements,
  type CardPlayContext,
} from "@/features/match/ui/cards/cardBlockReason";
import { CardChoicePicker } from "@/features/match/ui/cards/CardChoicePicker";
import { BeastCardPicker } from "@/features/match/ui/cards/BeastCardPicker";
import { ClausePicker } from "@/features/match/ui/cards/ClausePicker";
import { BlessingPicker } from "@/features/match/ui/cards/BlessingPicker";
import { canSacrificeEnergy } from "@/game/domain/cards/hand";
import { missingPick } from "@/features/match/ui/cards/handRules";
import { GiftButtons, type CardGift } from "@/features/match/ui/cards/GiftButtons";
import { CardView } from "@/features/match/ui/cards/CardView";
import { rouletteBets } from "@/features/match/ui/cards/rouletteBets";
import { CARD_TEXT, cardText } from "@/features/match/ui/cards/cardText";
import { PhoneCardSheet } from "./PhoneCardSheet";
import { PHONE } from "./phoneStyles";

interface PhoneHandProps {
  table: CardTable;
  player: Player;
  players: readonly Player[];
  canPlay: boolean;
  cardsLeft: number;
  lastDrawnUid: string | null;
  onPlay: (cardUid: string, choice: CardChoice) => void;
  /** The Grand Ball, its other picks made: where each opponent dances is picked from the tile list. */
  onDance: (cardUid: string, choice: CardChoice) => void;
  /** Null when it isn't the player's moment (see CardHand). */
  onFuse: ((cardId: CardId) => void) | null;
  onSacrifice: (() => void) | null;
  /** Tears up a Sealed Scroll; null when it isn't the player's moment. */
  onBreakScroll?: ((cardUid: string) => void) | null;
  /** Handing a card to a teammate; null when it isn't their moment. */
  gift?: CardGift | null;
}

/** The hand as a grid of cards; a tap opens the card in a sheet with what playing it needs. */
export function PhoneHand({
  table,
  player,
  players,
  canPlay,
  cardsLeft,
  lastDrawnUid,
  onPlay,
  onDance,
  onFuse,
  onSacrifice,
  onBreakScroll = null,
  gift = null,
}: PhoneHandProps) {
  /** A Scribe's card waiting on its prophecy clauses. */
  const [clausing, setClausing] = useState<{ card: CardInstance; targetId?: string } | null>(null);
  const [blessing, setBlessing] = useState<CardInstance | null>(null);
  /** One of Morwen's waiting on the beast it stirs or the shape she takes. */
  const [stirring, setStirring] = useState<CardInstance | null>(null);
  const context: CardPlayContext = { table, player, players, canPlay, cardsLeft };
  const [openUid, setOpenUid] = useState<string | null>(null);
  /** A card that burns others, waiting for the cards to burn (its target already picked, if any). */
  const [burning, setBurning] = useState<{ card: CardInstance; targetId?: string } | null>(null);
  const open = player.hand.find((card) => card.uid === openUid) ?? null;
  const fusible = onFuse ? fusibleInHand(player.hand) : [];
  const canSacrifice = onSacrifice !== null && canSacrificeEnergy(player);

  const play = (card: CardInstance, choice: CardChoice = {}) => {
    setOpenUid(null);
    const missing = missingPick(card.cardId, choice);
    if (missing === "beast") {
      setStirring(card);
      return;
    }
    setStirring(null);
    if (missing === "blessings") {
      setBlessing(card);
      return;
    }
    setBlessing(null);
    if (missing === "clauses") {
      setClausing({ card, targetId: choice.targetId });
      return;
    }
    setClausing(null);
    if (missing === "sacrifices") {
      setBurning({ card, targetId: choice.targetId });
      return;
    }
    setBurning(null);
    if (missing === "dance") {
      onDance(card.uid, choice);
      return;
    }
    onPlay(card.uid, choice);
  };

  return (
    <section aria-label="Mão de cartas" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className={PHONE.label}>
          Mão {player.hand.length}/{HAND_LIMIT}
        </h2>
        <span className="text-[11px] font-semibold text-zinc-200">Baralho: {player.deck.length}</span>
      </div>

      {fusible.map((cardId) => (
        <button
          key={cardId}
          type="button"
          onClick={() => onFuse?.(cardId)}
          className="min-h-12 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-600 to-fuchsia-600 px-3 py-2 text-xs font-black tracking-wider text-white uppercase shadow-[0_0_16px_rgba(249,115,22,0.6)] active:scale-[0.98]"
        >
          Fundir {FUSION_COPIES}× {CARD_TEXT[cardId].name} → {cardText(cardId, true).name}
        </button>
      ))}
      {canSacrifice && (
        <button type="button" onClick={() => onSacrifice?.()} className={cn(PHONE.secondary, "text-amber-200")}>
          Sacrificar {SACRIFICE_ENERGY} de energia → 1 carta
        </button>
      )}

      {player.hand.length === 0 ? (
        <p className="rounded-2xl bg-white/[0.07] px-4 py-3 text-sm text-zinc-200 ring-1 ring-white/15">
          Sem cartas. Pare numa casa <span className="font-bold text-amber-300">Carta</span> para comprar.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {player.hand.map((card) => (
            <li
              key={card.uid}
              className={cn(card.uid === lastDrawnUid && "animate-in fade-in zoom-in-90 duration-500")}
            >
              <button
                type="button"
                onClick={() => setOpenUid(card.uid)}
                aria-label={cardText(card.cardId, card.fused).name}
                className="relative block w-full rounded-xl text-left"
              >
                <CardView
                  cardId={card.cardId}
                  fused={card.fused}
                  surcharge={card.surcharge}
                  compact
                  dimmed={cardBlockReason(context, card) !== null}
                />
                {card.poisoned && (
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-lime-600 px-1.5 py-0.5 text-[8px] font-black tracking-wider whitespace-nowrap text-white uppercase">
                    Envenenada
                  </span>
                )}
                {card.risen && (
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-teal-500 px-1.5 py-0.5 text-[8px] font-black tracking-wider whitespace-nowrap text-white uppercase">
                    Vira pó
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <PhoneCardSheet
          card={open}
          reason={cardBlockReason(context, open)}
          targets={cardTargetsFor(context, open)}
          elements={open.cardId === "elementalExchange" ? exchangeElements(context) : []}
          bets={open.cardId === "roulette" ? rouletteBets(context) : []}
          onPlay={(choice) => play(open, choice)}
          onBreakScroll={
            open.scroll && onBreakScroll
              ? () => {
                  setOpenUid(null);
                  onBreakScroll(open.uid);
                }
              : null
          }
          onClose={() => setOpenUid(null)}
        >
          <GiftButtons
            gift={gift}
            card={open}
            player={player}
            players={players}
            onGiven={() => setOpenUid(null)}
            className={cn(PHONE.secondary, "text-emerald-200 disabled:opacity-40")}
          />
        </PhoneCardSheet>
      )}

      {stirring && (
        <div className="fixed inset-0 z-50">
          <BeastCardPicker
            card={stirring}
            table={table}
            playerId={player.id}
            onPick={(choice) => play(stirring, choice)}
            onCancel={() => setStirring(null)}
          />
        </div>
      )}
      {blessing && (
        <BlessingPicker
          title={cardText(blessing.cardId).name}
          count={CARD_CATALOG[blessing.cardId].blessingPicks ?? 2}
          onPick={(blessings) => play(blessing, { blessings })}
          onCancel={() => setBlessing(null)}
        />
      )}
      {clausing && (
        <ClausePicker
          title={cardText(clausing.card.cardId).name}
          subtitle="Escolha as cláusulas secretas da profecia."
          count={CARD_CATALOG[clausing.card.cardId].clauses ?? 2}
          onPick={(clauses) => play(clausing.card, { targetId: clausing.targetId, clauses })}
          onCancel={() => setClausing(null)}
        />
      )}
      {burning && (
        <div className="fixed inset-0 z-50 [&_ul.grid>li]:w-24">
          <CardChoicePicker
            title={cardText(burning.card.cardId, burning.card.fused).name}
            subtitle={
              CARD_CATALOG[burning.card.cardId].sacrifices === 1
                ? "Escolha a carta da mão que vai ser queimada para jogá-la."
                : `Escolha as ${CARD_CATALOG[burning.card.cardId].sacrifices} cartas da mão que vão ser queimadas para jogá-la.`
            }
            accent="amber"
            cards={player.hand.filter((held) => held.uid !== burning.card.uid)}
            max={CARD_CATALOG[burning.card.cardId].sacrifices ?? 1}
            required
            confirmLabel="Queimar e jogar"
            onPick={(sacrificeUids) => play(burning.card, { targetId: burning.targetId, sacrificeUids })}
            onCancel={() => setBurning(null)}
          />
        </div>
      )}
    </section>
  );
}
