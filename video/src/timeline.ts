// The film's cuts and its captions. Cuts fall on the music's beat (100 bpm: a beat is 18 frames, a bar 72).
// Each product scene is a run of frames from site/demos (tools/capture.mjs), played faster than the page plays it.
import { TAKES } from "./takes.ts";

export const FPS = 30;

export type Part = { id: "hook" | "ladder" | "queue" | "autonomy" | "guard" | "end"; from: number; length: number };
const CUTS: [Part["id"], number][] = [["hook", 0], ["ladder", 108], ["queue", 378], ["autonomy", 576], ["guard", 918], ["end", 1188]];
export const TOTAL = 1368; // 45.6 s; the end card holds 6 s
export const PARTS: Part[] = CUTS.map(([id, from], i) => ({ id, from, length: (i + 1 < CUTS.length ? CUTS[i + 1][1] : TOTAL) - from }));

/** The part of the frame that carries a product scene: the top 85 % of the wide frame, 81 % of the upright one (a
 * phone's player draws taller controls). Below it is left to a player's controls. */
export const PICTURE = { wide: 918, tall: 1560 };

const clock = (f: number) => {
  const t = f / FPS;
  const m = Math.floor(t / 60), sec = t - m * 60;
  return `00:${String(m).padStart(2, "0")}:${sec.toFixed(3).padStart(6, "0")}`;
};

// Caption cues: one per sentence, split after a comma once a cue holds six words or more; two cues never show at once.
export const cues = () => {
  const out: { from: number; to: number; text: string }[] = [];
  for (const t of TAKES) {
    let cur: [string, number, number][] = [];
    const flush = () => {
      if (!cur.length) return;
      out.push({ from: Math.round((t.at + cur[0][1]) * FPS), to: Math.round((t.at + cur[cur.length - 1][2]) * FPS) + 12, text: cur.map((w) => w[0]).join(" ") });
      cur = [];
    };
    for (const w of t.words) {
      cur.push(w);
      if (/[.?:]$/.test(w[0]) || (/,$/.test(w[0]) && cur.length >= 6)) flush();
    }
    flush();
  }
  out.forEach((c, i) => { if (i + 1 < out.length) c.to = Math.min(c.to, out[i + 1].from); });
  return out;
};

export const vtt = () => "WEBVTT\n\n" + cues().map((c) => `${clock(c.from)} --> ${clock(c.to)}\n${c.text}\n`).join("\n");
