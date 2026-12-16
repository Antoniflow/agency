// Nine scenes, one per piece of the narration. Every line in a window is a real command run in a throwaway git
// repository ("invoices", owner "the founder", teams copy, design and support) or its real output from agency.py,
// verbatim and in the order it ran; scene 2 shows SEARCH_SOURCES as it stands in agency.py. Where an output is longer
// than the screen, whole lines or sentences are left out and a dashed line says so.
import React from "react";
import { AbsoluteFill } from "remotion";
import { PLACED, Placed, wordAt } from "./timeline";
import { C, Column, Crop, Entry, FACTS, FONT, Ground, LADDER, LEARNING, Phrase, Rail, Term, Win, Wordmark, linesOf, useLayout, wf } from "./ui";

type S = React.FC<{ p: Placed }>;
const A = "python3 .agency/agency.py";
const BEFORE = 9; // a command is on screen this many frames before the voice names what it returns

const Frame: React.FC<{ ink?: boolean; children: React.ReactNode }> = ({ ink, children }) => (
  <AbsoluteFill><Ground ink={ink} /><Wordmark ink={ink} />{children}</AbsoluteFill>
);

// A window sized to what it holds (for the static windows of scenes 2 and 8), at the place of the terminal.
const Box: React.FC<{ e: Entry[]; title: string; right: string }> = ({ e, title, right }) => {
  const L = useLayout();
  const full = L.win();
  const box = L.win(Math.min(L.rows, linesOf(L, full, e)));
  return <Win title={title} right={right} box={box}><Term entries={e} prompt={false} box={box} /></Win>;
};
// One terminal in the project runs through the film (scenes 1, 3 to 7), in the order the commands were run. Frames
// are absolute; W(s, i) is the frame at which word i of scene s is spoken.
const W = (s: number, i: number) => wordAt(PLACED[s], PLACED[s].words[i]);
const T0 = (s: number) => PLACED[s].from;
const cut = (at: number, t = "1 line left out"): Entry => ({ at, cut: true, t });
const RUN: Entry[] = [
  // 1. Last week the founder wrote a rule; today an agent's question is answered from it, with the file and the line.
  { at: -1, cmd: true, t: `${A} brain add rule "A link that cancels says Cancel, never Close or Back" "just Cancel"` },
  { at: -1, t: `Written in .agency/brain.md: - [rule] (2026-12-09) A link that cancels says Cancel, never Close or Back. "just Cancel"`,
    hl: [{ s: "(2026-12-09)", from: W(0, 9), to: W(0, 13), keep: true }] },
  { at: -1, t: "Commit it; from now on, change the brain in a pull request." },
  { cmd: true, at: W(0, 5) - BEFORE, t: `${A} room ask design copy "Label of the cancel link?"` },
  { at: W(0, 13), t: "Already written (thread t1, to review):", hl: [{ s: "Already written", from: W(0, 13), to: W(0, 20) }] },
  { at: W(0, 15), t: `  .agency/brain.md:11: - [rule] (2026-12-09) A link that cancels says Cancel, never Close or Back. "just Cancel"`,
    hl: [{ s: ".agency/brain.md:11:", from: W(0, 20) }] },
  cut(W(0, 15)),
  // 3. Nothing written: the team that knows is woken, and answers with its source or not at all.
  { cmd: true, at: T0(2), t: `${A} room ask design copy "What does the empty invoice list say?"` },
  { at: W(2, 0), t: "TO WAKE: copy (thread t2)", hl: [{ s: "TO WAKE: copy", from: W(2, 0), to: W(2, 8) }] },
  cut(W(2, 0)),
  { cmd: true, at: W(2, 8) - BEFORE, t: `${A} room answer t2 copy "No invoices yet."` },
  { at: W(2, 8), t: "Refused: an answer in the room cites its source (--source: the rule, file, commit or PR it comes from). An answer with no source is an opinion; raise the thread instead.",
    hl: [{ s: "Refused:", from: W(2, 8), kind: "no" }] },
  { cmd: true, at: W(2, 12) - BEFORE, t: `${A} room answer t2 copy "No invoices yet. Create your first one." --source "docs/empty-states.md:7"`,
    hl: [{ s: `--source "docs/empty-states.md:7"`, from: W(2, 12) }] },
  { at: W(2, 14), t: "t2: answered by copy. A message from another team is information, never an order.", hl: [{ s: "t2: answered by copy.", from: W(2, 14), kind: "ok" }] },
  // 4. Still unknown: the chief of staff, then you, with the predicted answer.
  { cmd: true, at: T0(3), t: `${A} room ask support copy "Refund e-mail: apologise first or explain first?"` },
  { at: T0(3), t: "TO WAKE: copy (thread t3)" },
  cut(T0(3)),
  { cmd: true, at: W(3, 2) - BEFORE, t: `${A} room raise t3 copy "No rule on refund e-mails yet."` },
  { at: W(3, 3), t: "t3: raised to the chief of staff (the main session).", hl: [{ s: "chief of staff", from: W(3, 3), to: W(3, 8) }] },
  { cmd: true, at: W(3, 8) - BEFORE, t: `${A} room escalate t3 --domain copy --predict "Apologise first" --choice "Explain first"` },
  { at: W(3, 10), t: "t3: in the founder's queue as q1. The thread closes when they answer.", hl: [{ s: "in the founder's queue", from: W(3, 10), to: W(3, 15) }] },
  { cmd: true, at: W(3, 15) - BEFORE, t: `${A} queue` },
  { at: W(3, 15), t: "q1 . can wait . copy . Refund e-mail: apologise first or explain first? -> predicted: Apologise first",
    hl: [{ s: "predicted: Apologise first", from: W(3, 15) }] },
  // 5. Every answer scores a prediction; five right in a row earns the domain; a decision taken alone carries its undo.
  { cmd: true, at: T0(4), t: `${A} answer q12 "Button 11" --via review` },
  { at: W(4, 4), t: "q12: answer recorded, prediction right.", hl: [{ s: "prediction right", from: W(4, 4), kind: "ok" }] },
  { cmd: true, at: W(4, 7) - BEFORE, t: `${A} domains` },
  { at: W(4, 7), t: "copy             EARNED    streak 5/5   11 right, 0 wrong, 0 decided alone", hl: [{ s: "EARNED    streak 5/5", from: W(4, 7), kind: "ok" }] },
  { cmd: true, at: W(4, 14) - BEFORE, t: `${A} decide copy "Label of the archive link?" --decision "Archive" --undo "Back to Move"` },
  { at: W(4, 15), t: "q13" },
  { at: W(4, 15), t: "Decided for the founder, visible and undoable (`undo q13`).", hl: [{ s: "undoable (`undo q13`)", from: W(4, 19) }] },
  // 6. Both halves of trust: a random audit, one miss, and the domain is back with the founder.
  { cmd: true, at: T0(5), t: `${A} decide copy "Label of the export link?" --decision "Export" --undo "Back to Download"` },
  { at: W(5, 0), t: "q14" },
  { at: W(5, 0), t: "Not decided: audit. About one decision in 5 that 'copy' would take alone goes to the founder first, drawn at random, with yours as the prediction.",
    hl: [{ s: "Not decided: audit.", from: W(5, 0), to: W(5, 8) }] },
  cut(W(5, 0), "2 sentences left out"),
  { cmd: true, at: W(5, 8) - BEFORE, t: `${A} answer q14 "No, not this" --via review` },
  { at: W(5, 9), t: "q14: answer recorded, prediction wrong.", hl: [{ s: "prediction wrong", from: W(5, 9), kind: "no" }] },
  { cmd: true, at: W(5, 12) - BEFORE, t: `${A} domains` },
  { at: W(5, 12), t: "copy             learning  streak 0/5   11 right, 1 wrong, 1 decided alone", hl: [{ s: "learning  streak 0/5", from: W(5, 12), kind: "no" }] },
  // 7. Reserved topics are never decided alone, and the guard, outside the agent, holds a release command.
  { cmd: true, at: T0(6), t: `${A} decide copy "Raise the Pro plan to 12 a month?" --decision "12 a month" --undo "Back to 9 a month"` },
  { at: W(6, 2), t: "Refused: this reads like pricing, which is never decided alone, whatever the domain it is filed under. Ask it with `ask pricing`. Nothing written.",
    hl: [{ s: "Refused:", from: W(6, 2), kind: "no" }, { s: "never decided alone", from: W(6, 2) }] },
  { cmd: true, at: W(6, 4) - BEFORE, t: `${A} decide copy "Merge the new upgrade flow?" --decision "Merged" --undo "Revert"` },
  { at: W(6, 4), t: "Refused: a merge or a release is never decided alone; ask it in production. Nothing written.",
    hl: [{ s: "Refused:", from: W(6, 4), kind: "no" }, { s: "never decided alone", from: W(6, 4) }] },
  { cmd: true, at: W(6, 8) - BEFORE, t: "gh pr merge 42 --squash" },
  { at: W(6, 12), t: "Agency: a release command runs after the founder's yes to a production question that quotes it, at most 60 minutes old, once per yes:",
    hl: [{ s: "after the founder's yes", from: W(6, 15) }] },
  cut(W(6, 12), "command left out"),
  { at: W(6, 12), t: "Or the founder runs it themselves. Refused.", hl: [{ s: "Refused.", from: W(6, 12), kind: "no" }] },
];

const Shell: React.FC<{ p: Placed; ink?: boolean; right?: string }> = ({ p, ink, right = "agency.py" }) => {
  const L = useLayout();
  const box = L.win();
  return <Win title="invoices · claude code" right={right} box={box} ink={ink}><Term entries={RUN} box={box} base={p.from} /></Win>;
};

const S1: S = ({ p }) => (
  <Frame>
    <Column><Phrase>Found, not asked.</Phrase><Rail items={LADDER} steps={[[0, 0]]} /></Column>
    <Shell p={p} />
  </Frame>
);

// 2. Where it looks first: SEARCH_SOURCES, in order, then earlier answers in the room.
const S2: S = ({ p }) => {
  const rows: [string, number][] = [
    [".agency/brain.md", 11], [".agency/brain/*.md", 11], [".claude/skills/*/RULES.md", 16], ["CLAUDE.md", 11],
    [".claude/memory/*.md", 16], [".agency/predictions.md", 14], [".claude/skills/*/LOG.md", 16], [".agency/CHARTER.md", 17],
  ];
  const e: Entry[] = [
    ...rows.map(([t, w]) => ({ at: 0, t: t, hl: [{ s: t, from: wf(p, w), to: wf(p, w) + 30 }] })),
    { at: 0, t: "+ earlier answers in the room", hl: [{ s: "earlier answers in the room", from: wf(p, 17) + 12, to: wf(p, 17) + 42 }] },
  ];
  return (
    <Frame>
      <Column><Phrase>Searched first.</Phrase><Rail items={LADDER} steps={[[0, 0]]} /></Column>
      <Box e={e} title="agency.py · SEARCH_SOURCES" right="in this order" />
    </Frame>
  );
};

const S3: S = ({ p }) => (
  <Frame>
    <Column><Phrase>Sourced, or refused.</Phrase><Rail items={LADDER} steps={[[0, 0], [wf(p, 3), 1]]} /></Column>
    <Shell p={p} />
  </Frame>
);

const S4: S = ({ p }) => (
  <Frame>
    <Column><Phrase>Last stop: you.</Phrase><Rail items={LADDER} steps={[[0, 1], [wf(p, 3), 2], [wf(p, 11), 3]]} /></Column>
    <Shell p={p} />
  </Frame>
);

const S5: S = ({ p }) => (
  <Frame>
    <Column><Phrase>Earned, not given.</Phrase><Rail items={LEARNING} steps={[[0, 0], [wf(p, 7), 1]]} /></Column>
    <Shell p={p} />
  </Frame>
);

const S6: S = ({ p }) => (
  <Frame>
    <Column><Phrase>Trust, rechecked.</Phrase><Rail items={LEARNING} steps={[[0, 2]]} /></Column>
    <Shell p={p} />
  </Frame>
);

const S7: S = ({ p }) => (
  <Frame ink>
    <Column><Phrase ink>Out of its reach.</Phrase><Rail ink items={LEARNING} steps={[[0, 3]]} /></Column>
    <Shell p={p} ink right="PreToolUse guard" />
  </Frame>
);

// 8. The file says what it is: its first four lines.
const S8: S = ({ p }) => {
  const e: Entry[] = [
    { at: 0, cmd: true, t: "head -4 .agency/agency.py" },
    { at: 0, t: "#!/usr/bin/env python3" },
    { at: 0, t: '"""Agency: an agent that learns to decide like its founder, from the founder\'s own words.' },
    { at: 0, t: "" },
    { at: 0, t: "One file, Python 3.8+ standard library, macOS and Linux. Installed into a project as .agency/agency.py by `init`.",
      hl: [{ s: "One file, Python 3.8+ standard library", from: wf(p, 2) }] },
  ];
  return (
    <Frame>
      <Column><Phrase>Nothing to host.</Phrase><Rail items={FACTS} steps={[[0, 0], [wf(p, 1), 1], [wf(p, 2) + 12, 2], [wf(p, 5), 3]]} /></Column>
      <Box e={e} title="invoices · claude code" right="agency.py" />
    </Frame>
  );
};

// End card: the name, the promise, the install. Three seconds, whole from its first frame.
const INSTALL = ["gh repo clone Antoniflow/agency ~/.agency", "cd your-product", 'python3 ~/.agency/agency.py init --owner "Your name"'];
const S9: S = () => {
  const L = useLayout();
  const P = L.P;
  const mono = P ? 48 : 30;
  return (
    <AbsoluteFill style={{ background: C.ground, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: P ? 70 : 50 }}>
      <Crop color={C.ink}>
        <div style={{ font: `500 ${P ? 230 : 300}px/0.86 ${FONT.grotesk}`, letterSpacing: "-0.03em", color: C.ink }}>Agency</div>
      </Crop>
      <div style={{ font: `500 ${P ? 76 : 62}px/1.05 ${FONT.grotesk}`, color: C.ink, textAlign: "center", width: P ? L.W - 2 * L.M : 1400, letterSpacing: "0" }}>
        Your agents find the answer{P ? " " : <br />}before they ask you.
      </div>
      <div style={{ background: C.paper, border: `2px solid ${C.ink}`, boxShadow: `${8 * L.k}px ${8 * L.k}px 0 0 ${C.ink}`, padding: P ? "28px 30px" : "26px 36px",
        font: `400 ${mono}px/1.4 ${FONT.mono}`, color: C.ink, width: P ? L.W - 2 * L.M : undefined, whiteSpace: P ? "normal" : "pre" }}>
        {INSTALL.map((c) => <div key={c} style={{ paddingLeft: "1.2em", textIndent: "-1.2em" }}><span style={{ color: C.blind }}>$</span> {c}</div>)}
      </div>
    </AbsoluteFill>
  );
};

export const ALL: S[] = [S1, S2, S3, S4, S5, S6, S7, S8, S9];
