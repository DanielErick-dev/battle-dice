import { useEffect, useRef } from "react";
import { preferences, usePreference } from "@/features/settings/preferences";
import { AudioEngine } from "@/features/shared/audio/audioEngine";
import { CurtainMusic } from "../audio/curtainMusic";

const curtainMusic = new CurtainMusic(() => new AudioEngine());

/** The loading film's soundtrack while `playing`; after a page reload browsers keep it silent until the first input. */
export function useCurtainMusic(playing: boolean): void {
  const muted = usePreference(preferences.muted);
  const musicOn = usePreference(preferences.music);
  const volume = usePreference(preferences.musicVolume);
  const engine = useRef<AudioEngine | null>(null);
  const wanted = playing && !muted && musicOn;

  useEffect(() => {
    if (!wanted) return;
    const held = curtainMusic.hold();
    engine.current = held.engine;
    const unlock = () => held.engine.unlock();
    window.addEventListener("pointerdown", unlock, { capture: true });
    window.addEventListener("keydown", unlock, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
      held.release();
    };
  }, [wanted]);

  useEffect(() => engine.current?.setLevels(1, volume), [volume, wanted]);
}
