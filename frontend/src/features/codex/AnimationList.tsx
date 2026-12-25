import { Play, Repeat } from "lucide-react";
import type { CharacterClip, ClipLengths } from "@/features/characters";
import { CHARACTER_CLIPS, CLIP_PLAYBACK } from "@/features/characters/core/clipPlayback";
import { cn } from "@/lib/utils";

const CLIP_LABEL: Readonly<Record<CharacterClip, string>> = {
  intro: "Entrada",
  showcase: "Pose do menu",
  idle: "Parado",
  run: "Correndo",
  cast: "Conjurando",
  float: "Flutuando",
  dash: "Investida",
  land: "Aterrissagem",
  shove: "Empurrão",
  knocked: "Derrubado",
  ouch: "Levando dano",
  limp: "Mancando",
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
  meditate: "Meditando",
  lotus: "Lótus",
  dance: "Dança",
  kiss: "Beijo",
  refuse: "Dedo dizendo não",
  victory: "Comemorando",
  defeat: "Tristeza",
  laugh: "Risada",
  wave: "Aceno",
};

interface AnimationListProps {
  /** The clips the character has, and how long each one is. */
  clips: ClipLengths;
  playing: CharacterClip | null;
  onPlay: (clip: CharacterClip) => void;
}

/** Every clip of a character, to watch on the stage without a match; the body alone, no effects. */
export function AnimationList({ clips, playing, onPlay }: AnimationListProps) {
  const had = CHARACTER_CLIPS.filter((clip) => clips[clip] !== undefined);
  if (had.length === 0) return <p className="text-sm text-zinc-400">Carregando as animações…</p>;
  return (
    <>
      <p className="text-sm text-zinc-300">
        Clique para ver no palco. Os efeitos de luz e magia só aparecem na partida.
      </p>
      <ul className="grid grid-cols-2 gap-2">
        {had.map((clip) => {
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
