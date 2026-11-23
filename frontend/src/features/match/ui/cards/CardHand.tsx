"use client";

import { isBlackedOut } from "@/game/domain/characters/alva/systems";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { CardTable } from "@/game/domain/cards/blocker";
import type { CardChoice } from "@/game/domain/cards/choice";
import { CARD_CATALOG, instanceCost, type CardId } from "@/game/domain/cards/catalog";
import { SCROLL_BREAK_ENERGY } from "@/game/domain/characters/scribe/contract";
import { HIDDEN } from "@/game/domain/core/hidden";
import type { Clause } from "@/game/domain/characters/scribe/types";
import { HAND_LIMIT, SACRIFICE_ENERGY } from "@/game/domain/cards/hand";
import { DICE_SIDES } from "@/game/domain/core/dice";
import { FUSION_COPIES, fusibleInHand } from "@/game/domain/cards/fusion";
import type { CardInstance, Element, Player } from "@/game/domain/types";
import { cn } from "@/lib/utils";
import { CardBack } from "./CardBack";
import { cardBlockReason, cardTargetsFor, exchangeElements } from "./cardBlockReason";
import { ELEMENT_NAME } from "../hud/effectCopy/tenzai";
import { CardChoicePicker } from "./CardChoicePicker";
import { ClausePicker } from "./ClausePicker";
import { BlessingPicker } from "./BlessingPicker";
import { CardView } from "./CardView";
import { CorruptedCard, corruptedSlots } from "./CorruptedCard";
import { CARD_TEXT, cardText } from "./cardText";
import { EnergyMeter } from "./EnergyMeter";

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
  /** Fuses three plain copies of a card in hand into one (see fusion.ts); null when it isn't their moment. */
  onFuse: ((cardId: CardId) => void) | null;
  /** Gives up SACRIFICE_ENERGY for a card off the deck; null when it isn't their moment. */
  onSacrifice: (() => void) | null;
  /** Tears up one of the Sealed Scrolls in hand; null when it isn't their moment. */
  onBreakScroll?: ((cardUid: string) => void) | null;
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
  onFuse,
  onSacrifice,
  onBreakScroll = null,
  status,
}: CardHandProps) {
  const canSacrifice =
    onSacrifice !== null &&
    player.energy >= SACRIFICE_ENERGY &&
    player.hand.length < HAND_LIMIT &&
    player.deck.length + player.discard.length > 0;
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
  const [burning, setBurning] = useState<{ card: CardInstance; targetId?: string } | null>(null);
  /** A Scribe's card waiting on the prophecy clauses it writes (its target already picked, if any). */
  const [clausing, setClausing] = useState<{ card: CardInstance; targetId?: string } | null>(null);
  /** Seraph's Judgment waiting on the blessings it gives twice. */
  const [blessing, setBlessing] = useState<CardInstance | null>(null);

  const playContext = { table, player, players, canPlay, cardsLeft };
  const blockedReason = (card: CardInstance) => cardBlockReason(playContext, card);
  const targetsFor = (card: CardInstance) => cardTargetsFor(playContext, card);

  const play = (card: CardInstance, choice: CardChoice = {}) => {
    setSelectedUid(null);
    if (CARD_CATALOG[card.cardId].blessingPicks && !choice.blessings) {
      setBlessing(card);
      return;
    }
    setBlessing(null);
    const clauses = CARD_CATALOG[card.cardId].clauses;
    if (clauses && !choice.clauses) {
      setClausing({ card, targetId: choice.targetId });
      return;
    }
    setClausing(null);
    // Burning others to play it: the cards to burn are picked first, on the same screen as an overfull hand's discard.
    if (CARD_CATALOG[card.cardId].sacrifices && !choice.sacrificeUids) {
      setBurning({ card, targetId: choice.targetId });
      return;
    }
    setBurning(null);
    onPlay(card.uid, choice);
  };

  const click = (card: CardInstance) => {
    if (card.uid !== selectedUid) {
      setSelectedUid(card.uid);
      return;
    }
    const { needsValue, targetsOpponent } = CARD_CATALOG[card.cardId];
    if (blockedReason(card) || needsValue || targetsOpponent || card.cardId === "elementalExchange") return;
    play(card);
  };

  const handLocked = isBlackedOut(player) || player.silencedTurns > 0;
  // Unidade Alva's Corrupted Cards show in the hand among the real ones, and count towards its overlap.
  const slots = corruptedSlots(player.hand.length, player.corrupted);
  const shown = player.hand.length + player.corrupted;
  // A fuller hand overlaps more so a full hand (eight) still fits on screen.
  const overlap =
    shown > 6
      ? "-mt-28 sm:-mt-[9.6rem]"
      : shown > 4
        ? "-mt-24 sm:-mt-[8.5rem]"
        : shown > 3
          ? "-mt-24 sm:-mt-32"
          : "-mt-16 sm:-mt-20";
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
      <div className="flex items-center gap-2">
        <DeckPile count={player.deck.length} />
        <div
          className="hud-panel flex flex-col items-end gap-1.5 px-3 py-2"
          title={`Você pode guardar até ${HAND_LIMIT} cartas. Use uma por turno, antes de rolar o dado.`}
        >
          <span className="text-[10px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
            Mão {player.hand.length}/{HAND_LIMIT}
          </span>
          <EnergyMeter energy={player.energy} />
          {status}
          {cardsLeft > 1 && canPlay && (
            <span className="text-[10px] font-black tracking-wider text-violet-200 uppercase">
              {cardsLeft} cartas neste turno
            </span>
          )}
        </div>
      </div>

      {canSacrifice && (
        <button
          type="button"
          onClick={() => onSacrifice?.()}
          title={`Gaste ${SACRIFICE_ENERGY} de energia para comprar uma carta do seu baralho.`}
          className="hud-panel px-3 py-1.5 text-[10px] font-black tracking-wider text-amber-200 uppercase transition hover:brightness-125 active:scale-95"
        >
          Sacrificar {SACRIFICE_ENERGY} de energia → 1 carta
        </button>
      )}

      {player.hand.length === 0 && (
        <p className="hud-panel max-w-40 px-3 py-2 text-right text-[11px] text-zinc-400">
          Pare numa casa <span className="font-bold text-amber-300">Carta</span> para comprar.
        </p>
      )}

      {/* Three of a kind: they can fuse into one far stronger card, free and on top of the turn's card. */}
      {fusible.map((cardId) => (
        <button
          key={cardId}
          type="button"
          onClick={() => onFuse?.(cardId)}
          title={`${FUSION_COPIES} ${CARD_TEXT[cardId].name} viram 1 ${cardText(cardId, true).name}: ${cardText(cardId, true).description}`}
          className="animate-in fade-in slide-in-from-right-4 rounded-xl bg-gradient-to-r from-amber-500 via-orange-600 to-fuchsia-600 px-3 py-2 text-[11px] font-black tracking-wider text-white uppercase shadow-[0_0_16px_rgba(249,115,22,0.6)] transition hover:brightness-110 active:scale-95"
        >
          Fundir {FUSION_COPIES}× {CARD_TEXT[cardId].name} → {cardText(cardId, true).name}
        </button>
      ))}

      {burning &&
        createPortal(
          <div className="fixed inset-0 z-50">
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
          </div>,
          document.body,
        )}

      {blessing &&
        createPortal(
          <BlessingPicker
            title={cardText(blessing.cardId).name}
            count={CARD_CATALOG[blessing.cardId].blessingPicks ?? 2}
            onPick={(blessings) => play(blessing, { blessings })}
            onCancel={() => setBlessing(null)}
          />,
          document.body,
        )}
      {clausing &&
        createPortal(
          <ClausePicker
            title={cardText(clausing.card.cardId).name}
            subtitle="Escolha as cláusulas secretas da profecia."
            count={CARD_CATALOG[clausing.card.cardId].clauses ?? 2}
            taken={clausing.targetId ? clausesOn(players, clausing.targetId) : []}
            onPick={(clauses) => play(clausing.card, { targetId: clausing.targetId, clauses })}
            onCancel={() => setClausing(null)}
          />,
          document.body,
        )}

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
                  {card.poisoned && (
                    <span
                      title="Envenenada: jogada, o efeito vira contra você"
                      className="pointer-events-none absolute inset-0 rounded-xl shadow-[0_0_18px_4px_rgba(132,204,22,0.55)] ring-2 ring-lime-400/80"
                    >
                      <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-lime-600 px-2 py-0.5 text-[9px] font-black tracking-wider whitespace-nowrap text-white uppercase shadow">
                        Envenenada
                      </span>
                    </span>
                  )}
                  {/* Brought back by Resurrection: a ghostly teal glow, and a warning it won't come back again. */}
                  {card.risen && (
                    <span
                      title="Ressuscitada: vira pó quando sair da mão"
                      className="pointer-events-none absolute inset-0 rounded-xl shadow-[0_0_18px_4px_rgba(45,212,191,0.55)] ring-2 ring-teal-300/80"
                    >
                      <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-teal-500 px-2 py-0.5 text-[9px] font-black tracking-wider whitespace-nowrap text-white uppercase shadow">
                        Vira pó
                      </span>
                    </span>
                  )}
                </button>
              </div>
              {isSelected && (
                <CardAction
                  card={card}
                  reason={reason}
                  opponents={targetsFor(card)}
                  elements={card.cardId === "elementalExchange" ? exchangeElements(playContext) : []}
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
                />
              )}
            </li>,
            ...corruptedAt(index),
          ];
        })}
      </ul>
    </section>
  );
}

interface CardActionProps {
  card: CardInstance;
  reason: string | null;
  opponents: readonly Player[];
  /** The Elemental Exchange: what it may turn into. */
  elements: readonly Element[];
  onPlay: (choice: CardChoice) => void;
  /** A Sealed Scroll: tears it up; null when it isn't the player's moment. */
  onBreakScroll: (() => void) | null;
  energy: number;
  onClose: () => void;
}

/**
 * Beside the pulled-out card, where it stays in view: why it can't be played, the choice it
 * needs, or a reminder that a second click plays it.
 */
function CardAction({ card, reason, opponents, elements, onPlay, onBreakScroll, energy, onClose }: CardActionProps) {
  const definition = CARD_CATALOG[card.cardId];
  const button =
    "rounded-lg bg-orange-600 px-3 py-2 text-xs font-black tracking-wider text-white uppercase transition hover:bg-orange-500 active:scale-95";

  return (
    <div className="hud-panel animate-in fade-in slide-in-from-right-4 absolute top-6 right-full z-30 mr-3 flex w-52 flex-col gap-2 p-3 duration-200">
      <button
        type="button"
        onClick={onClose}
        aria-label="Guardar a carta"
        className="absolute top-1 right-2 text-sm text-zinc-500 hover:text-zinc-200"
      >
        ×
      </button>
      {card.scroll ? (
        <>
          <p className="pr-3 text-[11px] text-zinc-300">
            Um dos dois é falso. Rasgar custa {SCROLL_BREAK_ENERGY} de energia.
          </p>
          <button
            type="button"
            disabled={!onBreakScroll || energy < SCROLL_BREAK_ENERGY}
            onClick={() => onBreakScroll?.()}
            className={cn(button, "bg-lime-700 hover:bg-lime-600 disabled:opacity-40")}
          >
            Rasgar · {SCROLL_BREAK_ENERGY} de energia
          </button>
        </>
      ) : reason ? (
        <p className="pr-3 text-xs font-semibold text-zinc-300">{reason}</p>
      ) : elements.length > 0 ? (
        <>
          <p className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">Vira qual elemento?</p>
          {elements.map((element) => (
            <button key={element} type="button" onClick={() => onPlay({ element })} className={button}>
              {ELEMENT_NAME[element]} dobrado
            </button>
          ))}
        </>
      ) : definition.needsValue ? (
        <>
          <p className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">Escolha o valor</p>
          <div className="grid grid-cols-6 gap-1">
            {Array.from({ length: DICE_SIDES }, (_, i) => i + 1).map((value) => (
              <button key={value} type="button" onClick={() => onPlay({ value })} className={cn(button, "px-0")}>
                {value}
              </button>
            ))}
          </div>
        </>
      ) : definition.targetsOpponent ? (
        <>
          <p className="text-[11px] font-bold tracking-wider text-zinc-300 uppercase">Escolha o alvo</p>
          {opponents.map((opponent) => (
            <button
              key={opponent.id}
              type="button"
              onClick={() => onPlay({ targetId: opponent.id })}
              className={button}
            >
              {opponent.name}
            </button>
          ))}
        </>
      ) : (
        <>
          <p className="pr-3 text-[11px] text-zinc-300">Clique na carta de novo para usar, ou aqui:</p>
          <button type="button" onClick={() => onPlay({})} className={button}>
            Usar · {instanceCost(card)} de energia
          </button>
        </>
      )}
    </div>
  );
}

/** The player's deck, face down, with how many cards are left to draw. */
function DeckPile({ count }: { count: number }) {
  const layers = Math.min(3, count);
  return (
    <div
      className="relative w-12 sm:w-14"
      title={`Baralho: ${count} cartas para comprar`}
      aria-label={`Baralho com ${count} cartas`}
    >
      {count === 0 ? (
        <div className="aspect-[5/7] w-full rounded-xl border-2 border-dashed border-white/20" />
      ) : (
        Array.from({ length: layers }, (_, i) => (
          // Stacked a little up and to the left, the top card drawn last.
          <div key={i} className={cn(i > 0 && "absolute inset-0")} style={{ translate: `${-i * 2}px ${-i * 2}px` }}>
            <CardBack className="shadow-lg" />
          </div>
        ))
      )}
      <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200 ring-1 ring-amber-300/40">
        {count}
      </span>
    </div>
  );
}

/** The clauses already on `targetId`'s prophecy that this screen can read (its writer's). */
function clausesOn(players: readonly Player[], targetId: string): Clause[] {
  const prophecy = players.find((player) => player.id === targetId)?.prophecy;
  return (prophecy?.clauses ?? []).filter((clause): clause is Clause => clause !== HIDDEN);
}
