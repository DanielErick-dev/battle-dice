import type { PointerEvent } from "react";
import { CARD_CATALOG, instanceCost, RARITY_LEVEL, type CardId } from "@/game/domain/cards/catalog";
import { cn } from "@/lib/utils";
import { CARD_PALETTE, CardArt } from "./CardArt";
import { cardBrief } from "./cardBrief";
import { cardText, EXCLUSIVE_LABEL, FUSED_LABEL, HELL_LABEL, RARITY_LABEL, RELIC_LABEL } from "./cardText";

/** The most orbs a card's cost is drawn with; a dearer card shows its number instead. */
const MAX_COST_ORBS = 4;

interface CardViewProps {
  cardId: CardId;
  /** A prophecy's stars on this copy (see instanceCost). */
  surcharge?: number;
  /** Three copies fused into one: its fused name and rules, in a fiery frame. */
  fused?: boolean;
  /** Greyed out (not enough energy, card already played…). */
  dimmed?: boolean;
  selected?: boolean;
  /** In focus: the whole rules text showing, growing taller than the card only if the text needs it. */
  expanded?: boolean;
  /** Small tile (phone hand): name, cost and art only; the rules text lives in the opened card. */
  compact?: boolean;
  /** Beside other expanded cards: room for a two-line name, so every picture and text starts on the same line. */
  inRow?: boolean;
  className?: string;
}

/** Every card above common gets a holographic foil that follows the pointer: strong on the rim, faint over the art. */
export function CardView({
  cardId,
  surcharge = 0,
  fused = false,
  dimmed = false,
  selected = false,
  expanded = false,
  compact = false,
  inRow = false,
  className,
}: CardViewProps) {
  const { rarity, relic, infernal, exclusive } = CARD_CATALOG[cardId];
  const stars = RARITY_LEVEL[rarity];
  const foiled = fused || rarity !== "common";
  const palette = CARD_PALETTE[cardId];
  const text = cardText(cardId, fused);
  const rules = expanded ? text.description : cardBrief(cardId, fused);
  // A long name takes a second line off the text.
  const filled = rules.length + (text.name.length > 17 ? 15 : 0);
  const wordy = !expanded && !compact && filled > 90;
  const cost = instanceCost({ cardId, surcharge });
  // A single long word can't wrap: it has to shrink to clear the cost orbs.
  const long = text.name.length > 12 || text.name.split(" ").some((word) => word.length > 9);

  return (
    <div
      data-rarity={fused ? "fused" : infernal ? "infernal" : relic ? "divine" : rarity}
      onPointerMove={trackPointer}
      onPointerLeave={resetPointer}
      className={cn(
        "game-card relative flex w-full flex-col overflow-hidden rounded-xl p-[3px] select-none",
        // In focus an invisible 5:7 spacer shares the grid cell, so the card keeps its shape and only grows for long text.
        expanded
          ? // One column pinned to the card's width: a tall text would otherwise widen it past the frame.
            "grid grid-cols-1 before:col-start-1 before:row-start-1 before:aspect-[5/7] before:w-full before:content-['']"
          : "aspect-[5/7]",
        // Still readable and in colour: a card you can't play now is only toned down, not greyed into the dark.
        dimmed && "brightness-[0.85] saturate-[0.75]",
        selected && "ring-2 ring-orange-400 ring-offset-2 ring-offset-black/60",
        className,
      )}
    >
      <div
        className="@container relative col-start-1 row-start-1 flex flex-1 flex-col overflow-hidden rounded-[9px] bg-zinc-950"
        // The card's own colours glow through its body, so a hand isn't a row of black slabs.
        style={{ backgroundImage: `linear-gradient(170deg, ${palette.from}55, #09090b 70%)` }}
      >
        <header
          className={cn(
            "flex gap-1 px-2 pt-1.5",
            compact ? "flex-col-reverse items-start" : "items-start justify-between",
            inRow && "min-h-[calc(16.5cqw+6px)]",
          )}
        >
          <span
            className={cn(
              "card-title line-clamp-2 leading-tight font-black text-amber-50 uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]",
              // Always two lines tall on the phone: one-line names would lift their art out of line with the rest.
              compact && "flex min-h-[2.5em] items-end",
              // The carved serif runs wide: long names shrink so most stay on one line.
              text.name.length > 17
                ? "text-[8px] tracking-normal"
                : long
                  ? "text-[9px] tracking-normal"
                  : "text-[11px]",
              // Lettering follows the card's own width, so a larger card reads larger.
              !compact &&
                (text.name.length > 17
                  ? "text-[max(8px,5.8cqw)]"
                  : long
                    ? "text-[max(9px,6.5cqw)]"
                    : "text-[max(11px,7.6cqw)]"),
              // A phone's narrow card: the longest words clear the cost orbs.
              !compact && (long ? "@max-[130px]:text-[7.5px]" : "@max-[130px]:text-[9px]"),
            )}
          >
            {text.name}
          </span>
          <span className="mt-0.5 flex shrink-0 items-center gap-0.5" aria-label={`Custa ${cost} de energia`}>
            {cost > MAX_COST_ORBS || surcharge !== 0 ? (
              // A cost too long for a row of orbs (Troca de Destinos) is one orb and its number.
              <>
                <span
                  className={cn(
                    "text-[10px] leading-none font-black",
                    surcharge > 0 ? "text-rose-300" : surcharge < 0 ? "text-lime-300" : "text-amber-200",
                  )}
                >
                  {cost}
                </span>
                <span className="energy-orb size-2.5 rounded-full @max-[130px]:size-2" />
              </>
            ) : (
              Array.from({ length: cost }, (_, i) => (
                <span key={i} className="energy-orb size-2.5 rounded-full @max-[130px]:size-2" />
              ))
            )}
          </span>
        </header>

        <div
          // Never squeezed by a long rules text: the text shrinks instead.
          className={cn(
            "card-art-frame relative mx-1.5 mt-1 shrink-0 overflow-hidden rounded-md",
            wordy ? "aspect-[10/5.6]" : cn("aspect-[10/7]", !compact && !expanded && "@max-[130px]:aspect-[10/5]"),
          )}
          style={{ background: `radial-gradient(circle at 50% 40%, ${palette.from}, ${palette.to})` }}
        >
          <CardArt cardId={cardId} />
          {foiled && <div className="card-foil card-foil-art pointer-events-none absolute inset-0" />}
          <CornerFlourishes />
        </div>

        <p
          className={cn(
            compact && "hidden",
            "card-rules mx-1.5 mt-1.5 min-h-0 flex-1 rounded-md px-1.5 py-1 font-medium text-zinc-200",
            expanded
              ? "text-[max(11px,6cqw)] leading-snug"
              : cn(
                  "overflow-hidden leading-tight",
                  filled > 60 ? "text-[max(8px,6.5cqw)]" : "text-[max(10px,7.4cqw)] @max-[130px]:text-[8.5px]",
                  "@max-[130px]:mt-1 @max-[130px]:py-0.5",
                ),
          )}
        >
          {rules}
        </p>
        {compact && <div className="flex-1" />}
        <footer className="flex items-center justify-between gap-1 px-2 py-1 text-[8px] font-bold tracking-[0.2em] text-zinc-200 uppercase">
          <span className="truncate">
            {fused
              ? FUSED_LABEL
              : relic
                ? infernal
                  ? HELL_LABEL
                  : RELIC_LABEL
                : exclusive
                  ? `${RARITY_LABEL[rarity]} · ${EXCLUSIVE_LABEL}`
                  : RARITY_LABEL[rarity]}
          </span>
          <span className="shrink-0 tracking-normal text-amber-300" aria-label={`Nível ${stars} de raridade`}>
            {"★".repeat(stars)}
          </span>
        </footer>

        {foiled && <div className="card-foil card-foil-rim pointer-events-none absolute inset-0 rounded-[inherit]" />}
        {fused && (
          <span className="absolute top-[38%] right-2 rounded-full bg-gradient-to-br from-amber-300 to-fuchsia-600 px-1.5 py-0.5 text-[9px] font-black text-white shadow-[0_0_10px_rgba(251,146,60,0.9)]">
            ×3
          </span>
        )}
        <div className="card-glare pointer-events-none absolute inset-0" />
      </div>
    </div>
  );
}

/** Gilded corner brackets over the art window, the same on every card. */
function CornerFlourishes() {
  return (
    <svg
      viewBox="0 0 100 70"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    >
      <g fill="none" stroke="#fde68a" strokeOpacity="0.75" strokeWidth="0.8" vectorEffect="non-scaling-stroke">
        <path d="M1.5 10 V1.5 H12 M4 6 L6 4" />
        <path d="M98.5 10 V1.5 H88 M96 6 L94 4" />
        <path d="M1.5 60 V68.5 H12 M4 64 L6 66" />
        <path d="M98.5 60 V68.5 H88 M96 64 L94 66" />
      </g>
    </svg>
  );
}

/** Feeds the pointer position (0–1) to the foil/tilt CSS through custom properties. */
function trackPointer(event: PointerEvent<HTMLDivElement>) {
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--mx", String((event.clientX - rect.left) / rect.width));
  card.style.setProperty("--my", String((event.clientY - rect.top) / rect.height));
  card.dataset.hover = "on";
}

function resetPointer(event: PointerEvent<HTMLDivElement>) {
  const card = event.currentTarget;
  card.style.removeProperty("--mx");
  card.style.removeProperty("--my");
  delete card.dataset.hover;
}
