"use client";

import {
  ArrowLeftRight,
  Globe,
  History,
  Layers,
  Lock,
  Play,
  Settings,
  ShoppingBag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ProfileBadge } from "@/features/account/ui/ProfileBadge";
import { formOf, hasFallenForm, parseCharacterList } from "@/features/characters";
import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { openSeats, useLevel } from "@/features/unlocks/unlocks";
import { preferences, usePreference } from "@/features/settings/preferences";
import { LazyCharacterStage as CharacterStage } from "../stage/LazyCharacterStage";
import { HAS_SERVER } from "@/lib/api/url";
import { FormToggle } from "./FormToggle";
import { MenuBackdrop } from "@/features/shared/ui/MenuShell";
import { loadSavedMatch, matchHref } from "@/features/shared/savedMatch";

/** Places to look around, as tiles in one row; without a link, not open yet. A new one goes here, not under Play. */
const PLACES: readonly { label: string; icon: LucideIcon; href?: string }[] = [
  { label: "Personagens", icon: Users, href: "/personagens" },
  { label: "Cartas", icon: Layers, href: "/cartas" },
  { label: "Loja", icon: ShoppingBag },
];

const SECONDARY_LINK =
  "flex h-12 items-center sm:flex-1 justify-center gap-2.5 rounded-2xl px-3 text-sm font-bold tracking-wider whitespace-nowrap uppercase ring-1 transition active:scale-[0.98]";

const TILE =
  "relative flex h-20 flex-col items-center justify-center gap-2 rounded-2xl text-xs font-bold tracking-wider";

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
      <div className="absolute top-4 right-4 z-20 flex items-center gap-3 sm:top-6 sm:right-6">
        {HAS_SERVER && <ProfileBadge compact />}
        <Link
          href="/configuracoes"
          aria-label="Configurações"
          title="Configurações"
          className="grid size-11 place-items-center rounded-full bg-black/40 text-zinc-200 ring-1 ring-white/15 transition hover:rotate-45 hover:bg-white/10 hover:text-white"
        >
          <Settings className="size-5" />
        </Link>
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-10 sm:px-10 md:grid-cols-[1fr_auto] xl:max-w-[100rem] xl:gap-16 2xl:px-20">
        <section className="flex flex-col gap-8">
          <div>
            <p className="text-xs font-bold tracking-[0.4em] text-amber-300/80 uppercase">Tabuleiro arcano</p>
            <h1 className="mt-3 text-5xl leading-none font-black tracking-[0.12em] uppercase drop-shadow-[0_0_30px_rgba(249,115,22,0.35)] sm:text-7xl 2xl:text-8xl">
              Battle <span className="block text-orange-500">Dice</span>
            </h1>
            <p className="mt-4 max-w-md text-sm text-zinc-300 sm:text-base">
              Role os dados, use suas cartas na hora certa e fuja das armadilhas até o fim do caminho.
            </p>
          </div>

          <nav aria-label="Menu principal" className="flex w-full max-w-md flex-col gap-3">
            <Link
              href="/jogar"
              className="group flex h-16 items-center justify-center gap-3 rounded-2xl bg-orange-700 text-xl font-black tracking-wider uppercase shadow-[0_10px_40px_rgba(234,88,12,0.45)] transition hover:bg-orange-600 active:scale-[0.98]"
            >
              <Play className="size-5 fill-current transition-transform group-hover:scale-110" />
              Jogar
            </Link>
            {(resumeHref || HAS_SERVER) && (
              <div className="flex flex-col gap-3 sm:flex-row">
                {resumeHref && (
                  <Link
                    href={resumeHref}
                    aria-label="Continuar partida"
                    className={`${SECONDARY_LINK} bg-white/10 text-white ring-orange-400/40 hover:bg-white/15`}
                  >
                    <History className="size-5" />
                    Continuar
                  </Link>
                )}
                {HAS_SERVER && (
                  <Link
                    href="/online"
                    className={`${SECONDARY_LINK} bg-white/5 text-zinc-200 ring-white/10 hover:bg-white/10 hover:text-white`}
                  >
                    <Globe className="size-5" />
                    Jogar online
                  </Link>
                )}
              </div>
            )}
            <ul className="mt-3 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
              {PLACES.map(({ label, icon: Icon, href }) => (
                <li key={label}>
                  {href ? (
                    <Link
                      href={href}
                      className={`${TILE} bg-white/5 text-zinc-200 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white`}
                    >
                      <Icon className="size-6 text-amber-300/90" />
                      {label}
                    </Link>
                  ) : (
                    <span title="Em breve" className={`${TILE} bg-white/[0.03] text-zinc-400 ring-1 ring-white/5`}>
                      <Icon className="size-6" />
                      {label}
                      <Lock aria-label="Em breve" className="absolute top-2 right-2 size-3.5" />
                    </span>
                  )}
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
            <p className="mt-1 text-xs font-bold tracking-wider text-violet-300 uppercase">
              {ABILITY_TEXT[character.ability].name}
            </p>
            {hasFallenForm(characterId) && <FormToggle fallen={fallen} onChange={setFallen} className="mt-3" />}
            <Link
              href="/jogar"
              className="mt-4 flex h-9 items-center gap-2 rounded-full bg-black/40 px-4 text-xs font-bold tracking-wider text-amber-300 uppercase ring-1 ring-amber-300/30 transition hover:bg-amber-300/15 hover:text-amber-200"
            >
              <ArrowLeftRight className="size-3.5" />
              Trocar personagem
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
