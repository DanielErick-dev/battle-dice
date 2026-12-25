"use client";

import { Lock } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { abilityCycle } from "@/game/domain/abilities/charge";
import { isPassive, type AbilityId } from "@/game/domain/abilities/ability";
import { CARD_CATALOG } from "@/game/domain/cards/catalog";
import {
  CHARACTER_IDS,
  CHARACTERS,
  isCharacterId,
  type CharacterDefinition,
  type CharacterId,
  type ClipLengths,
} from "@/features/characters";
import type { Act } from "@/features/characters/core/playAct";
import { CHARACTER_GUIDES } from "@/features/characters/guide";
import { CardView } from "@/features/match/ui/cards/CardView";
import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { lockedUntil, useLevel } from "@/features/unlocks/unlocks";
import { cn } from "@/lib/utils";
import { LazyCharacterStage as CharacterStage } from "@/features/menu/stage/LazyCharacterStage";
import { MenuPage } from "@/features/menu/ui/MenuShell";
import { AnimationList } from "./AnimationList";

type Tab = "style" | "ability" | "cards" | "tips" | "clips";

const TABS: readonly { id: Tab; label: string }[] = [
  { id: "style", label: "Estilo" },
  { id: "ability", label: "Habilidade" },
  { id: "cards", label: "Cartas" },
  { id: "tips", label: "Dicas" },
  { id: "clips", label: "Animações" },
];

/** Every character up close: their stage, how they play, their ability, their own cards and tips. */
export function CharactersScreen({ initial }: { initial?: string }) {
  const [selected, setSelected] = useState<CharacterId>(initial && isCharacterId(initial) ? initial : "zephyr");
  const [tab, setTab] = useState<Tab>("style");
  /** Seraphiel's second form, the Fallen Angel: its own ability and deck. */
  const [fallenForm, setFallenForm] = useState(false);
  const character: CharacterDefinition = CHARACTERS[selected];
  /** The clip picked on the Animations tab; gone with the character. */
  const [act, setAct] = useState<Act | null>(null);
  /** Never starts over: the stage tells one ask from another by its id, across characters too. */
  const asked = useRef(0);
  const [clips, setClips] = useState<ClipLengths>({});
  const onClips = useCallback((lengths: ClipLengths) => setClips(lengths), []);
  const onActEnd = useCallback((id: number) => setAct((last) => (last?.id === id ? null : last)), []);
  const level = useLevel();
  const opensAt = lockedUntil(selected, level);
  const guide = CHARACTER_GUIDES[selected];
  const hasFallenForm = character.fallenAbility !== undefined;
  const shownAbility: AbilityId = (fallenForm && character.fallenAbility) || character.ability;
  const ability = ABILITY_TEXT[shownAbility];
  const ownCards = Object.values(CARD_CATALOG).filter((card) => card.exclusive === shownAbility);

  return (
    <MenuPage title="Personagens" subtitle="Conheça cada um antes de escolher." wide>
      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)_minmax(0,32rem)]">
        <ul
          aria-label="Personagens"
          className="flex gap-2 overflow-x-auto pb-2 hud-scroll lg:max-h-[72dvh] lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:pr-2 lg:pb-0 lg:[mask-image:linear-gradient(to_bottom,transparent,black_1.5rem,black_calc(100%-2.5rem),transparent)] lg:py-3"
        >
          {CHARACTER_IDS.map((id) => (
            <li key={id} className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelected(id);
                  setAct(null);
                  setClips({});
                  setFallenForm(false);
                }}
                aria-pressed={id === selected}
                className={cn(
                  "flex w-44 items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-1 transition lg:w-full",
                  id === selected ? "bg-white/12 ring-white/30" : "bg-white/[0.03] ring-white/5 hover:bg-white/[0.07]",
                )}
              >
                <span
                  aria-hidden
                  className="h-8 w-1 shrink-0 rounded-full"
                  style={{ background: CHARACTERS[id].color, opacity: id === selected ? 1 : 0.5 }}
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-black tracking-wide">{CHARACTERS[id].name}</span>
                  <span className="block truncate text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                    {CHARACTER_GUIDES[id].role}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="flex flex-col items-center">
          <CharacterStage
            characterId={selected}
            act={act}
            calm={tab === "clips"}
            onActEnd={onActEnd}
            onClips={onClips}
            className="h-80 w-72 sm:h-[28rem] sm:w-96 xl:h-[36rem] xl:w-[32rem] 2xl:h-[42rem] 2xl:w-[38rem]"
          />
          <p className="relative z-10 mt-20 text-2xl font-black tracking-[0.2em] uppercase xl:mt-28 2xl:mt-36">
            {character.name}
          </p>
          <p className="relative z-10 text-xs font-semibold tracking-widest text-zinc-400 uppercase">
            {character.epithet}
          </p>
          {opensAt !== null && (
            <p className="relative z-10 mt-2 flex items-center gap-1.5 text-xs font-bold text-amber-200">
              <Lock className="size-3.5" /> Abre no nível {opensAt} do Organizador (agora: {level})
            </p>
          )}
          <p
            className="relative z-10 mt-1 text-[11px] font-bold tracking-wider uppercase"
            style={{ color: character.color }}
          >
            {guide.role}
          </p>
        </div>

        <section aria-label={`Sobre ${character.name}`} className="hud-panel flex flex-col gap-4 self-start p-5">
          <div role="tablist" className="flex flex-wrap gap-1 rounded-xl bg-black/30 p-1">
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`codex-tab-${id}`}
                aria-controls="codex-tabpanel"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "flex-1 rounded-lg px-2 py-1.5 text-[11px] font-black tracking-wider uppercase transition",
                  tab === id ? "bg-white/15 text-white" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div role="tabpanel" id="codex-tabpanel" aria-labelledby={`codex-tab-${tab}`} className="flex flex-col gap-4">
            {hasFallenForm && (tab === "ability" || tab === "cards") && (
              <div role="group" aria-label="Forma" className="grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1">
                {[
                  { fallen: false, label: "Anjo de Luz" },
                  { fallen: true, label: "Anjo Caído" },
                ].map(({ fallen, label }) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={fallenForm === fallen}
                    onClick={() => setFallenForm(fallen)}
                    className={cn(
                      "rounded-lg py-1.5 text-[11px] font-black tracking-wider uppercase transition",
                      fallenForm === fallen
                        ? fallen
                          ? "bg-red-700/60 text-white"
                          : "bg-amber-300/30 text-white"
                        : "text-zinc-400 hover:text-zinc-200",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {tab === "style" && <p className="text-sm leading-relaxed text-zinc-200">{guide.style}</p>}

            {tab === "ability" && (
              <div className="flex flex-col gap-2">
                <p className="text-base font-black tracking-wide text-violet-200 uppercase">{ability.name}</p>
                <p className="text-[11px] font-bold tracking-widest text-zinc-400 uppercase">
                  {isPassive(shownAbility) ? "Passiva" : `Carga ${abilityCycle(shownAbility)} turnos`}
                </p>
                <p className="text-sm leading-relaxed text-zinc-200">{ability.description}</p>
                {hasFallenForm && (
                  <p className="text-xs leading-relaxed text-zinc-400">
                    {fallenForm
                      ? "Ao pisar no Inferno, o Seraphiel cai para sempre: as cartas de luz queimam e as 5 cartas caídas entram no baralho."
                      : "Se pisar no Inferno, cai para sempre e vira o Anjo Caído (veja a outra forma)."}
                  </p>
                )}
              </div>
            )}

            {tab === "cards" &&
              (ownCards.length === 0 ? (
                <p className="text-sm text-zinc-400">Ainda sem cartas exclusivas.</p>
              ) : (
                <ul className="grid grid-cols-2 gap-4">
                  {ownCards.map((card) => (
                    <li key={card.id} className="flex flex-col gap-1.5">
                      <CardView cardId={card.id} expanded inRow className="flex-1" />
                    </li>
                  ))}
                </ul>
              ))}

            {tab === "clips" && (
              <AnimationList
                clips={clips}
                playing={act?.clip ?? null}
                onPlay={(clip) => setAct({ id: ++asked.current, clip })}
              />
            )}

            {tab === "tips" && (
              <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-zinc-200">
                {guide.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </MenuPage>
  );
}
