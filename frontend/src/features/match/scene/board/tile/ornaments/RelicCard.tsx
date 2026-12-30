"use client";

import { RoundedBox } from "@react-three/drei";
import { Sparkles } from "@/features/shared/three/Sparkles";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, CanvasTexture, DoubleSide, SRGBColorSpace, type Group } from "three";
import { CARD_CATALOG, type CardId } from "@/game/domain/cards/catalog";
import { CARD_PALETTE, cardImage } from "@/features/match/ui/cards/CardArt";
import { CARD_TEXT } from "@/features/match/ui/cards/cardText";
import { TILE_HEIGHT } from "@/features/shared/board/boardLayout";
import { context2d } from "@/features/shared/three/canvasTexture";

const CARD_WIDTH = 0.78;
const CARD_DEPTH = 1.08;

/** The shaft of light over a relic: seen from the far end of the track. */
const BEAM = { height: 5.5, top: 0.28, bottom: 0.72 };
/** Heaven's cards hover upright; hell's lies on the stone. */
const HOVER = { height: 1.05, tilt: -0.22, sway: 0.4 };
const BEAM_COLORS = { heaven: [1, 0.86, 0.58], hell: [1, 0.78, 0.45] } as const;

/** A realm's own card on its tile, face up: whoever stops here takes that very card. */
export function RelicCard({ cardId }: { cardId: CardId }) {
  const card = useRef<Group>(null);
  const face = useRelicFace(cardId);
  const { infernal } = CARD_CATALOG[cardId];

  useFrame(({ clock }) => {
    if (!card.current) return;
    const time = clock.elapsedTime;
    if (infernal) card.current.position.y = TILE_HEIGHT / 2 + 0.1 + Math.sin(time * 1.8) * 0.03;
    else {
      card.current.position.y = TILE_HEIGHT / 2 + HOVER.height + Math.sin(time * 1.3) * 0.07;
      card.current.rotation.set(Math.PI / 2 + HOVER.tilt, 0, Math.sin(time * 0.6) * HOVER.sway);
    }
  });

  return (
    <group>
      <group ref={card} rotation-y={0.35}>
        <RoundedBox args={[CARD_WIDTH, 0.03, CARD_DEPTH]} radius={0.012} smoothness={2} castShadow>
          <meshStandardMaterial
            color="#facc15"
            metalness={0.7}
            roughness={0.3}
            emissive="#a16207"
            emissiveIntensity={0.5}
          />
        </RoundedBox>
        <mesh rotation-x={-Math.PI / 2} position-y={0.017}>
          <planeGeometry args={[CARD_WIDTH * 0.94, CARD_DEPTH * 0.95]} />
          <meshBasicMaterial map={face} toneMapped={false} />
        </mesh>
      </group>
      <RelicBeam color={infernal ? BEAM_COLORS.hell : BEAM_COLORS.heaven} />
      <Sparkles count={14} scale={[1.2, 0.8, 1.2]} position-y={0.5} size={2.5} speed={0.4} color="#fef9c3" />
    </group>
  );
}

const BEAM_VERTEX = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vToEye;
  varying float vUp;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vToEye = normalize(-eye.xyz);
    vUp = uv.y;
    gl_Position = projectionMatrix * eye;
  }`;

const BEAM_FRAGMENT = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vToEye;
  varying float vUp;
  uniform vec3 uColor;
  void main() {
    float core = pow(abs(dot(normalize(vNormalView), normalize(vToEye))), 2.2);
    // Smoothed edges read vUp past 1: a negative base gives NaN, which bloom spreads until the whole screen is black.
    float fade = pow(max(1.0 - vUp, 0.0), 1.6) * smoothstep(0.0, 0.14, vUp);
    gl_FragColor = vec4(uColor * core * fade * 0.6, 1.0);
  }`;

/** Light let down onto the card, fading as it climbs and towards its edges. */
function RelicBeam({ color }: { color: readonly [number, number, number] }) {
  const uniforms = useMemo(() => ({ uColor: { value: [...color] } }), [color]);
  return (
    <mesh position-y={TILE_HEIGHT / 2 + BEAM.height / 2} renderOrder={2}>
      <cylinderGeometry args={[BEAM.top, BEAM.bottom, BEAM.height, 32, 1, true]} />
      <shaderMaterial
        vertexShader={BEAM_VERTEX}
        fragmentShader={BEAM_FRAGMENT}
        uniforms={uniforms}
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
        side={DoubleSide}
      />
    </mesh>
  );
}

/** The relic's face: its painted art over its name; a radiant star until the art has loaded. */
function useRelicFace(cardId: CardId): CanvasTexture {
  const texture = useMemo(() => {
    const [width, height] = [256, 352];
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = context2d(canvas);
    const { from, to } = CARD_PALETTE[cardId];
    const background = context.createRadialGradient(
      width / 2,
      height * 0.38,
      10,
      width / 2,
      height * 0.38,
      height * 0.7,
    );
    background.addColorStop(0, from);
    background.addColorStop(1, to);
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    // A star of light in the middle, rays round it.
    const [cx, cy] = [width / 2, height * 0.4];
    context.strokeStyle = "rgba(255,255,255,0.75)";
    context.lineWidth = 5;
    context.lineCap = "round";
    for (let ray = 0; ray < 12; ray++) {
      const angle = (ray / 12) * Math.PI * 2;
      context.beginPath();
      context.moveTo(cx + Math.cos(angle) * 46, cy + Math.sin(angle) * 46);
      context.lineTo(cx + Math.cos(angle) * 84, cy + Math.sin(angle) * 84);
      context.stroke();
    }
    context.fillStyle = "#fffbeb";
    context.beginPath();
    for (let point = 0; point < 10; point++) {
      const angle = -Math.PI / 2 + (point * Math.PI) / 5;
      const radius = point % 2 === 0 ? 40 : 17;
      context.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    }
    context.closePath();
    context.fill();

    context.fillStyle = "rgba(0,0,0,0.45)";
    context.fillRect(0, height - 92, width, 92);
    context.fillStyle = "#ffffff";
    context.font = "900 30px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(CARD_TEXT[cardId].name.toUpperCase(), width / 2, height - 56, width - 24);
    context.fillStyle = "#fde68a";
    context.font = "800 18px system-ui, sans-serif";
    context.fillText(CARD_CATALOG[cardId].infernal ? "VINGANÇA" : "DIVINA", width / 2, height - 22);

    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    result.anisotropy = 4;
    const src = cardImage(cardId, null);
    if (src) {
      const art = new Image();
      art.onload = () => {
        // The painting is wider than the card: its middle, full height above the name.
        const room = height - 92;
        const cut = (art.height * width) / room;
        context.drawImage(art, (art.width - cut) / 2, 0, cut, art.height, 0, 0, width, room);
        context.strokeStyle = "#f5d27a";
        context.lineWidth = 6;
        context.strokeRect(3, 3, width - 6, height - 6);
        context.lineWidth = 2;
        context.strokeRect(11, 11, width - 22, room - 16);
        result.needsUpdate = true;
      };
      art.src = src;
    }
    return result;
  }, [cardId]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}
