"use client";

import { isBlackedOut } from "@/game/domain/characters/alva/systems";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CardTable } from "@/game/domain/cards/blocker";
import type { CardChoice } from "@/game/domain/cards/choice";
import type { CardId } from "@/game/domain/cards/catalog";
import { fusibleInHand } from "@/game/domain/cards/fusion";
import type { CardInstance, Player } from "@/game/domain/types";
import { cn } from "@/lib/utils";
import { CardAction } from "./CardAction";
import { cardBlockReason, cardTargetsFor, exchangeElements } from "./cardBlockReason";
import { CardMarks } from "./CardMarks";
import { CardView } from "./CardView";
import { CorruptedCard } from "./CorruptedCard";
import { cardText } from "./cardText";
import { rouletteBets } from "./rouletteBets";
import { GiftButtons, type CardGift } from "./GiftButtons";
import { HandOffers } from "./HandOffers";
import { HandPickers, type PendingCard } from "./HandPickers";
import { HandStatus } from "./HandStatus";
import { canSacrificeEnergy } from "@/game/domain/cards/hand";
import { corruptedSlots, handOverlap, missingPick, needsChoiceToPlay } from "./handRules";

interface CardHandProps {
  /** The board and what covers its tiles (a portal under black fire or ice is no portal). */
  table: CardTable;
  player: Player;
  /** Everyone in the match: who each card can be aimed at comes from them (see cardTargets). */
  players: readonly Player[];
  /** It's this player's moment to act and they still have a card to play this turn. */
  canPlay: boolean;
  /** Cards the player may still play this turn (two on a Double Cast turn). */
  cardsLeft: number;
  lastDrawnUid: string | null;
  onPlay: (cardUid: string, choice: CardChoice) => void;
  /** The Grand Ball, its other picks made: where each opponent dances is picked on the board. */
  onDance: (cardUid: string, choice: CardChoice) => void;
  /** Fuses three plain copies of a card in hand into one (see fusion.ts); null when it isn't their moment. */
  onFuse: ((cardId: CardId) => void) | null;
  /** Gives up SACRIFICE_ENERGY for a card off the deck; null when it isn't their moment. */
  onSacrifice: (() => void) | null;
  /** Tears up one of the Sealed Scrolls in hand; null when it isn't their moment. */
  onBreakScroll?: ((cardUid: string) => void) | null;
  /** Handing a card to a teammate; null when it isn't their moment. */
  gift?: CardGift | null;
  /** Extra player status shown under the energy (the character's ability). */
  status?: ReactNode;
}

/** The first click pulls a card out, the second plays it, so a stray click never spends one. */
export function CardHand({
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
  status,
}: CardHandProps) {
  const canSacrifice = canSacrificeEnergy(player);
  const fusible = onFuse ? fusibleInHand(player.hand) : [];
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  /** The card under the pointer: it opens up to its full text, larger, pushing the ones below down. */
  const [hoveredUid, setHoveredUid] = useState<string | null>(null);
  const focusedUid = hoveredUid ?? selectedUid;
  const section = useRef<HTMLElement>(null);
  // A click anywhere off the hand puts the pulled-out card back.
  useEffect(() => {
    if (selectedUid === null) return;
    const away = (event: PointerEvent) => {
      if (!section.current?.contains(event.target as Node)) setSelectedUid(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [selectedUid]);
  /** A card that burns others to be played, waiting for the cards to burn (its target already picked, if any). */
  const [burning, setBurning] = useState<PendingCard | null>(null);
  /** A Scribe's card waiting on the prophecy clauses it writes (its target already picked, if any). */
  const [clausing, setClausing] = useState<PendingCard | null>(null);
  /** Seraph's Judgment waiting on the blessings it gives twice. */
  const [blessing, setBlessing] = useState<CardInstance | null>(null);
  /** One of Morwen's waiting on the beast it stirs or the shape she takes. */
  const [stirring, setStirring] = useState<CardInstance | null>(null);

  const playContext = { table, player, players, canPlay, cardsLeft };
  const blockedReason = (card: CardInstance) => cardBlockReason(playContext, card);
  const targetsFor = (card: CardInstance) => cardTargetsFor(playContext, card);

  const play = (card: CardInstance, choice: CardChoice = {}) => {
    setSelectedUid(null);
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
    // Burning others to play it: the cards to burn are picked first, on the same screen as an overfull hand's discard.
    if (missing === "sacrifices") {
      setBurning({ card, targetId: choice.targetId });
      return;
    }
    setBurning(null);
    // The Grand Ball's dance is picked on the board, tile by tile.
    if (missing === "dance") {
      onDance(card.uid, choice);
      return;
    }
    onPlay(card.uid, choice);
  };

  const click = (card: CardInstance) => {
    if (card.uid !== selectedUid) {
      setSelectedUid(card.uid);
      return;
    }
    if (blockedReason(card) || needsChoiceToPlay(card.cardId)) return;
    play(card);
  };

  const handLocked = isBlackedOut(player) || player.silencedTurns > 0;
  // Unidade Alva's Corrupted Cards show in the hand among the real ones, and count towards its overlap.
  const slots = corruptedSlots(player.hand.length, player.corrupted);
  const shown = player.hand.length + player.corrupted;
  const overlap = handOverlap(shown);
  const corruptedAt = (after: number) =>
    slots.flatMap((slot, index) =>
      slot === after
        ? [
            <li key={`corrupted${index}`} className={cn("relative w-28 sm:w-36", (after >= 0 || index > 0) && overlap)}>
              <CorruptedCard />
            </li>,
          ]
        : [],
    );

  return (
    <section ref={section} aria-label="Mão de cartas" className="flex flex-col items-end gap-2">
      <HandStatus
        deckCount={player.deck.length}
        handCount={player.hand.length}
        energy={player.energy}
        status={status}
        cardsLeft={cardsLeft}
        canPlay={canPlay}
      />

      <HandOffers
        onSacrifice={canSacrifice ? onSacrifice : null}
        emptyHand={player.hand.length === 0}
        fusible={fusible}
        onFuse={onFuse}
      />

      <HandPickers
        hand={player.hand}
        players={players}
        burning={burning}
        blessing={blessing}
        clausing={clausing}
        stirring={stirring}
        table={table}
        playerId={player.id}
        play={play}
        setBurning={setBurning}
        setBlessing={setBlessing}
        setClausing={setClausing}
        setStirring={setStirring}
      />

      <ul className="flex flex-col items-end">
        {player.hand.length === 0 && corruptedAt(-1)}
        {player.hand.map((card, index) => {
          const reason = blockedReason(card);
          const isSelected = card.uid === selectedUid;
          const isFocused = card.uid === focusedUid;
          // Right under the card in focus: no overlap, so its whole text shows.
          const belowFocused = index > 0 && player.hand[index - 1]?.uid === focusedUid;
          return [
            <li
              key={card.uid}
              className={cn(
                "relative transition-all duration-300",
                isFocused ? "w-36 sm:w-48" : "w-28 sm:w-36",
                belowFocused && "mt-2",
                index > 0 && !belowFocused && overlap,
                isSelected ? "z-20 -translate-x-6" : isFocused ? "z-10 -translate-x-3" : "",
                card.uid === lastDrawnUid && "animate-in slide-in-from-right-24 fade-in duration-500",
              )}
            >
              {/* Floating lives on its own element so it doesn't fight the hover/selection offsets. */}
              <div style={{ animation: `card-float 2.4s ease-in-out ${index * 0.4}s infinite alternate` }}>
                <button
                  type="button"
                  onClick={() => click(card)}
                  onPointerEnter={() => setHoveredUid(card.uid)}
                  onPointerLeave={() => setHoveredUid((current) => (current === card.uid ? null : current))}
                  aria-pressed={isSelected}
                  aria-label={
                    isSelected
                      ? `Usar ${cardText(card.cardId, card.fused).name}`
                      : cardText(card.cardId, card.fused).name
                  }
                  className="relative block w-full rounded-xl text-left focus-visible:outline-2 focus-visible:outline-orange-400"
                >
                  <CardView
                    cardId={card.cardId}
                    fused={card.fused}
                    surcharge={card.surcharge}
                    dimmed={reason !== null}
                    // Blacked out or silenced, the whole hand is dead for now: greyed right down, not just toned.
                    className={handLocked ? "brightness-[0.45] grayscale-[0.7]" : undefined}
                    selected={isSelected}
                    expanded={isFocused}
                  />
                  <CardMarks card={card} />
                </button>
              </div>
              {isSelected && (
                <CardAction
                  card={card}
                  reason={reason}
                  opponents={targetsFor(card)}
                  elements={card.cardId === "elementalExchange" ? exchangeElements(playContext) : []}
                  bets={card.cardId === "roulette" ? rouletteBets(playContext) : []}
                  onPlay={(choice) => play(card, choice)}
                  onBreakScroll={
                    card.scroll && onBreakScroll
                      ? () => {
                          setSelectedUid(null);
                          onBreakScroll(card.uid);
                        }
                      : null
                  }
                  energy={player.energy}
                  onClose={() => setSelectedUid(null)}
                >
                  <GiftButtons
                    gift={gift}
                    card={card}
                    player={player}
                    players={players}
                    onGiven={() => setSelectedUid(null)}
                    className="rounded-lg bg-emerald-800 px-3 py-2 text-xs font-black tracking-wider text-white uppercase transition hover:bg-emerald-700 active:scale-95 disabled:opacity-40"
                  />
                </CardAction>
              )}
            </li>,
            ...corruptedAt(index),
          ];
        })}
      </ul>
    </section>
  );
}
