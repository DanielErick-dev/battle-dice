"use client";

import { useFrame } from "@react-three/fiber";
import { useState, type ReactNode, type RefObject } from "react";
import type { Object3D, Vector3 } from "three";
import type { CharacterDefinition } from "@/features/characters";
import { ConvergenceEyes } from "@/features/characters/tenzai/ElementalVfx";
import { HeldVial } from "@/features/characters/alchemist/HeldVial";
import { Handbag } from "@/features/characters/enchantress/Handbag";
import { ScreenKiss } from "@/features/characters/enchantress/ScreenKiss";
import { Wings } from "@/features/characters/accessories/Wings";
import { HeadCrown } from "@/features/characters/accessories/HeadCrown";
import { FrostWand } from "@/features/characters/fairy/FrostWand";
import { BodyFlames } from "@/features/characters/akane/BodyFlames";
import { ClothFire } from "@/features/characters/akane/ClothFire";
import { SnapFlare } from "@/features/characters/akane/ChairIntro";
import { BackBow } from "@/features/characters/archer/BackBow";
import { JusticeSword } from "@/features/characters/themis/JusticeSword";
import { ThemisIntro } from "@/features/characters/themis/ThemisIntro";
import { BodyEnergy } from "@/features/characters/alva/BodyEnergy";
import { EnergyBlades } from "@/features/characters/zarek/EnergyBlades";
import { ArcherIntro } from "@/features/characters/archer/ArcherIntro";
import { BoneRise } from "@/features/characters/necromancer/BoneRise";
import { FrostSlam } from "@/features/characters/bjorn/FrostSlam";
import { ScribeIntro } from "@/features/characters/scribe/ScribeIntro";
import { JesterCards } from "@/features/characters/jester/JesterCards";
import { LimbLightning } from "@/features/characters/monk/LimbLightning";
import { MorwenStaff } from "@/features/characters/morwen/MorwenStaff";
import { FIGURE_HEIGHT } from "./layout";
import type { WingTips } from "./WindGusts";

/** What the stage figure carries and casts, attached to its bones; the refs are driven by Presentation. */
export function FigureAttachments({
  figure,
  character,
  inIntro,
  strolling,
  hovering,
  stroke,
  tips,
  swordAway,
  propOut,
  tilt,
  mouth,
  kissedAt,
}: {
  figure: Object3D;
  character: CharacterDefinition;
  inIntro: RefObject<boolean>;
  /** Still walking onto the stage (introWalk): her handbag is out only then. */
  strolling: RefObject<boolean>;
  hovering: RefObject<boolean>;
  stroke: RefObject<number | null>;
  /** Only during a winged entrance, whose gusts fly from them. */
  tips: WingTips | undefined;
  swordAway: RefObject<boolean>;
  propOut: RefObject<boolean>;
  tilt: RefObject<number>;
  mouth: RefObject<Vector3>;
  kissedAt: RefObject<number | null>;
}) {
  return (
    <>
      {character.energyBlades && <EnergyBlades figure={figure} color={character.color} active={inIntro} />}
      {character.holdsStaff && <MorwenStaff figure={figure} color={character.color} active={inIntro} />}
      {character.meditates && (
        <WhileHovering hovering={hovering}>
          <ConvergenceEyes figure={figure} />
        </WhileHovering>
      )}
      {character.introCards && (
        <JesterCards
          figure={figure}
          size={FIGURE_HEIGHT}
          color={character.color}
          beats={character.introCards}
          active={inIntro}
        />
      )}
      {character.introArrows && (
        <ArcherIntro
          figure={figure}
          size={FIGURE_HEIGHT}
          color={character.color}
          beats={character.introArrows}
          active={inIntro}
        />
      )}
      {character.introSeals && (
        <ScribeIntro figure={figure} size={FIGURE_HEIGHT} beats={character.introSeals} active={inIntro} />
      )}
      {character.introBones && (
        <BoneRise figure={figure} size={FIGURE_HEIGHT} beats={character.introBones} active={inIntro} />
      )}
      {character.introFrost && (
        <FrostSlam figure={figure} size={FIGURE_HEIGHT} beats={character.introFrost} active={inIntro} />
      )}
      {character.limbLightning && (
        <LimbLightning
          figure={figure}
          size={FIGURE_HEIGHT}
          color={character.color}
          active={inIntro}
          strikeSeconds={
            character.introStrikeSeconds === undefined
              ? undefined
              : character.introStrikeSeconds / (character.introSpeed ?? 1)
          }
        />
      )}
      {character.wand && (
        <FrostWand figure={figure} active={inIntro} hand={character.introWand?.hand} flourish={character.introWand} />
      )}
      {character.wings && <Wings figure={figure} wings={character.wings} stroke={stroke} tips={tips} />}
      {character.crown && <HeadCrown figure={figure} crown={character.crown} />}
      {character.bodyEnergy && (
        <BodyEnergy figure={figure} color="#5fd8ff" delaySeconds={character.bodyEnergy.delaySeconds} />
      )}
      {/* His fire lights at the snap of his fingers in his intro. */}
      {character.handFlame && <BodyFlames figure={figure} igniteAt={character.introChair?.snapSeconds} />}
      {character.handFlame && <ClothFire figure={figure} igniteAt={character.introChair?.snapSeconds} />}
      {character.introChair && <SnapFlare figure={figure} snapSeconds={character.introChair.snapSeconds} />}
      {/* Slung on her back as in the match, folded away while her intro's bow is out. */}
      {character.bow && <BackBow figure={figure} cast={null} seated={inIntro} />}
      {character.holdsSword && <JusticeSword figure={figure} away={swordAway} />}
      {character.introSword && (
        <ThemisIntro figure={figure} size={FIGURE_HEIGHT} beats={character.introSword} speed={character.introSpeed} />
      )}
      {character.introBag && <Handbag figure={figure} active={strolling} />}
      {character.introKiss && <ScreenKiss figure={figure} kissedAt={kissedAt} />}
      {character.handProp === "vial" && (
        <HeldVial figure={figure} color={character.color} active={propOut} tilt={tilt} mouth={mouth} />
      )}
    </>
  );
}

/** Shows its children only once the figure floats (Tenzai's Convergence on the stage). */
export function WhileHovering({ hovering, children }: { hovering: RefObject<boolean>; children: ReactNode }) {
  const [shown, setShown] = useState(false);
  useFrame(() => {
    if (hovering.current !== shown) setShown(hovering.current);
  });
  return shown ? children : null;
}
