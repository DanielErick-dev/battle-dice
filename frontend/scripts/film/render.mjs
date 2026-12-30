// Shoots the loading film (film.tsx) and writes public/videos/charge.{webm,mp4,webp}.
//   CHROME=/path/to/chrome node scripts/film/render.mjs [width] [height]
// FILM=<name> shoots another film of this folder instead, once through with the march under it, into OUT (a folder).
// STILLS=<seconds> only takes a picture at each of those steps, to check the shots before the long render.
import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, mkdtempSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { rolldown } from "rolldown";

const ROOT = path.resolve(import.meta.dirname, "../..");
const [WIDTH, HEIGHT] = [Number(process.argv[2] ?? 1280), Number(process.argv[3] ?? 720)];
const FPS = 30;
/** The scene moves this many times per frame, and the first few of them are blended: the shutter's blur. */
const [STEPS, OPEN] = process.env.FILM ? [8, 6] : [4, 3];
/** Seconds the end melts into the beginning, so the loop has no cut. */
const MELT = 0.5;
const FILM = process.env.FILM ?? "film";
const OUT = path.resolve(process.env.OUT ?? path.join(ROOT, "public/videos"));
const STILLS = Number(process.env.STILLS ?? 0);
const TYPES = {
  ".js": "text/javascript",
  ".glb": "model/gltf-binary",
  ".wasm": "application/wasm",
  ".webp": "image/webp",
};

const bundle = await rolldown({
  input: path.join(import.meta.dirname, `${FILM}.tsx`),
  platform: "browser",
  logLevel: "silent",
  resolve: { alias: { "@": path.join(ROOT, "src") } },
  transform: { jsx: "react-jsx", define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" } },
});
const { output } = await bundle.generate({ format: "esm", codeSplitting: false });
await bundle.close();
const PAGE = `<!doctype html><style>html,body,#r{margin:0;height:100%;background:#000}</style><div id=r></div><script type=module src=/film.js></script>`;

const server = createServer((request, response) => {
  const url = decodeURIComponent(new URL(request.url, "http://x").pathname);
  if (url === "/") return response.setHeader("content-type", "text/html").end(PAGE);
  if (url === "/film.js") return response.setHeader("content-type", TYPES[".js"]).end(output[0].code);
  const file = path.join(ROOT, "public", path.normalize(url));
  if (!existsSync(file) || !statSync(file).isFile()) return response.writeHead(404).end();
  response.setHeader("content-type", TYPES[path.extname(file)] ?? "application/octet-stream");
  createReadStream(file).pipe(response);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(
  process.env.CHROME ?? "google-chrome",
  [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "film-"))}`,
    "--no-first-run",
    "--use-angle=gl",
    "--ignore-gpu-blocklist",
    "--window-position=-3000,0",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    "about:blank",
  ],
  { stdio: "ignore" },
);
try {
  let page;
  for (let turn = 0; turn < 60 && !page; turn++) {
    await wait(250);
    const pages = await fetch(`http://127.0.0.1:${port}/json`)
      .then((reply) => reply.json())
      .catch(() => []);
    page = pages.find(({ type }) => type === "page");
  }
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done) => (socket.onopen = done));
  let last = 0;
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) waiting.get(message.id)?.(message.result);
  };
  const send = (method, params = {}) =>
    new Promise((done) => {
      waiting.set(++last, done);
      socket.send(JSON.stringify({ id: last, method, params }));
    });
  const run = async (expression) =>
    (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
  await send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
  for (let turn = 0; turn < 400 && !(await run("!!window.film && (film.step(0.0001), film.ready)")); turn++)
    await wait(250);
  // Compressed textures and grass photos still arrive after the models.
  for (let turn = 0; turn < 24; turn++) {
    await run("void film.step(0.0001)");
    await wait(250);
  }
  const seconds = await run("film.length");
  await run("(()=>{while(film.step(1/60)<-1/60);})()");

  mkdirSync(OUT, { recursive: true });
  if (STILLS) await takeStills();
  else await render();

  async function takeStills() {
    for (let at = STILLS / 2; at < seconds; at += STILLS) {
      await run(`(()=>{for(let i=0;i<${Math.round(STILLS * 30)};i++)film.step(1/30)})()`);
      const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 85 });
      writeFileSync(
        path.join(OUT, `${String(Math.round(at * 1000)).padStart(6, "0")}.jpg`),
        Buffer.from(data, "base64"),
      );
    }
  }

  async function render() {
    const source = path.join(tmpdir(), `film-${process.pid}.mkv`);
    const blend = `tmix=frames=${OPEN},select='eq(mod(n\\,${OPEN})\\,${OPEN - 1})',setpts=N/${FPS}/TB`;
    const encoder = spawn(
      "ffmpeg",
      [
        "-y",
        "-v",
        "error",
        "-f",
        "image2pipe",
        "-c:v",
        "mjpeg",
        "-r",
        String(FPS * OPEN),
        "-i",
        "-",
        "-vf",
        blend,
        "-r",
        String(FPS),
        "-c:v",
        "libx264",
        "-crf",
        "12",
        "-preset",
        "fast",
        source,
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    const frames = Math.round(seconds * FPS);
    for (let frame = 0; frame < frames; frame++) {
      for (let step = 0; step < STEPS; step++) {
        await run(`void film.step(${1 / (FPS * STEPS)})`);
        if (step >= OPEN) continue;
        const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 96 });
        if (!encoder.stdin.write(Buffer.from(data, "base64")))
          await new Promise((done) => encoder.stdin.once("drain", done));
      }
      if (frame % 60 === 0) console.log(`${frame}/${frames}`);
    }
    encoder.stdin.end();
    await new Promise((done) => encoder.on("close", done));
    await (FILM === "film" ? encode(source, frames / FPS) : encodeOnce(source, frames / FPS));
  }
} finally {
  chrome.kill();
  server.close();
}

function ffmpeg(...args) {
  return new Promise((done, fail) =>
    spawn("ffmpeg", ["-y", "-v", "error", ...args], { stdio: "inherit" }).on("close", (code) =>
      code ? fail(new Error(`ffmpeg ${code}`)) : done(),
    ),
  );
}

/** From black to black, with the charge's march. */
async function encodeOnce(source, seconds) {
  const end = (seconds - 1).toFixed(3);
  await ffmpeg(
    ...["-i", source, "-i", path.join(ROOT, "public/audio/charge.mp3"), "-t", String(seconds)],
    ...["-vf", `fade=in:0:d=0.4,fade=out:st=${end}:d=1,format=yuv420p`, "-af", `afade=out:st=${end}:d=1`],
    ...["-c:v", "libx264", "-crf", "19", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"],
    path.join(OUT, `${FILM}.mp4`),
  );
}

/** Melts the end into the start and writes the web copies and the still. */
async function encode(source, seconds) {
  const body = (seconds - MELT).toFixed(3);
  const loop =
    `[0:v]split[a][b];[a]trim=${MELT}:${seconds.toFixed(3)},setpts=PTS-STARTPTS[main];` +
    `[b]trim=0:${MELT},setpts=PTS-STARTPTS[head];` +
    `[main][head]xfade=transition=fade:duration=${MELT}:offset=${(Number(body) - MELT).toFixed(3)},format=yuv420p[v]`;
  const looped = ["-i", source, "-filter_complex", loop, "-map", "[v]", "-an"];
  await ffmpeg(
    ...looped,
    "-c:v",
    "libx264",
    "-crf",
    "31",
    "-preset",
    "veryslow",
    "-movflags",
    "+faststart",
    path.join(OUT, "charge.mp4"),
  );
  await ffmpeg(
    ...looped,
    "-c:v",
    "libvpx-vp9",
    "-crf",
    "50",
    "-b:v",
    "0",
    "-row-mt",
    "1",
    "-threads",
    "3",
    path.join(OUT, "charge.webm"),
  );
  await ffmpeg(
    "-ss",
    "2.3",
    "-i",
    path.join(OUT, "charge.mp4"),
    "-frames:v",
    "1",
    "-quality",
    "78",
    path.join(OUT, "charge.webp"),
  );
}
