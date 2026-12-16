// One narration take per scene. Durations are the recorded takes' lengths in seconds; caption cues are cut at the
// pauses in each take (silence below -38 dB for 0.28 s, or the word timings returned with the take).
export const FPS = 30;
export const INTRO = 30; // frames before the first scene's voice
export const VOICE_IN = 12; // frames between a scene's start and its voice
export const GAP = 21; // frames after a voice ends, before the next scene
export const OUTRO = 105; // frames held on the last scene

export type Cue = [number, number, string];
export type Scene = { voice: string; seconds: number; label: string; cues: Cue[] };

export const SCENES: Scene[] = [
  {
    voice: "s1.mp3", seconds: 8.17, label: "",
    cues: [[0, 4.2, "You build your product alone, with a team of agents."], [4.75, 7.8, "They ask you everything, or they guess."]],
  },
  {
    voice: "s2.mp3", seconds: 9.61, label: "The problem",
    cues: [[0, 2.8, "Their questions pile up across sessions."], [3.3, 6.35, "And what they learn about how you decide"],
      [6.68, 9.3, "is lost when the session ends."]],
  },
  {
    voice: "s3.mp3", seconds: 16.58, label: "One queue",
    cues: [[0, 3.7, "Agency puts every question in one queue,"], [4.34, 6.0, "blocking ones first."],
      [6.38, 9.85, "Each comes with the answer the agent predicts."], [10.4, 12.4, "About one in five is asked blind,"],
      [12.88, 16.3, "so the guess cannot anchor you."]],
  },
  {
    voice: "s4.mp3", seconds: 15.09, label: "Autonomy is earned",
    cues: [[0, 4.6, "Each answer scores a prediction, domain by domain."], [5.04, 7.92, "Five right in a row, two of them blind,"],
      [7.96, 11.24, "and a lower bound of at least one half:"], [11.68, 15.0, "the agent may decide that domain alone."]],
  },
  {
    voice: "s5.mp3", seconds: 9.85, label: "Random audits",
    cues: [[0, 5.43, "About one decision in five still comes back to you as an audit."],
      [6.03, 9.56, "One wrong answer, and the domain is asked again."]],
  },
  {
    voice: "s6.mp3", seconds: 13.98, label: "What stays yours",
    cues: [[0, 3.7, "Money, legal, pricing and releases stay yours;"], [4.05, 5.95, "no streak unlocks them."],
      [6.41, 11.0, "A hook outside the agent's control refuses forged answers,"], [11.35, 13.9, "and any release without your yes."]],
  },
  {
    voice: "s7.mp3", seconds: 7.43, label: "The measure",
    cues: [[0, 2.2, "The panel shows what changed:"], [2.76, 7.03, "first try success, and the cost of each success."]],
  },
  {
    voice: "s8.mp3", seconds: 10.45, label: "Install",
    cues: [[0, 4.79, "Agency is one Python file with no dependencies."],
      [5.15, 10.4, "It runs on your machine, and keeps everything in your repository."]],
  },
  {
    voice: "s9.mp3", seconds: 10.91, label: "",
    cues: [[0, 4.63, "Every number on the page comes with its source and its sample."], [5.17, 5.98, "Agency."],
      [6.43, 10.6, "Build alone, with agents that learn how you decide."]],
  },
];

export type Placed = Scene & { from: number; length: number; voiceFrom: number; voiceTo: number };

export const PLACED: Placed[] = (() => {
  let t = 0;
  return SCENES.map((s, i) => {
    const lead = i === 0 ? INTRO : VOICE_IN;
    const voiceFrames = Math.ceil(s.seconds * FPS);
    const length = lead + voiceFrames + GAP + (i === SCENES.length - 1 ? OUTRO : 0);
    const p = { ...s, from: t, length, voiceFrom: t + lead, voiceTo: t + lead + voiceFrames };
    t += length;
    return p;
  });
})();

export const TOTAL = PLACED[PLACED.length - 1].from + PLACED[PLACED.length - 1].length;

// WebVTT of the same cues, for the page's <track>.
export const vtt = (): string => {
  const ts = (f: number) => {
    const s = f / FPS;
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${sec.toFixed(3).padStart(6, "0")}`;
  };
  const out = ["WEBVTT", ""];
  PLACED.forEach((p) => p.cues.forEach(([a, b, text]) => {
    out.push(`${ts(p.voiceFrom + a * FPS)} --> ${ts(p.voiceFrom + b * FPS)}`, text, "");
  }));
  return out.join("\n");
};
