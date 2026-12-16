// Captures one demo of site/demos as still frames, headless, from file:// (no server).
// node tools/capture.mjs <demo id> <w> <h> <out dir> <fps> [from s] [to s] [--bare]
//   or: node tools/capture.mjs <demo id> <w> <h> <out dir> at <t1,t2,...> [--bare]
// --bare drops the scene's number, hint and readout and hides its title (the film sets its own, in the same place);
// in the wide frame the scene stays whole inside the picture, 100 px from its right edge. The scene is fitted again. <fps> may be fractional: 30 / speed plays the scene faster.
// Writes f00000.png... (or t<seconds>.png) and readout.json: what the scene's readout says at each frame.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const PW = process.env.PLAYWRIGHT || "@playwright/test";
const { chromium } = require(PW);
const args = process.argv.slice(2);
const bare = args.includes("--bare");
const [id, w, h, out, mode, a, b] = args.filter((x) => x !== "--bare");
const W = +w, H = +h;
mkdirSync(out, { recursive: true });
const stage = resolve(dirname(fileURLToPath(import.meta.url)), "../../site/demos/stage.html");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(pathToFileURL(stage).href + `?film=${id}&w=${W}&h=${H}`);
await page.waitForFunction(() => window.agencyDemosReady);
await page.evaluate(() => window.agencyDemosReady);
await page.evaluate(() => document.fonts.ready);
if (bare) {
  await page.addStyleTag({ content: ".film-n, .film-hint, .film-readout { display: none !important; } .film-title { visibility: hidden; }" +
    ".film-wide .film-stage { right: 100px; width: calc(var(--fw) - 860px); height: calc(var(--fh) - 50px); }" });
  // The scene's timers run on its own clock, so nothing waits on a frame here: the next seek lays it out.
  await page.evaluate(() => { window.dispatchEvent(new Event("resize")); });
}
const dur = await page.evaluate((i) => window.agencyDemos[i].duration, id);
let times;
if (mode === "at") times = a.split(",").map(Number);
else { const fps = +mode, from = a ? +a : 0, to = b ? +b : dur; times = []; for (let i = 0, t = from; t <= to + 1e-9; i++, t = from + i / fps) times.push(+t.toFixed(4)); }
let n = 0;
const said = [];
for (const t of times) {
  const text = await page.evaluate(async ([i, s]) => { await window.agencyDemos[i].seek(s); const r = document.querySelector(".film-readout"); return r ? r.textContent : ""; }, [id, t]);
  said.push([t, text]);
  await page.screenshot({ path: join(out, mode === "at" ? `t${t}.png` : `f${String(n).padStart(5, "0")}.png`) });
  n++;
}
writeFileSync(join(out, "readout.json"), JSON.stringify(said));
console.log(id, "duration", dur, "frames", n, errors.length ? "errors: " + errors.join(" | ") : "");
await browser.close();
