"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { Frustum, Matrix4, type Camera, type InstancedMesh, type Mesh, type Object3D, type Scene } from "three";
import { hourAt, worldOverride } from "./environment/world/clock";
import { worldNow } from "./environment/world/now";
import { flipLook, lookSwitches } from "./lookSwitches";

/** F9 shows or hides the meter; the choice is remembered on this browser. */
const TOGGLE_KEY = "F9";
const STORAGE_KEY = "battleDice.perfMeter";
const REFRESH_MS = 500;

function readShown(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function saveShown(shown: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, shown ? "1" : "0");
  } catch {
    // Private windows may refuse storage: the meter just starts hidden next time.
  }
}

/** Hidden frame-rate and GPU counters for playing with an eye on performance (see docs/otimizacao.md). */
export function PerfMeter({ quality }: { quality: string }) {
  const [shown, setShown] = useState(readShown);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== TOGGLE_KEY) return;
      event.preventDefault();
      setShown((was) => {
        saveShown(!was);
        return !was;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return shown ? <Meter quality={quality} /> : null;
}

function Meter({ quality }: { quality: string }) {
  const get = useThree((state) => state.get);
  const panel = useRef<HTMLDivElement | null>(null);
  const stats = useRef({ start: 0, frames: 0, worst: 0, last: 0 });

  // While the meter is open: [ and ] step the hour, R starts or stops a shower, the rest flip post effects.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return;
      if (event.key === "[") worldOverride.hours -= 1;
      else if (event.key === "]") worldOverride.hours += 1;
      else if (event.key === "r" || event.key === "R") worldOverride.rain = worldOverride.rain === null ? 1 : null;
      else if (event.key === "t" || event.key === "T") flipLook("agx");
      else if (event.key === "o" || event.key === "O") flipLook("ao");
      else if (event.key === "g" || event.key === "G") flipLook("rays");
      else if (event.key === "f" || event.key === "F") flipLook("focus");
      else if (event.key === "a" || event.key === "A") flipLook("air");
      else if (event.key === "c" || event.key === "C") flipLook("film");
      else if (event.key === "b" || event.key === "B") flipLook("blur");
      else if (event.key === "e" || event.key === "E") flipLook("eye");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      // Closing the meter gives the world back its own clock and weather.
      worldOverride.hours = 0;
      worldOverride.rain = null;
    };
  }, []);

  useEffect(() => {
    const { info } = get().gl;
    const div = document.createElement("div");
    div.style.cssText =
      "position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:60;pointer-events:none;" +
      "font:12px/1.35 ui-monospace,monospace;color:#d8f3dc;background:rgba(8,10,14,.78);" +
      "padding:6px 10px;border-radius:6px;white-space:pre";
    document.body.appendChild(div);
    panel.current = div;
    // The effect composer renders several passes a frame: counting is reset once per frame instead.
    info.autoReset = false;
    return () => {
      div.remove();
      info.autoReset = true;
    };
  }, [get]);

  // Runs first in the frame: reads what the previous frame drew, then starts counting this one.
  useFrame(({ gl }) => {
    const now = performance.now();
    const w = stats.current;
    const { render, memory, programs } = gl.info;
    if (w.last > 0) {
      w.frames += 1;
      w.worst = Math.max(w.worst, now - w.last);
    }
    w.last = now;
    if (w.start === 0) w.start = now;
    const elapsed = now - w.start;
    if (elapsed >= REFRESH_MS && panel.current) {
      const fps = (w.frames * 1000) / elapsed;
      panel.current.textContent =
        `${fps.toFixed(0)} fps  ${(elapsed / Math.max(w.frames, 1)).toFixed(1)} ms  pior ${w.worst.toFixed(0)} ms\n` +
        `desenhos ${render.calls}  triângulos ${(render.triangles / 1000).toFixed(0)}k\n` +
        `shaders ${programs?.length ?? 0}  geometrias ${memory.geometries}  texturas ${memory.textures}\n` +
        `dpr ${gl.getPixelRatio().toFixed(2)}  qualidade ${quality}\n` +
        `hora ${clockText(hourAt(get().clock.elapsedTime))}  chuva ${(worldNow.rain * 100).toFixed(0)}%  ([ ] hora, R chuva)\n` +
        `cor ${lookSwitches().agx ? "AgX" : "ACES"} (T)  sombra de contato ${yesNo(lookSwitches().ao)} (O)\n` +
        `raios de luz ${yesNo(lookSwitches().rays)} (G)  foco no close ${yesNo(lookSwitches().focus)} (F)\n` +
        `nuvens, névoa e neblina ${yesNo(lookSwitches().air)} (A)  cor de cinema ${yesNo(lookSwitches().film)} (C)\n` +
        `desfoque de movimento ${yesNo(lookSwitches().blur)} (B)  olho se adaptando ${yesNo(lookSwitches().eye)} (E)\n` +
        `mais pesados (mil triângulos, com sombra x2):\n${heaviest(get().scene, get().camera)}`;
      w.start = now;
      w.frames = 0;
      w.worst = 0;
    }
    gl.info.reset();
  }, -1000);

  return null;
}

function yesNo(on: boolean): string {
  return on ? "sim" : "não";
}

function clockText(hour: number): string {
  const minutes = Math.floor((hour % 1) * 60);
  return `${Math.floor(hour)}:${String(minutes).padStart(2, "0")}`;
}

const frustum = new Frustum();
const viewProjection = new Matrix4();

/** The named owner of a mesh: itself or the nearest named ancestor ("?" when none is named). */
function ownerName(object: Object3D): string {
  for (let node: Object3D | null = object; node; node = node.parent) if (node.name) return node.name;
  // Unnamed: its geometry and material kinds still hint at what it is.
  const mesh = object as Mesh;
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  return `? ${mesh.geometry.type.replace("Geometry", "")}/${material?.type.replace("Material", "") ?? ""}`;
}

/** What the camera sees, grouped by owner: the five heaviest in triangles (instances counted), and their share. */
function heaviest(scene: Scene, camera: Camera): string {
  camera.updateMatrixWorld();
  viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(viewProjection);
  const totals = new Map<string, number>();
  scene.traverseVisible((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (mesh.frustumCulled && mesh.geometry.boundingSphere && !frustum.intersectsObject(mesh)) return;
    const index = mesh.geometry.index;
    const own = index ? index.count : (mesh.geometry.attributes.position?.count ?? 0);
    const corners = typeof mesh.userData.corners === "number" ? mesh.userData.corners : own;
    const copies = (mesh as InstancedMesh).isInstancedMesh ? (mesh as InstancedMesh).count : 1;
    const name = ownerName(mesh);
    totals.set(name, (totals.get(name) ?? 0) + ((corners / 3) * copies * (mesh.castShadow ? 2 : 1)) / 1000);
  });
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, thousands]) => `  ${name}: ${thousands.toFixed(0)}k`)
    .join("\n");
}
