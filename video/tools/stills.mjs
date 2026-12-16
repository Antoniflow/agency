// Renders chosen frames as PNG to check layout: node tools/stills.mjs out/stills 90 210 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [dir, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Agency" });
for (const f of frames) {
  await renderStill({ serveUrl, composition, frame: Number(f), output: path.join(dir, `f${f}.png`), scale: 0.5 });
  console.log("ok", f);
}
