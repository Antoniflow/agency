// Shared parts of the film: the design system's colours and fonts (design/tokens.ts), loaded before the first frame.
import { continueRender, delayRender, staticFile } from "remotion";
import { COLOR as C, FONT } from "../../design/tokens.ts";

export { C, FONT };
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Inter Tight, JetBrains Mono and VT323, all under the SIL Open Font License.
const FACES: [string, string, string][] = [
  ["Grotesk", "inter-tight-latin-400-normal.woff2", "400"], ["Grotesk", "inter-tight-latin-500-normal.woff2", "500"],
  ["Grotesk", "inter-tight-latin-600-normal.woff2", "600"], ["Mono", "jetbrains-mono-latin-300-normal.woff2", "300"],
  ["Mono", "jetbrains-mono-latin-400-normal.woff2", "400"], ["Terminal", "vt323-latin-400-normal.woff2", "400"],
];
let fontsAsked = false;
export const loadFonts = () => {
  if (fontsAsked || typeof document === "undefined") return;
  fontsAsked = true;
  const h = delayRender("fonts");
  Promise.all(FACES.map(([family, file, weight]) =>
    new FontFace(family, `url(${staticFile(`fonts/${file}`)})`, { weight }).load().then((f) => document.fonts.add(f))))
    .then(() => continueRender(h), (e) => { console.error(e); continueRender(h); });
};
