import type { TileEffectView } from "../../model/matchView";
import { CoinToss } from "./CoinToss";
import { RouletteWheel } from "./RouletteWheel";
import { effectCopyOf } from "./effectCopy";
import { KISS_LANDS_MS } from "@/features/characters/enchantress/kissTiming";

interface EffectBannerProps {
  effect: TileEffectView | null;
  winnerName: string | null;
  nameOf: (playerId: string) => string | null;
}

export function EffectBanner({ effect, winnerName, nameOf }: EffectBannerProps) {
  if (winnerName) {
    return (
      <Banner key="winner" persistent title="VITÓRIA!" subtitle={`${winnerName} chegou ao fim`} tone="text-amber-300" />
    );
  }
  if (!effect) return null;

  const copy = effectCopyOf(effect);
  const banner = (
    <Banner
      key={`${effect.kind}:${effect.from}:${effect.to}:${effect.playerId}`}
      title={copy.title}
      subtitle={copy.subtitle(effect, nameOf(effect.playerId) ?? "")}
      tone={copy.tone}
      // A blown kiss is told once the heart lands, not over her gesture and its flight.
      delayMs={effect.love?.kisserId ? KISS_LANDS_MS : 0}
    />
  );
  if (!effect.coin && !effect.roulette) return banner;
  return (
    <div className="flex flex-col items-center">
      {effect.coin && <CoinToss heads={effect.coin.heads} landed={effect.kind === "coinLanded"} />}
      {effect.roulette && <RouletteWheel {...effect.roulette} landed={effect.kind === "rouletteLanded"} />}
      {banner}
    </div>
  );
}

interface BannerProps {
  title: string;
  subtitle: string;
  tone: string;
  persistent?: boolean;
  delayMs?: number;
}

function Banner({ title, subtitle, tone, persistent = false, delayMs = 0 }: BannerProps) {
  return (
    <div
      role="status"
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms`, animationFillMode: "both" } : undefined}
      className={`pointer-events-none flex flex-col items-center ${persistent ? "animate-in zoom-in-75 fade-in duration-500" : "animate-banner"}`}
    >
      <span
        className={`text-center text-4xl font-black sm:text-6xl tracking-tight italic drop-shadow-[0_0_25px_currentColor] [text-shadow:0_0_3px_rgb(0_0_0/0.9),0_3px_10px_rgb(0_0_0/0.75)] ${tone}`}
      >
        {title}
      </span>
      <span className="mt-2 rounded-full bg-black/60 px-4 py-1 text-center text-xs font-bold sm:text-sm tracking-widest text-zinc-100 uppercase backdrop-blur-sm">
        {subtitle}
      </span>
    </div>
  );
}
