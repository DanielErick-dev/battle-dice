import { useLayoutEffect, useRef, useState, type AnimationEvent, type CSSProperties } from "react";
import { playerColor } from "@/features/characters";
import type { CardCastView } from "../../model/matchView";
import { tokenScreen } from "../../scene/token/tokenScreen";
import { isHiddenCard } from "@/game/domain/core/hidden";
import { CardBack } from "./CardBack";
import { CardView } from "./CardView";
import { castParticles, type CastParticle } from "./castParticles";

/** Seconds: rising from the hand and held in the middle to be read, then flying off or dissolving. */
const SHOW_S = 0.85;
const FLY_S = 0.3;
const DISSOLVE_S = 0.5;
const SPARK_S = 0.6;

type Ending =
  | { kind: "fly"; dx: number; dy: number; at: { x: number; y: number }; sparks: CastParticle[] }
  | { kind: "dissolve"; at: { x: number; y: number }; sparks: CastParticle[] }
  | { kind: "fade" };

/** Keyed by cast id so each cast replays; Solar Flare also whites out the screen. */
export function CastOverlay({ cast, rate }: { cast: CardCastView | null; rate: number }) {
  if (!cast) return null;
  return <CastPlay key={cast.id} cast={cast} rate={rate} />;
}

function CastPlay({ cast, rate }: { cast: CardCastView; rate: number }) {
  const root = useRef<HTMLDivElement>(null);
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [sparksDone, setSparksDone] = useState(false);
  const sparksEnded = useRef(0);
  const color = playerColor(cast.playerId);

  // PlaybackRate only reaches animations present when the table renders; the ending starts later.
  useLayoutEffect(() => {
    for (const animation of root.current?.getAnimations({ subtree: true }) ?? []) {
      if (animation.playbackRate !== rate) animation.playbackRate = rate;
    }
  });

  const onShown = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || ending || !root.current) return;
    if (reduced) return setEnding({ kind: "fade" });
    const box = root.current.getBoundingClientRect();
    const card = event.currentTarget.getBoundingClientRect();
    const centre = { x: card.left - box.left + card.width / 2, y: card.top - box.top + card.height / 2 };
    const target = cast.targetId ? tokenScreen.get(cast.targetId) : undefined;
    if (target) {
      const at = { x: target.x, y: target.y };
      const sparks = castParticles("burst", cast.id);
      setEnding({ kind: "fly", dx: at.x - centre.x, dy: at.y - centre.y, at, sparks });
    } else {
      setEnding({ kind: "dissolve", at: centre, sparks: castParticles("rise", cast.id, card) });
    }
  };

  const onSparkEnd = () => {
    sparksEnded.current += 1;
    if (ending && "sparks" in ending && sparksEnded.current >= ending.sparks.length) setSparksDone(true);
  };

  const cardAnimation = !ending
    ? `${reduced ? "card-cast-fade-in" : "card-cast-in"} ${SHOW_S}s ease-out forwards`
    : ending.kind === "fly"
      ? `card-cast-fly ${FLY_S}s ease-in forwards`
      : ending.kind === "dissolve"
        ? `card-cast-dissolve ${DISSOLVE_S}s ease-out forwards`
        : "card-cast-fade-out 0.3s ease-out forwards";
  const cardStyle = {
    animation: cardAnimation,
    "--fly-x": ending?.kind === "fly" ? `${ending.dx}px` : "0px",
    "--fly-y": ending?.kind === "fly" ? `${ending.dy}px` : "0px",
  } as CSSProperties;

  return (
    <div
      ref={root}
      className="pointer-events-none absolute inset-0 z-30 grid place-items-center overflow-hidden"
      aria-hidden
    >
      {!sparksDone && (
        <div className="w-40 opacity-0 sm:w-48" style={cardStyle} onAnimationEnd={onShown}>
          {/* A secret card (the Love Shield) cast by someone else shows face down (see maskView). */}
          {isHiddenCard(cast.card) ? <CardBack /> : <CardView cardId={cast.card.cardId} fused={cast.card.fused} />}
        </div>
      )}
      {ending && "sparks" in ending && !sparksDone && (
        <div className="absolute size-0" style={{ left: ending.at.x, top: ending.at.y }} onAnimationEnd={onSparkEnd}>
          {ending.sparks.map((spark, index) => (
            <span
              key={index}
              className="absolute top-0 left-0 rounded-full opacity-0"
              style={sparkStyle(spark, color, ending.kind === "fly" ? FLY_S : 0)}
            />
          ))}
        </div>
      )}
      {cast.card.cardId === "blindingFlash" && (
        <div
          className="absolute inset-0 bg-white opacity-0"
          style={{ animation: "solar-flash 1.2s ease-out 0.7s forwards" }}
        />
      )}
    </div>
  );
}

/** A burst waits for the card to land; rising sparks leave as it dissolves. */
function sparkStyle(spark: CastParticle, color: string, after: number): CSSProperties {
  return {
    width: spark.size,
    height: spark.size,
    margin: -spark.size / 2,
    background: color,
    boxShadow: `0 0 ${spark.size * 1.5}px ${spark.size / 3}px ${color}`,
    animation: `cast-spark ${SPARK_S}s ease-out ${after + spark.delay}s both`,
    "--sx": `${spark.startX}px`,
    "--sy": `${spark.startY}px`,
    "--dx": `${spark.dx}px`,
    "--dy": `${spark.dy}px`,
  } as CSSProperties;
}
