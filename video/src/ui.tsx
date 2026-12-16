// The film's parts, drawn from the Agency design system (design/DESIGN.md): one flat ground, a key phrase in the
// grotesk, a list that says where the story is, a 1-bit window holding real terminal output. Things arrive on a cut;
// nothing eases or blurs.
import React from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLOR as C, FONT } from "../../design/tokens.ts";
import { Placed, wordAt } from "./timeline";

export { C, FONT };
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Fonts are the system's own files (SIL Open Font License), loaded before the first frame renders.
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

export type Box = { x: number; y: number; w: number; h: number };

// One layout per cut. Wide: the words on the left, the machine on the right. Upright: the words on top, one large
// window below. Upright, nothing meant to be read is under 48 px (the film plays at about 390 px wide on a phone).
// Nothing is set in the bottom 15 % of either frame, where a player's controls sit.
export const useLayout = () => {
  const { width: W, height: H } = useVideoConfig();
  const P = H > W;
  const base = P
    ? { W, H, P, M: 64, k: 2.2, mark: 56, markTop: 130, phrase: 104, colTop: 250, colW: W - 128, rail: 50, mono: 50, lh: 1.27, title: 46, pad: 24, rows: 11 }
    : { W, H, P, M: 96, k: 1.6, mark: 40, markTop: 70, phrase: 124, colTop: 184, colW: 640, rail: 34, mono: 34, lh: 1.36, title: 30, pad: 26, rows: 10 };
  const winH = (rows: number) => Math.ceil(rows * base.mono * base.lh + 4 + base.title * 1.3 + 12 + 3 + 2 * base.pad);
  const win = (rows = base.rows): Box => P
    ? { x: 64, y: 800, w: W - 128, h: winH(rows) }
    : { x: 820, y: Math.round((H - winH(rows)) / 2) - 10, w: 1004, h: winH(rows) };
  return { ...base, win };
};
export type Layout = ReturnType<typeof useLayout>;

// Frame (from the scene's start) at which word i of the scene's narration is spoken.
export const wf = (p: Placed, i: number) => wordAt(p, p.words[i]) - p.from;

// One flat ground, edge to edge: Agency blue for the film, ink for the guard. The dot field steps once a second and
// stays in the machine's area, so text never sits on dots.
export const Ground: React.FC<{ ink?: boolean }> = ({ ink }) => {
  const f = useCurrentFrame();
  const L = useLayout();
  const step = Math.floor(f / 30) % 3;
  return (
    <AbsoluteFill style={{ background: ink ? C.groundInk : C.ground }}>
      {!ink && <Img src={staticFile(`textures/${L.P ? "field-tall" : `field-${step}`}.png`)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", imageRendering: "pixelated", opacity: 0.55,
          maskImage: L.P ? "linear-gradient(to bottom, transparent 770px, #000 770px)" : "linear-gradient(to right, transparent 790px, #000 790px)" }} />}
    </AbsoluteFill>
  );
};

// The name, top left, on every scene before the end card.
export const Wordmark: React.FC<{ ink?: boolean }> = ({ ink }) => {
  const L = useLayout();
  return <div style={{ position: "absolute", left: L.M, top: L.markTop, font: `600 ${L.mark}px/1 ${FONT.grotesk}`, letterSpacing: "-0.01em",
    color: ink ? C.paper : C.ink }}>Agency</div>;
};

// The scene's key phrase, shown whole on the cut: two to four words that add to the voice.
export const Phrase: React.FC<{ children: React.ReactNode; ink?: boolean }> = ({ children, ink }) => {
  const L = useLayout();
  return <div style={{ font: `500 ${L.phrase}px/1.02 ${FONT.grotesk}`, letterSpacing: "-0.015em", color: ink ? C.paper : C.graphite }}>{children}</div>;
};

// The left column (wide) or the top block (upright) that holds the phrase and the list under it.
export const Column: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const L = useLayout();
  return <div style={{ position: "absolute", left: L.M, top: L.colTop, width: L.colW, display: "flex", flexDirection: "column", gap: L.P ? 44 : 56 }}>{children}</div>;
};

// Where the story is: the knowledge ladder, then the learning, then the facts. The item at work is set in ink.
export const LADDER = ["Already written", "The team that knows", "The chief of staff", "You"];
export const LEARNING = ["Every answer scored", "Five right earns a domain", "Audits take it back", "Some never unlock"];
export const FACTS = ["Runs on your machine", "One Python file", "Standard library only", "Made for Claude Code"];
export const Rail: React.FC<{ items: string[]; steps: [number, number][]; ink?: boolean }> = ({ items, steps, ink }) => {
  const f = useCurrentFrame();
  const L = useLayout();
  let on = 0;
  for (const [at, r] of steps) if (f >= at) on = r;
  const h = L.rail * 1.5;
  const fg = ink ? C.chromeLight : C.graphite;
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {items.map((r, i) => (
        <div key={r} style={{ display: "flex", alignItems: "center", gap: L.rail * 0.6, height: h, padding: `0 ${L.rail * 0.4}px`,
          background: i === on ? (ink ? C.paper : C.ink) : "transparent", color: i === on ? (ink ? C.ink : C.paper) : fg,
          borderTop: `1.5px solid ${fg}`, borderBottom: i === items.length - 1 ? `1.5px solid ${fg}` : undefined }}>
          <span style={{ font: `400 ${L.rail * 0.86}px/1 ${FONT.mono}`, width: L.rail * 1.4 }}>{String(i + 1).padStart(2, "0")}</span>
          <span style={{ font: `500 ${L.rail}px/1 ${FONT.grotesk}`, letterSpacing: "0.01em" }}>{r}</span>
        </div>
      ))}
    </div>
  );
};

// Window: ink title bar in the terminal face, grey chrome, a paper pane, the hard shadow. It is there whole on the cut.
// On the ink ground its frame and shadow turn light so the window keeps its edge.
export const Win: React.FC<{ title: string; right?: string; box: Box; ink?: boolean; children: React.ReactNode }> = ({ title, right, box, ink, children }) => {
  const L = useLayout();
  const sh = 8 * L.k;
  const edge = ink ? C.chromeLight : C.ink;
  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, background: C.chrome, border: `2px solid ${edge}`,
      boxShadow: `${sh}px ${sh}px 0 0 ${ink ? C.chrome : C.ink}`, display: "flex", flexDirection: "column" }}>
      <div style={{ height: L.title * 1.3, flex: "none", background: C.ink, color: C.chromeLight, display: "flex", justifyContent: "space-between",
        alignItems: "center", padding: `0 ${L.pad * 0.7}px`, font: `400 ${L.title}px/1 ${FONT.terminal}`, whiteSpace: "nowrap" }}>
        <span>{title}</span><span>{right}</span>
      </div>
      <div style={{ margin: 6, flex: 1, background: C.paper, border: `1.5px solid ${C.ink}`, padding: L.pad, overflow: "hidden", position: "relative" }}>{children}</div>
    </div>
  );
};

// Terminal text. Every line is a real command or a real output of agency.py, verbatim; nothing types on. The
// "python3 .agency/agency.py" in front of a command is set in grey so the verb reads first. Lines wrap at spaces on the mono grid (JetBrains Mono advances 0.6 em); once the pane is full the oldest lines scroll away,
// and everything above the latest command is dimmed, so one command and its result read at a time. A "cut" entry
// marks, in the open, where an output was shortened.
export type Hl = { s: string; from: number; to?: number; kind?: "mark" | "no" | "ok"; keep?: boolean };
export type Entry = { t: string; at: number; cmd?: boolean; cut?: boolean; dim?: boolean; hl?: Hl[] };

const wrap = (text: string, cols: number) => {
  const out: [number, number][] = [];
  let s = 0;
  while (s < text.length) {
    if (text.length - s <= cols) { out.push([s, text.length]); break; }
    const cut = text.lastIndexOf(" ", s + cols);
    if (cut > s) { out.push([s, cut]); s = cut + 1; } else { out.push([s, s + cols]); s += cols; }
  }
  if (!out.length) out.push([0, 0]);
  return out;
};

export const paneSize = (L: Layout, box: Box) => {
  const inner = box.w - 4 - 12 - 3 - 2 * L.pad;
  const innerH = box.h - 4 - L.title * 1.3 - 12 - 3 - 2 * L.pad;
  return { cols: Math.floor(inner / (L.mono * 0.6)), rows: Math.floor(innerH / (L.mono * L.lh) + 0.01) };
};

// Lines a list of entries takes in a box, to size a window to what it holds.
export const linesOf = (L: Layout, box: Box, entries: Entry[]) => {
  const { cols } = paneSize(L, box);
  return entries.reduce((a, e) => a + (e.cut ? 1 : wrap(e.cmd ? "$ " + e.t : e.t, cols).length), 0);
};

// Highlight colours keep one meaning each: orange for what was found, green for right or earned, red for refused or wrong.
const HL = { mark: C.mark, no: C.no, ok: C.ok };
export const PREFIX = "python3 .agency/agency.py";

// With base (the scene's first frame) the entries carry absolute frames: one terminal runs through several scenes.
export const Term: React.FC<{ entries: Entry[]; box: Box; prompt?: boolean; base?: number }> = ({ entries, box, prompt = true, base = 0 }) => {
  const frame = useCurrentFrame();
  const f = frame + base;
  const L = useLayout();
  const { cols, rows } = paneSize(L, box);
  const shown = entries.filter((e) => f >= e.at);
  let current = 0;
  shown.forEach((e, i) => { if (e.cmd) current = i; });
  type Ln = { e: Entry; idx: number; s: number; end: number; first: boolean };
  const lines: (Ln | "prompt")[] = [];
  shown.forEach((e, idx) => {
    if (e.cut) { lines.push({ e, idx, s: 0, end: 0, first: true }); return; }
    const text = e.cmd ? "$ " + e.t : e.t;
    wrap(text, cols).forEach(([s, end], i) => lines.push({ e, idx, s, end, first: i === 0 }));
  });
  const last = shown[shown.length - 1];
  if (prompt && (!last || !last.cmd)) lines.push("prompt");
  const visible = lines.slice(Math.max(0, lines.length - rows));
  const blink = Math.floor(frame / 15) % 2 === 0;
  const cursor = <span style={{ display: "inline-block", width: "0.6em", height: "1.1em", verticalAlign: "-0.22em", background: blink ? C.ink : "transparent" }} />;
  return (
    <div style={{ font: `400 ${L.mono}px/${L.lh} ${FONT.mono}`, color: C.ink, whiteSpace: "pre", fontVariantLigatures: "none", fontFeatureSettings: '"liga" 0, "calt" 0' }}>
      {visible.map((ln, i) => {
        if (ln === "prompt") return <div key="prompt"><span style={{ color: C.blind }}>$</span> {cursor}</div>;
        const old = ln.e.dim || ln.idx < current;
        if (ln.e.cut) {
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "0.5em", color: C.stone, height: `${L.lh}em` }}>
              <span style={{ flex: 1, borderTop: `2px dashed ${C.stone}` }} /><span style={{ fontWeight: 300 }}>{ln.e.t}</span><span style={{ flex: 1, borderTop: `2px dashed ${C.stone}` }} />
            </div>
          );
        }
        const text = ln.e.cmd ? "$ " + ln.e.t : ln.e.t;
        const off = ln.e.cmd ? 2 : 0;
        const marks: [number, number, string][] = [];
        for (const h of ln.e.hl ?? []) {
          if (old && !h.keep) continue;
          if (f < h.from || (h.to !== undefined && f >= h.to)) continue;
          const at = ln.e.t.indexOf(h.s);
          if (at < 0) continue;
          const a = Math.max(ln.s, at + off), b = Math.min(ln.end, at + off + h.s.length);
          if (a < b) marks.push([a, b, HL[h.kind ?? "mark"]]);
        }
        marks.sort((x, y) => x[0] - y[0]);
        const lead = ln.first && ln.e.cmd;
        const isLast = i === visible.length - 1 && ln.e.cmd;
        const quiet = ln.e.cmd && ln.e.t.startsWith(PREFIX) ? 2 + PREFIX.length : 0;
        return (
          <div key={i} style={{ fontWeight: ln.e.cmd ? 400 : 300, color: old ? C.stone : C.ink, minHeight: `${L.lh}em` }}>
            {lead && <span style={{ color: old ? C.stone : C.blind }}>$</span>}
            <Spans text={text} marks={marks} from={lead ? 1 : ln.s} end={ln.end} quiet={old ? 0 : quiet} />
            {isLast && <> {cursor}</>}
          </div>
        );
      })}
    </div>
  );
};

// Part of a line, from one character to another, with the highlights that fall on it.
const Spans: React.FC<{ text: string; marks: [number, number, string][]; from: number; end: number; quiet?: number }> = ({ text, marks, from, end, quiet = 0 }) => {
  const parts: React.ReactNode[] = [];
  let k = from;
  if (quiet > k) {
    const q = Math.min(quiet, end);
    parts.push(<span key="q" style={{ color: C.stone }}>{text.slice(k, q)}</span>);
    k = q;
  }
  marks.forEach(([a, b, bg], j) => {
    if (b <= k) return;
    if (a > k) parts.push(text.slice(k, a));
    parts.push(<span key={j} style={{ background: bg, boxShadow: `0 0 0 3px ${bg}`, color: C.ink }}>{text.slice(Math.max(a, k), b)}</span>);
    k = b;
  });
  parts.push(text.slice(k, end));
  return <>{parts}</>;
};

// Crop marks: a frame drawn only at its four corners.
export const Crop: React.FC<{ color?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ color = C.ink, style, children }) => {
  const L = useLayout();
  const t = 10 * L.k;
  const c = (pos: React.CSSProperties, h: boolean) => <div style={{ position: "absolute", background: color, width: h ? t : 2, height: h ? 2 : t, ...pos }} />;
  return (
    <div style={{ position: "relative", padding: `${14 * L.k}px ${18 * L.k}px`, ...style }}>
      {c({ left: 0, top: 0 }, true)}{c({ left: 0, top: 0 }, false)}{c({ right: 0, top: 0 }, true)}{c({ right: 0, top: 0 }, false)}
      {c({ left: 0, bottom: 0 }, true)}{c({ left: 0, bottom: 0 }, false)}{c({ right: 0, bottom: 0 }, true)}{c({ right: 0, bottom: 0 }, false)}
      {children}
    </div>
  );
};
