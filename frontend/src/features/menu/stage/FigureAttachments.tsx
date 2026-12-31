"use client";

import type { RefObject } from "react";
import type { Object3D, Vector3 } from "three";
import type { CharacterDefinition } from "@/features/characters";
import { RuneGlow, TenzaiEntrance } from "@/features/characters/tenzai/ElementalVfx";
import { releasedAt } from "@/features/characters/tenzai/entrance";
import { ELEMENTS } from "@/game/domain/characters/tenzai/types";
import { HeldVial } from "@/features/characters/alchemist/HeldVial";
import { Handbag } from "@/features/characters/enchantress/Handbag";
import { ScreenKiss } from "@/features/characters/enchantress/ScreenKiss";
import { Wings } from "@/features/characters/accessories/Wings";
import { GestureProp } from "@/features/characters/accessories/GestureProp";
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
import { DrawnBow } from "@/features/characters/archer/DrawnBow";
import type { Acting } from "@/features/characters/core/acting";
import { ArcherIntro } from "@/features/characters/archer/ArcherIntro";
import { BoneRise } from "@/features/characters/necromancer/BoneRise";
import { FrostSlam } from "@/features/characters/bjorn/FrostSlam";
import { ScribeIntro } from "@/features/characters/scribe/ScribeIntro";
import { JugglingBalls } from "@/features/characters/jester/JugglingBalls";
import { SashKunai } from "@/features/characters/kage/SashKunai";
import { WorkedHoe } from "@/features/characters/vinicius/WorkedHoe";
import { JesterCards } from "@/features/characters/jester/JesterCards";
import { LimbLightning } from "@/features/characters/monk/LimbLightning";
import { StormStamp } from "@/features/characters/monk/StormStamp";
import { MorwenStaff } from "@/features/characters/morwen/MorwenStaff";
import { FIGURE_HEIGHT } from "./layout";
import type { WingTips } from "./WindGusts";

/** Tenzai's runes: in his entrance each lights as its element leaves him, and from then on all stay lit. */
function litBy(now: Acting | null) {
  return now?.clip === "intro" ? ELEMENTS.filter((element) => now.seconds >= releasedAt(element)) : ELEMENTS;
}

/** What the stage figure carries and casts, attached to its bones; the refs are driven by Presentation. */
export function FigureAttachments({
  figure,
  character,
  inIntro,
  acting,
  hands,
  seated,
  bagOut,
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
  /** The clip under way, for the props whose beats follow it. */
  acting: RefObject<Acting | null>;
  /** What it brings out: the blades, the wand or staff, the lightning on the limbs. */
  hands: Readonly<Record<"blades" | "wand" | "lightning", RefObject<boolean>>>;
  /** On its chair: the wings fold and the bow goes, or they would cut through it. */
  seated: RefObject<boolean>;
  /** Her handbag is on her arm (introBag). */
  bagOut: RefObject<boolean>;
  stroke: RefObject<number | null>;
  /** Only during a winged entrance, whose gusts fly from them. */
  tips: WingTips | undefined;
  swordAway: RefObject<boolean>;
  propOut: RefObject<boolean>;
  tilt: RefObject<number>;
  mouth: RefObject<Vector3>;
  kissedAt: RefObject<number | null>;
}) {
  const strikeSeconds =
    character.introStrikeSeconds === undefined ? undefined : character.introStrikeSeconds / (character.introSpeed ?? 1);
  return (
    <>
      {character.energyBlades && <EnergyBlades figure={figure} color={character.color} active={hands.blades} />}
      {character.holdsStaff && <MorwenStaff figure={figure} color={character.color} active={hands.wand} />}
      {character.introBending && (
        <>
          <TenzaiEntrance figure={figure} size={FIGURE_HEIGHT} acting={acting} />
          <RuneGlow figure={figure} lit={() => litBy(acting.current)} />
        </>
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
      {character.bow && (
        <>
          <BackBow figure={figure} seated={seated} shots={character.bow} acting={acting} />
          <DrawnBow figure={figure} size={FIGURE_HEIGHT} shots={character.bow} acting={acting} />
        </>
      )}
      {character.bow?.intro && (
        <ArcherIntro
          figure={figure}
          size={FIGURE_HEIGHT}
          color={character.color}
          beats={character.bow.intro}
          acting={acting}
        />
      )}
      {character.juggles && (
        <JugglingBalls figure={figure} size={FIGURE_HEIGHT} beats={character.juggles} acting={acting} />
      )}
      {character.introHoe && <WorkedHoe figure={figure} beats={character.introHoe} acting={acting} />}
      {character.sashKunai && <SashKunai figure={figure} beats={character.sashKunai} acting={acting} />}
      {character.gesture && (
        <GestureProp gesture={character.gesture} figure={figure} size={FIGURE_HEIGHT} acting={acting} />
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
          active={hands.lightning}
          strikeSeconds={strikeSeconds}
        />
      )}
      {strikeSeconds !== undefined && (
        <StormStamp size={FIGURE_HEIGHT} color={character.color} at={strikeSeconds} acting={acting} />
      )}
      {character.wand && <FrostWand figure={figure} active={hands.wand} flourish={character.introWand} />}
      {character.wings && <Wings figure={figure} wings={character.wings} stroke={stroke} tips={tips} folded={seated} />}
      {character.crown && <HeadCrown figure={figure} crown={character.crown} />}
      {character.bodyEnergy && (
        <BodyEnergy figure={figure} color="#5fd8ff" delaySeconds={character.bodyEnergy.delaySeconds} />
      )}
      {/* His fire lights at the snap of his fingers in his intro. */}
      {character.handFlame && (
        <BodyFlames figure={figure} igniteAt={character.introChair?.snapSeconds} acting={acting} />
      )}
      {character.handFlame && <ClothFire figure={figure} igniteAt={character.introChair?.snapSeconds} />}
      {character.introChair && <SnapFlare figure={figure} snapSeconds={character.introChair.snapSeconds} />}
      {character.introSword && (
        <ThemisIntro
          figure={figure}
          size={FIGURE_HEIGHT}
          beats={character.introSword}
          speed={character.introSpeed}
          awayRef={swordAway}
        />
      )}
      {/* After the intro, which says each frame whether the sword is out of her hand: never both at once. */}
      {character.holdsSword && <JusticeSword figure={figure} away={swordAway} />}
      {character.introBag && <Handbag figure={figure} active={bagOut} />}
      {character.introKiss && <ScreenKiss figure={figure} kissedAt={kissedAt} />}
      {character.handProp === "vial" && (
        <HeldVial figure={figure} color={character.color} active={propOut} tilt={tilt} mouth={mouth} />
      )}
    </>
  );
}
