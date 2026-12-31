#!/usr/bin/env node
// Merges each character's Meshy exports into one compressed GLB. Usage: docs/assets.md.
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { dedup, meshopt, prune, resample, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { createIO, exists, outputDir } from "../gltf/io.mjs";
import { encodeKtx2 } from "../gltf/ktx2.mjs";
import {
  borrowed,
  channelsOf,
  joinParts,
  parsePart,
  pinHorizontally,
  softened,
  speedUp,
  stillPose,
  trimEnd,
  trimStart,
  withFingers,
  withGrip,
} from "./channels.mjs";
import {
  CHARACTER_MODELS,
  IN_PLACE_CLIPS,
  KEPT_TRAVEL,
  OPTIONAL_CLIPS,
  REQUIRED_CLIPS,
  SHARED_CLIPS,
} from "./manifest.mjs";
import { freeHair } from "./hair.mjs";
import { simplifyKeepingFace } from "./face.mjs";
import { giveFaceItsOwnPaint, STRIP } from "./facePaint.mjs";
import { twinEyes } from "./twinEyes.mjs";
import { matchHands } from "./handSkin.mjs";
import { closeUps } from "./closeUps.mjs";
import { darkenTips } from "./hairTips.mjs";
import { freeSleeves } from "./sleeves.mjs";
import { hangHair } from "./hairFall.mjs";
import { strandHair } from "./hairStrands.mjs";
import { dyeVelvet } from "./velvet.mjs";
import { hangCoat } from "./coat.mjs";
import { jointHands } from "./mittens.mjs";
import { drapeSkirt } from "./skirt.mjs";
import { grounded, handsOnLap, refitted, restHipsHeight } from "./pose.mjs";

/** A clip shorter than this is a rest pose an export brought along, not the move. */
const SHORTEST_CLIP_SECONDS = 0.2;
/** Plenty for a figure that fills a fraction of the screen; the heaviest export has ~100k. */
const TARGET_VERTICES = 24_000;
const TEXTURE_SIZE = 1024;
/** A body whose face is kept also keeps its paint's full detail; its pictures are wider (see facePaint.mjs). */
const FACE_PAINT_SIZE = 2048;

const { values } = parseArgs({
  options: { source: { type: "string" }, only: { type: "string" }, out: { type: "string" } },
});
if (!values.source) {
  console.error(
    "Usage: build-characters.mjs --source <folder with one subfolder per character> [--only <id>] [--out <folder>]",
  );
  process.exit(1);
}

const OUTPUT_DIR = outputDir(values.out, "characters");
const io = await createIO();
await mkdir(OUTPUT_DIR, { recursive: true });

for (const [id, model] of Object.entries(CHARACTER_MODELS)) {
  if (values.only && values.only !== id) continue;
  const output = path.join(OUTPUT_DIR, `${id}.glb`);
  await buildCharacter(model, output);
  const { size } = await stat(output);
  console.log(`${id}: ${(size / 1024 / 1024).toFixed(2)} MB → ${path.relative(process.cwd(), output)}`);
}

// Borrowed clips keep only bone rotations, so they don't take on the lender's proportions; shared
// ones (SHARED_CLIPS) also keep the hips' height, scaled to this body, so a fall reaches the floor.
async function buildCharacter(model, output) {
  const {
    id: folder,
    fallbacks = {},
    sequences = {},
    vertices: target = TARGET_VERTICES,
    liftShadows,
    weave,
    keepFace,
    eyes,
    closeUps: closeUp,
    hairTips,
    stainedEdge,
    fringe,
    sleeves,
    coat,
    armHair,
    legSkirt,
    hairFall,
    hairStrands,
    velvet,
    handSkin,
    mittens,
    bodyTop,
    grip,
  } = model;
  const ownExport = (clip) => exportOf(model, clip);
  const basePath = await bodyOf(model);
  if (!basePath) throw new Error(`No export of ${folder} itself to take the mesh from`);
  const document = await io.read(basePath);
  const root = document.getRoot();
  if (armHair) console.log(`  ${await freeHair(document, armHair)} vertices of hair freed from the arms`);
  if (sleeves) await document.transform(freeSleeves(sleeves));
  if (hairFall) await document.transform(hangHair(hairFall));
  if (hairStrands) await document.transform(strandHair(hairStrands));
  if (coat) await document.transform(hangCoat(coat));
  if (mittens) await document.transform(jointHands(mittens));
  if (handSkin) await document.transform(matchHands());
  if (velvet) await document.transform(dyeVelvet(velvet));
  if (legSkirt) console.log(`  ${drapeSkirt(document, legSkirt)} vertices of skirt shared by both legs`);
  if (bodyTop) root.getDefaultScene().setExtras({ bodyHeight: bodyTop * restTop(root) });
  // Meshy adds a one-frame ".001" rest pose next to each clip; the clips are copied in below.
  root.listAnimations().forEach((animation) => animation.dispose());
  // A body may lack a bone another body's clips move (a fingertip): those channels are dropped, not fatal.
  const bones = new Set(root.listNodes().map((node) => node.getName()));
  const relaxed = await relaxedHands(model);
  const closed = grip && (await sequenceChannels(model, grip));
  const add = (name, channels) => {
    const held = closed && !sequences[name] ? withGrip(channels, closed) : channels;
    addAnimation(
      document,
      name,
      withFingers(held, relaxed).filter((channel) => bones.has(channel.bone)),
    );
  };

  for (const name of REQUIRED_CLIPS) {
    if (sequences[name]) add(name, await sequenceChannels(model, name));
    else if (await exists(ownExport(name))) add(name, await exportChannels(ownExport(name)));
    else if (fallbacks[name]) {
      const lender = CHARACTER_MODELS[fallbacks[name]];
      console.warn(`  (no ${folder}/${name}.glb: borrowed from ${lender.id})`);
      add(name, borrowed(await exportChannels(exportOf(lender, name)), { hipsScale: null }));
    } else throw new Error(`Missing ${ownExport(name)}`);
  }
  for (const name of OPTIONAL_CLIPS) {
    const lender = SHARED_CLIPS[name] && CHARACTER_MODELS[SHARED_CLIPS[name]];
    if (sequences[name]) add(name, await sequenceChannels(model, name));
    else if (lender && (lender === model || !(await exists(ownExport(name))))) {
      const channels = await clipChannels(lender, name);
      if (!channels) {
        console.warn(`  (no ${lender.id}/${name}.glb: shared "${name}" clip left out)`);
        continue;
      }
      const lenderBody = await io.read(await bodyOf(lender));
      const hipsScale = restHipsHeight(document) / restHipsHeight(lenderBody);
      const own = refitted(channels, lenderBody, document, { hipsScale });
      add(name, name === "rest" ? handsOnLap(stillPose(own), document) : own);
    } else if (await exists(ownExport(name))) add(name, await exportChannels(ownExport(name)));
    else console.warn(`  (no ${folder}/${name}.glb: "${name}" clip left out)`);
  }

  const sizeOf = (height) => [height * (keepFace ? 1 + STRIP : 1), height];
  if (liftShadows) await liftDarks(root, liftShadows, weave);
  const vertices = root.listMeshes()[0].listPrimitives()[0].getAttribute("POSITION").getCount();
  await document.transform(
    dedup(),
    resample(),
    weld(),
    ...(hairTips ? [darkenTips(hairTips)] : []),
    keepFace
      ? simplifyKeepingFace(target)
      : simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, target / vertices), error: 0.001 }),
    ...(keepFace ? [giveFaceItsOwnPaint(stainedEdge, fringe)] : []),
    ...(eyes ? [twinEyes(eyes)] : []),
    ...(closeUp ? [closeUps(closeUp)] : []),
    textureCompress({
      encoder: sharp,
      targetFormat: "webp",
      slots: /^baseColorTexture$/,
      resize: sizeOf(keepFace ? FACE_PAINT_SIZE : TEXTURE_SIZE),
    }),
    textureCompress({
      encoder: sharp,
      targetFormat: "webp",
      slots: /^(?!baseColorTexture$)/,
      resize: sizeOf(TEXTURE_SIZE),
    }),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await encodeKtx2(document, output);
  await io.write(output, document);
}

/** Dark cloth lightened by `amount`, light skin left as it is: for a body painted too dark for the game's stages. */
async function liftDarks(root, amount, weave = 0) {
  for (const texture of new Set(root.listMaterials().map((material) => material.getBaseColorTexture()))) {
    if (!texture) continue;
    const { data, info } = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const around = weave && (await sharp(data, { raw: info }).blur(6).raw().toBuffer());
    for (let at = 0; at < data.length; at += 3) {
      const light = Math.max(data[at], data[at + 1], data[at + 2]) / 255;
      // With `weave` only what is black: a colour lifted along would turn neon.
      const colour = weave && light > 0 ? 1 - Math.min(data[at], data[at + 1], data[at + 2]) / 255 / light : 0;
      let lifted = 1 + amount * (1 - light) ** 2 * (1 - Math.min(1, colour * 1.5));
      if (weave) {
        const near = Math.max(around[at], around[at + 1], around[at + 2]) / 255;
        lifted *= Math.min(1.8, Math.max(0.5, 1 + ((weave * (light - near)) / (near + 0.04)) * (1 - near) ** 4));
      }
      for (let channel = at; channel < at + 3; channel++) data[channel] = Math.min(255, data[channel] * lifted);
    }
    const image = await sharp(data, { raw: info }).png().toBuffer();
    texture.setImage(new Uint8Array(image)).setMimeType("image/png");
  }
}

/** The export the mesh comes from: the manifest's `body` file, else the first required clip found. */
async function bodyOf(model) {
  if (model.body) return path.join(values.source, model.id, `${model.body}.glb`);
  return firstExisting(REQUIRED_CLIPS.map((clip) => exportOf(model, clip)));
}

function exportOf(model, clip) {
  return path.join(values.source, model.id, `${clip}.glb`);
}

/** A clip as the manifest makes it (a sequence, or the export), or null without one. */
async function clipChannels(model, name) {
  if (model.sequences?.[name]) return sequenceChannels(model, name);
  return (await exists(exportOf(model, name))) ? exportChannels(exportOf(model, name)) : null;
}

/** The highest point of the body as it was modelled. */
function restTop(root) {
  return Math.max(
    ...root
      .listMeshes()
      .flatMap((mesh) => mesh.listPrimitives().map((one) => one.getAttribute("POSITION").getMax([])[1])),
  );
}

/** The standing clip, whose hands are the ones to have when a clip says nothing of the fingers. */
async function relaxedHands(model) {
  const file = await bodyOf(model);
  return channelsOf(animationIn(await io.read(file), file));
}

/** The one named after the file (Blender's exports may carry others), else the first. */
function animationIn(document, file) {
  const animations = document.getRoot().listAnimations();
  const wanted = path.basename(file, ".glb");
  return animations.find((animation) => animation.getName() === wanted) ?? animations[0];
}

/** An export's animation as plain keyframes. */
async function exportChannels(file) {
  const channels = channelsOf(animationIn(await io.read(file), file));
  if (Math.max(...channels.map(({ times }) => times.at(-1))) < SHORTEST_CLIP_SECONDS)
    throw new Error(`${file} holds a still pose, not a clip`);
  return channels;
}

/** A clip from parts played back to back, each `file@from-to*speed:mode` (syntax: docs/assets.md). */
async function sequenceChannels(model, name) {
  const played = [];
  // Parts made on an earlier body (`retargetParts`) are fitted to this one.
  const body = model.retargetParts && (await io.read(await bodyOf(model)));
  const relaxed = await relaxedHands(model);
  for (const part of model.sequences[name]) {
    const { file, from, to, speed, mode } = parsePart(part);
    const clip = await io.read(path.join(values.source, model.id, "parts", `${file}.glb`));
    let channels = channelsOf(animationIn(clip, `${file}.glb`));
    if (mode === "grounded") channels = grounded(channels, clip);
    if (mode === "soft") channels = softened(channels);
    if (body) channels = refitted(channels, clip, body, { hipsScale: restHipsHeight(body) / restHipsHeight(clip) });
    if (to) channels = trimEnd(channels, to);
    if (from) channels = trimStart(channels, from);
    if (speed) channels = speedUp(channels, speed);
    if (body) channels = withFingers(channels, relaxed);
    played.push({ channels, reverse: mode === "reverse" });
  }
  return joinParts(played, name);
}

async function firstExisting(files) {
  for (const file of files) if (await exists(file)) return file;
  return null;
}

/** Every export shares Meshy's Mixamo rig, so channels find their bones by name. */
function addAnimation(target, name, channels) {
  const root = target.getRoot();
  const buffer = root.listBuffers()[0];
  const bones = new Map(root.listNodes().map((node) => [node.getName(), node]));
  const animation = target.createAnimation(name);
  const accessor = (type, array) => target.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const types = { 3: "VEC3", 4: "VEC4" };

  for (const channel of channels) {
    const bone = bones.get(channel.bone);
    if (!bone) throw new Error(`Clip "${name}" animates "${channel.bone}", missing from the base model`);
    const values = new Float32Array(channel.values);
    if (IN_PLACE_CLIPS.includes(name) && channel.path === "translation" && bone.getName().endsWith("Hips")) {
      pinHorizontally(values, KEPT_TRAVEL[name] ?? 0);
    }
    const sampler = target
      .createAnimationSampler()
      .setInput(accessor("SCALAR", new Float32Array(channel.times)))
      .setOutput(accessor(types[channel.size], values))
      .setInterpolation(channel.interpolation);
    animation.addSampler(sampler);
    animation.addChannel(
      target.createAnimationChannel().setTargetNode(bone).setTargetPath(channel.path).setSampler(sampler),
    );
  }
}
