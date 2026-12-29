import { ArrowLeft, Flag, Maximize, Minimize, Music, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ConfirmLeave, LEAVE_ACTION } from "@/features/shared/ui/ConfirmLeave";
import { cn } from "@/lib/utils";
import type { BoardPreset } from "@/features/shared/presets/boards";
import type { GameAudio } from "../../hooks/useGameAudio";

/** Resigning from this screen: what it does to the match, and the act itself. */
export interface GiveUp {
  note: string;
  run: () => void;
}

interface MatchTitleBarProps {
  preset: BoardPreset;
  /** Asked before leaving (what happens to the match); null leaves at once. */
  leaveNote: string | null;
  /** Null where nobody can give up (a replay, the TV, a finished match). */
  giveUp: GiveUp | null;
  audio: GameAudio;
  fullscreen: boolean;
  toggleFullscreen: () => void;
  /** Every animation at 2× (see usePlaybackPace). */
  doubleSpeed: boolean;
  toggleSpeed: () => void;
}

/** The way back to the menu, the board's name and the speed, sound and screen switches. */
export function MatchTitleBar({
  preset,
  leaveNote,
  giveUp,
  audio,
  fullscreen,
  toggleFullscreen,
  doubleSpeed,
  toggleSpeed,
}: MatchTitleBarProps) {
  const [leaving, setLeaving] = useState(false);
  const [resigning, setResigning] = useState(false);
  const { muted, toggleMuted, musicOn, toggleMusic } = audio;
  return (
    <div className="hud-panel pointer-events-auto flex flex-col gap-3 px-2 py-1.5 sm:px-4 sm:py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label="Voltar ao menu"
            title="Voltar ao menu"
            onClick={(event) => {
              if (leaveNote === null) return;
              event.preventDefault();
              setLeaving(true);
            }}
            className="grid size-9 place-items-center rounded-lg text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="size-5" />
          </Link>
          {leaving && leaveNote !== null && (
            <ConfirmLeave note={leaveNote} onStay={() => setLeaving(false)}>
              <Link href="/" className={LEAVE_ACTION}>
                Sair
              </Link>
            </ConfirmLeave>
          )}
          <div className="max-sm:sr-only">
            <h1 className="text-lg leading-none font-black tracking-[0.2em] uppercase">
              Battle <span className="text-orange-500">Dice</span>
            </h1>
            <p className="mt-1 text-[10px] font-semibold tracking-widest text-zinc-500 uppercase">
              {preset.name} · {preset.definition.size} casas
            </p>
          </div>
        </div>
        <div className="flex gap-1">
          {giveUp && (
            <button
              type="button"
              onClick={() => setResigning(true)}
              aria-label="Desistir da partida"
              title="Desistir da partida"
              className="grid size-9 place-items-center rounded-lg text-zinc-300 transition-colors hover:bg-red-500/20 hover:text-red-200"
            >
              <Flag className="size-5" />
            </button>
          )}
          {resigning && giveUp && (
            <ConfirmLeave title="Desistir da partida?" note={giveUp.note} onStay={() => setResigning(false)}>
              <button
                type="button"
                onClick={() => {
                  setResigning(false);
                  giveUp.run();
                }}
                className={LEAVE_ACTION}
              >
                Desistir
              </button>
            </ConfirmLeave>
          )}
          <button
            type="button"
            onClick={toggleSpeed}
            aria-pressed={doubleSpeed}
            aria-label={doubleSpeed ? "Velocidade normal" : "Animações em 2×"}
            title={doubleSpeed ? "Voltar à velocidade normal" : "Animações em 2×"}
            className={cn(
              "grid h-9 min-w-9 place-items-center rounded-lg px-1.5 text-sm font-black tabular-nums transition-colors hover:bg-white/10",
              doubleSpeed ? "bg-orange-600/25 text-orange-300 hover:text-orange-200" : "text-zinc-400 hover:text-white",
            )}
          >
            2×
          </button>
          <button
            type="button"
            onClick={toggleMusic}
            disabled={muted}
            aria-pressed={musicOn}
            aria-label={musicOn ? "Desligar música" : "Ligar música"}
            title={musicOn ? "Desligar música e ambiente" : "Ligar música e ambiente"}
            className={cn(
              "grid size-9 place-items-center rounded-lg transition-colors hover:bg-white/10 disabled:opacity-40",
              musicOn ? "text-zinc-300 hover:text-white" : "text-zinc-600",
            )}
          >
            <Music className="size-5" />
          </button>
          <button
            type="button"
            onClick={toggleMuted}
            aria-pressed={muted}
            aria-label={muted ? "Ligar som" : "Desligar som"}
            title={muted ? "Ligar som" : "Desligar som"}
            className="grid size-9 place-items-center rounded-lg text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-pressed={fullscreen}
            aria-label={fullscreen ? "Sair da tela cheia" : "Tela cheia"}
            title={fullscreen ? "Sair da tela cheia" : "Tela cheia"}
            className="grid size-9 place-items-center rounded-lg text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            {fullscreen ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
