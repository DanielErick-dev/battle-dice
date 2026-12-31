"use client";

import { Globe, History, Layers, Lock, Play, Settings, ShoppingBag, Users, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formOf, hasFallenForm, parseCharacterList } from "@/features/characters";
import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { openSeats, useLevel } from "@/features/unlocks/unlocks";
import { preferences, usePreference } from "@/features/settings/preferences";
import { LazyCharacterStage as CharacterStage } from "../stage/LazyCharacterStage";
import { HAS_SERVER } from "@/lib/api/url";
import { FormToggle } from "./FormToggle";
import { MenuBackdrop } from "@/features/shared/ui/MenuShell";
import { loadSavedMatch, matchHref } from "@/features/shared/savedMatch";

/** Shown so the menu hints at where the game is going. */
const COMING_SOON: readonly { label: string; icon: LucideIcon }[] = [{ label: "Loja", icon: ShoppingBag }];

const SECONDARY_LINK =
  "grid h-12 grid-cols-[5.5rem_1fr_5.5rem] items-center rounded-2xl bg-white/5 text-sm font-bold tracking-wider text-zinc-200 uppercase ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white";

/** Main menu: start a match, open the settings, and a peek at the chosen character. */
export function HomeScreen() {
  const [characterId] = openSeats(parseCharacterList(usePreference(preferences.players)), useLevel());
  const [fallen, setFallen] = useState(false);
  const character = formOf(characterId, fallen);
  // Read after mounting: the server has no saved match, so the first render must match it.
  const [resumeHref, setResumeHref] = useState<string | null>(null);
  useEffect(() => {
    const saved = loadSavedMatch();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists after hydration
    setResumeHref(saved ? matchHref(saved.setup, { resume: true }) : null);
  }, []);

  return (
    <main className="relative flex min-h-dvh w-full items-center overflow-hidden bg-[#05060b] text-white">
      <MenuBackdrop />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-10 sm:px-10 md:grid-cols-[1fr_auto] xl:max-w-[100rem] xl:gap-16 2xl:px-20">
        <section className="flex flex-col gap-8">
          <div>
            <p className="text-xs font-bold tracking-[0.4em] text-amber-300/80 uppercase">Tabuleiro arcano</p>
            <h1 className="mt-3 text-5xl leading-none font-black tracking-[0.12em] uppercase drop-shadow-[0_0_30px_rgba(249,115,22,0.35)] sm:text-7xl 2xl:text-8xl">
              Battle <span className="text-orange-500">Dice</span>
            </h1>
            <p className="mt-4 max-w-md text-sm text-zinc-300 sm:text-base">
              Role os dados, use suas cartas na hora certa e fuja das armadilhas até o fim do caminho.
            </p>
          </div>

          <nav aria-label="Menu principal" className="flex w-full max-w-sm flex-col gap-3">
            <Link
              href="/jogar"
              className="group grid h-14 grid-cols-[5.5rem_1fr_5.5rem] items-center rounded-2xl bg-orange-700 text-lg font-black tracking-wider uppercase shadow-[0_10px_40px_rgba(234,88,12,0.45)] transition hover:bg-orange-600 active:scale-[0.98]"
            >
              <Play className="size-5 justify-self-end fill-current transition-transform group-hover:scale-110" />
              <span className="text-center">Jogar</span>
            </Link>
            {resumeHref && (
              <Link
                href={resumeHref}
                className="grid h-12 grid-cols-[5.5rem_1fr_5.5rem] items-center rounded-2xl bg-white/10 text-sm font-bold tracking-wider text-white uppercase ring-1 ring-orange-400/40 transition hover:bg-white/15"
              >
                <History className="size-5 justify-self-end" />
                <span className="text-center">Continuar partida</span>
              </Link>
            )}
            {HAS_SERVER && (
              <Link href="/online" className={SECONDARY_LINK}>
                <Globe className="size-5 justify-self-end" />
                <span className="text-center">Jogar online</span>
              </Link>
            )}
            <Link href="/configuracoes" className={SECONDARY_LINK}>
              <Settings className="size-5 justify-self-end" />
              <span className="text-center">Configurações</span>
            </Link>
            <Link href="/personagens" className={SECONDARY_LINK}>
              <Users className="size-5 justify-self-end" />
              <span className="text-center">Personagens</span>
            </Link>
            <Link href="/cartas" className={SECONDARY_LINK}>
              <Layers className="size-5 justify-self-end" />
              <span className="text-center">Cartas</span>
            </Link>

            <ul className="grid gap-3">
              {COMING_SOON.map(({ label, icon: Icon }) => (
                <li
                  key={label}
                  title="Em breve"
                  className="grid h-12 grid-cols-[5.5rem_1fr_5.5rem] items-center rounded-2xl bg-white/[0.03] text-sm font-bold tracking-wider text-zinc-400 uppercase ring-1 ring-white/5"
                >
                  <Icon className="size-5 justify-self-end" />
                  <span className="text-center">{label}</span>
                  <span className="flex items-center gap-1 text-xs font-semibold tracking-normal normal-case">
                    <Lock className="size-3" /> Em breve
                  </span>
                </li>
              ))}
            </ul>
          </nav>
        </section>

        <aside aria-label="Personagem escolhido" className="relative flex flex-col items-center justify-self-center">
          {/* On wide screens it grows with the window, always 5:6 (the camera frames by height) and within the screen's height. */}
          <CharacterStage
            characterId={characterId}
            fallen={fallen}
            className="h-80 w-72 sm:h-96 sm:w-80 lg:aspect-[5/6] lg:h-auto lg:w-[min(40vw,calc(66dvh*5/6))]"
          />
          {/* The stage draws past its box: the words sit well below it, clear of a habitat's floor. */}
          <div className="relative z-10 flex flex-col items-center [text-shadow:0_2px_8px_rgba(0,0,0,0.9)]">
            <p className="mt-20 text-center text-2xl font-black tracking-[0.2em] uppercase">{character.name}</p>
            <p className="text-xs font-semibold tracking-widest text-zinc-400 uppercase">{character.epithet}</p>
            <p className="mt-1 text-xs font-bold tracking-wider text-violet-300 uppercase">
              {ABILITY_TEXT[character.ability].name}
            </p>
            {hasFallenForm(characterId) && <FormToggle fallen={fallen} onChange={setFallen} className="mt-3" />}
            <Link
              href="/jogar"
              className="mt-2 text-xs font-bold tracking-wider text-amber-300/90 uppercase hover:text-amber-200"
            >
              Trocar personagem
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
