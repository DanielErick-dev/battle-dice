import { Play, Repeat } from "lucide-react";
import { useState } from "react";
import type { CharacterClip, ClipLengths } from "@/features/characters";
import { CHARACTER_CLIPS, CLIP_PLAYBACK, SHARED_CLIPS } from "@/features/characters/core/clipPlayback";
import { cn } from "@/lib/utils";

const CLIP_LABEL: Readonly<Record<CharacterClip, string>> = {
  intro: "Entrada",
  showcase: "Pose do menu",
  idle: "Parado",
  run: "Correndo",
  cast: "Conjurando",
  dash: "Investida",
  land: "Aterrissagem",
  shove: "Empurrão",
  knocked: "Derrubado",
  ouch: "Levando dano",
  rest: "Sentado",
  sit: "Sentando",
  hop: "Salto",
  vault: "Mortal",
  brake: "Freando",
  guard: "Defesa",
  scoff: "Desdém",
  strike: "Golpe",
  punch: "Soco",
  fume: "Fúria",
  quake: "Terremoto",
  tide: "Onda",
  flare: "Labareda",
  gust: "Rajada",
  converge: "Convergência",
  dance: "Dança",
  kiss: "Beijo",
  refuse: "Dedo dizendo não",
  ignite: "Fogo negro",
  summon: "Invocando o Susanoo",
  signature: "Gesto próprio",
  victory: "Pulo da vitória",
  triumph: "Comemorando",
  defeat: "Tristeza",
  laugh: "Risada",
  wave: "Aceno",
  help: "Pedindo socorro",
  leap: "Pulo no portal",
  warm: "Mãos no fogo",
  chat: "Conversando",
  dragged: "Arrastado pelo lobo",
  getUp: "Levantando com dificuldade",
};

interface AnimationListProps {
  /** The clips the character has, and how long each one is. */
  clips: ClipLengths;
  playing: CharacterClip | null;
  onPlay: (clip: CharacterClip) => void;
}

const GROUPS = [
  { shared: false, label: "Só deste personagem" },
  { shared: true, label: "De todos" },
] as const;

/** Every clip of a character, to watch on the stage without a match; with its props and effects (see ActEffects). */
export function AnimationList({ clips, playing, onPlay }: AnimationListProps) {
  const [shared, setShared] = useState(false);
  const had = CHARACTER_CLIPS.filter((clip) => clips[clip] !== undefined);
  if (had.length === 0) return <p className="text-sm text-zinc-400">Carregando as animações…</p>;
  return (
    <>
      <div role="group" aria-label="Quais animações" className="grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1">
        {GROUPS.map((group) => (
          <button
            key={group.label}
            type="button"
            aria-pressed={shared === group.shared}
            onClick={() => setShared(group.shared)}
            className={cn(
              "rounded-lg py-2 text-sm font-bold transition",
              shared === group.shared ? "bg-white/15 text-white" : "text-zinc-300 hover:text-white",
            )}
          >
            {group.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-zinc-300">
        Clique para ver no palco, com as armas, os objetos e as magias da partida.
      </p>
      <ul className="grid grid-cols-2 gap-2">
        {had
          .filter((clip) => SHARED_CLIPS.has(clip) === shared)
          .map((clip) => {
            const Icon = CLIP_PLAYBACK[clip].once ? Play : Repeat;
            return (
              <li key={clip}>
                <button
                  type="button"
                  onClick={() => onPlay(clip)}
                  aria-pressed={clip === playing}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold ring-1 transition",
                    clip === playing
                      ? "bg-orange-700 text-white ring-orange-400/60"
                      : "bg-white/[0.04] text-zinc-200 ring-white/10 hover:bg-white/10",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{CLIP_LABEL[clip]}</span>
                  <span className="font-mono text-xs font-normal opacity-80">{clips[clip]?.toFixed(1)} s</span>
                </button>
              </li>
            );
          })}
      </ul>
    </>
  );
}
