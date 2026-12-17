// The film's cuts and its captions. Cuts fall on the music's bars (100 bpm: a beat is 18 frames, a bar 72).
// Four beats, one idea each: the team, the room, the queue, the brain; then the end card.
import { TAKES } from "./takes.ts";

export const FPS = 30;

export type Part = { id: "team" | "ladder" | "queue" | "clone" | "end"; from: number; length: number };
const CUTS: [Part["id"], number][] = [["team", 0], ["ladder", 324], ["queue", 612], ["clone", 936], ["end", 1224]];
export const TOTAL = 1404; // 46.8 s; the end card holds 6 s
export const PARTS: Part[] = CUTS.map(([id, from], i) => ({ id, from, length: (i + 1 < CUTS.length ? CUTS[i + 1][1] : TOTAL) - from }));

/** A product scene filmed from site/demos (tools/capture.mjs): `speed` times the page's pace, after `lead` frames on
 * the scene's first frame, so its beats land on the words that name them. */
export const CLIPS: Record<string, { speed: number; lead: number; to: number }> = {
  ladder: { speed: 2, lead: 0, to: 18.9 }, // the writing team's answer lands on "the team that knows"
  queue: { speed: 1, lead: 11, to: 11 }, // the click lands on "one click"; the pricing question, reserved, stays
};
/** The capture of each clip: node tools/capture.mjs <id> <w> <h> public/frames/<w|v>/<id> <30 / speed> 0 <to> --bare */
export const captureArgs = (id: string) => [String(FPS / CLIPS[id].speed), "0", String(CLIPS[id].to)];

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
