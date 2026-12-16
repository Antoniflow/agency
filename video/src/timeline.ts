// The film is one narration take cut at its pauses (takes.ts), one piece per scene. A scene starts a few frames before
// its piece of voice and ends on the next half beat of the music (100 bpm: a beat is 18 frames) after the voice stops,
// so the voice never pauses longer than about half a second between scenes. The end card holds three seconds.
import { TAKES } from "./takes.ts";

export const FPS = 30;
export const HALF_BEAT = 9;
export const LEAD = 3; // frames from the cut to the start of the scene's piece of voice
export const END_CARD = 90;

export type Word = readonly [string, number, number];
export type Placed = { voice: string; seconds: number; words: readonly Word[]; from: number; length: number; voiceFrom: number };

let at = 0;
export const PLACED: Placed[] = TAKES.map((t, i) => {
  const last = i === TAKES.length - 1;
  const spoken = LEAD + Math.round(t.words[t.words.length - 1][2] * FPS);
  const length = last ? END_CARD : Math.ceil((LEAD + Math.round(t.seconds * FPS)) / HALF_BEAT) * HALF_BEAT;
  const placed = { voice: t.voice, seconds: t.seconds, words: t.words as readonly Word[], from: at, length: Math.max(length, spoken), voiceFrom: at + LEAD };
  at += placed.length;
  return placed;
});
export const TOTAL = at;

// Frame (absolute) at which word w is spoken, and at which it ends.
export const wordAt = (p: Placed, w: Word) => p.voiceFrom + Math.round(w[1] * FPS);
export const wordEnd = (p: Placed, w: Word) => p.voiceFrom + Math.round(w[2] * FPS);

const clock = (f: number) => {
  const t = f / FPS;
  const m = Math.floor(t / 60), sec = t - m * 60;
  return `00:${String(m).padStart(2, "0")}:${sec.toFixed(3).padStart(6, "0")}`;
};

// Caption cues: a new cue after each sentence, and after a comma once a cue holds six words or more.
export const cues = () => {
  const out: { from: number; to: number; text: string }[] = [];
  for (const p of PLACED) {
    let cur: Word[] = [];
    const flush = () => {
      if (!cur.length) return;
      out.push({ from: wordAt(p, cur[0]), to: wordEnd(p, cur[cur.length - 1]) + 9, text: cur.map((w) => w[0]).join(" ") });
      cur = [];
    };
    for (const w of p.words) {
      cur.push(w);
      if (/[.?:]$/.test(w[0]) || (/,$/.test(w[0]) && cur.length >= 6)) flush();
    }
    flush();
  }
  // Each cue ends where the next one starts, so two cues never show at once.
  out.forEach((c, i) => { if (i + 1 < out.length) c.to = Math.min(c.to, out[i + 1].from); });
  return out;
};

export const vtt = () => "WEBVTT\n\n" + cues().map((c) => `${clock(c.from)} --> ${clock(c.to)}\n${c.text}\n`).join("\n");
