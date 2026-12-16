import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, SANS, SERIF, MONO, Rise, Shot, Ring, Spring, Terminal, Typed, Fictional, Label, useIn, useOut, s } from "./ui";

// Every scene gets `v`: seconds into its narration take, to frames into the scene.
type P = { v: (sec: number) => number; label: string };

const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", ...style }}>{children}</AbsoluteFill>
);

// 1. The founder and the agents.
export const S1: React.FC<P> = ({ v }) => {
  const f = useCurrentFrame();
  const agents = 6;
  const cx = 960, cy = 340;
  const pts = Array.from({ length: agents }, (_, i) => {
    const a = ((-160 + 28 * i) * Math.PI) / 180;
    return [cx + 560 * Math.cos(a), cy + 230 * Math.sin(a)];
  });
  const dim = interpolate(f, [v(4.6), v(5.2)], [1, 0.42], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {pts.map(([x, y], i) => {
          const a = useIn(8 + i * 5, 20);
          return <line key={i} x1={cx} y1={cy + 130} x2={x} y2={y} stroke={C.rule} strokeWidth={2} opacity={a} />;
        })}
        {pts.map(([x, y], i) => {
          const start = v(4.9) + i * 7;
          const t = interpolate(f, [start, start + 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const loop = f > start + 34 ? ((f - start - 34) % 46) / 46 : t;
          const p = f < start ? -1 : loop;
          if (p < 0) return null;
          const px = x + (cx - x) * p, py = y + (cy + 130 - y) * p;
          return (
            <g key={`q${i}`} opacity={Math.sin(Math.PI * p)}>
              <circle cx={px} cy={py} r={17} fill={C.warn} />
              <text x={px} y={py + 7} textAnchor="middle" fontFamily={SANS} fontSize={21} fontWeight={700} fill="#141414">?</text>
            </g>
          );
        })}
      </svg>
      {pts.map(([x, y], i) => (
        <Spring key={i} at={8 + i * 5} style={{ position: "absolute", left: x - 34, top: y - 34 }}>
          <div style={{ width: 68, height: 68, borderRadius: 34, background: C.soft, border: `2px solid ${C.rule}`, display: "flex",
            alignItems: "center", justifyContent: "center", fontFamily: SANS, fontSize: 17, color: C.muted }}>agent</div>
        </Spring>
      ))}
      <Spring at={4} style={{ position: "absolute", left: cx - 52, top: cy + 78 }}>
        <div style={{ width: 104, height: 104, borderRadius: 52, background: C.accent, display: "flex", alignItems: "center",
          justifyContent: "center", fontFamily: SANS, fontSize: 26, fontWeight: 700, color: "#0f1c2c" }}>you</div>
      </Spring>
      <div style={{ position: "absolute", top: 600, width: "100%", textAlign: "center", fontFamily: SERIF, color: C.text }}>
        <div style={{ opacity: dim }}>
          <Rise at={v(0.1)}><div style={{ fontSize: 76, lineHeight: 1.15 }}>You build your product alone,</div></Rise>
          <Rise at={v(1.7)}><div style={{ fontSize: 76, lineHeight: 1.15 }}>with a team of agents.</div></Rise>
        </div>
        <Rise at={v(4.8)}><div style={{ fontSize: 60, marginTop: 26, color: C.warn, fontStyle: "italic" }}>They ask you everything, or they guess.</div></Rise>
      </div>
    </AbsoluteFill>
  );
};

const SESSIONS: [string, string[], string][] = [
  ["onboarding", ["Keep rows with no client e-mail?", "Import the old invoices too?"], "Mara keeps data, then asks for what is missing"],
  ["copy", ["Label of the cancel link?", "Subject of the invoice e-mail?"], "Mara prefers short, plain labels"],
  ["pricing", ["A yearly plan with two months free?"], "Mara decides prices herself"],
  ["design", ["Sample invoice or blank form?", "Due date on the card?"], "Mara likes a first result before a form"],
  ["back-end", ["Retry a failed payment once or three times?"], "Mara wants fewer e-mails to clients"],
  ["release", ["Merge the import branch now?"], "Mara reads every release first"],
];

// 2. Questions pile up; what was learned ends with the session.
export const S2: React.FC<P> = ({ v, label }) => {
  const f = useCurrentFrame();
  const W = 520, H = 300;
  return (
    <AbsoluteFill>
      <Label text={label} /><Fictional />
      <div style={{ position: "absolute", left: 120, top: 150, display: "grid", gridTemplateColumns: `repeat(3, ${W}px)`, gap: 40 }}>
        {SESSIONS.map(([dom, qs, learned], i) => {
          const end = v(6.7) + i * 4;
          const gone = interpolate(f, [end, end + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <Rise key={dom} at={i * 3} dist={14}>
              <div style={{ width: W, height: H, background: C.panel, borderRadius: 18, border: `1.5px solid ${C.rule}`, padding: "22px 26px",
                boxSizing: "border-box", opacity: 1 - 0.55 * gone, position: "relative" }}>
                <div style={{ fontFamily: SANS, fontSize: 19, color: C.muted, display: "flex", justifyContent: "space-between" }}>
                  <span>Session {i + 1} · {dom}</span>
                  <span style={{ color: gone > 0.5 ? C.err : C.ok }}>{gone > 0.5 ? "ended" : "working"}</span>
                </div>
                {qs.map((q, j) => (
                  <Rise key={q} at={v(0.2) + i * 5 + j * 16} dist={10}>
                    <div style={{ marginTop: 14, fontFamily: SANS, fontSize: 22, color: C.text, background: C.soft, border: `1.5px solid ${C.warn}55`,
                      borderRadius: 12, padding: "10px 14px" }}>{q}</div>
                  </Rise>
                ))}
                <Rise at={v(3.4) + i * 4} dist={8} style={{ position: "absolute", left: 26, right: 26, bottom: 20 }}>
                  <div style={{ fontFamily: SANS, fontSize: 19, color: C.ok, opacity: 1 - gone, textDecoration: gone > 0.3 ? "line-through" : "none" }}>
                    Learned: {learned}
                  </div>
                </Rise>
              </div>
            </Rise>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// 3. One queue, blocking first, each with a prediction; one in five asked blind (real panel, To decide).
const DECIDE_ORIGIN: [number, number] = [700, 553];
export const S3: React.FC<P> = ({ v, label }) => {
  const f = useCurrentFrame();
  const rows = [
    ["Can wait", "Sample invoice or blank form?", C.muted],
    ["Reserved to you", "A yearly plan with two months free?", C.warn],
    ["Can wait", "Due date on the card?", C.muted],
    ["Blocks a session", "Keep rows with no client e-mail?", C.err],
    ["Can wait", "Label of the cancel link?", C.muted],
  ] as const;
  const order = [1, 2, 3, 0, 4]; // final slot of each row: the blocking one goes first
  const sort = interpolate(f, [v(4.3), v(5.4)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const queueOut = useOut(v(6.2), 16);
  const shotIn = useIn(v(6.3), 22);
  return (
    <AbsoluteFill>
      <Label text={label} /><Fictional />
      <div style={{ position: "absolute", left: 460, top: 170, width: 1000, opacity: queueOut }}>
        <Rise at={2}><div style={{ fontFamily: SANS, fontSize: 24, color: C.muted, marginBottom: 18 }}>One queue, every session</div></Rise>
        {rows.map(([tag, q, col], i) => {
          const arrive = interpolate(f, [v(0.3) + i * 8, v(0.3) + i * 8 + 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const fromX = (i % 2 ? 1 : -1) * 700;
          const y = interpolate(sort, [0, 1], [i * 104, order[i] * 104]);
          return (
            <div key={q} style={{ position: "absolute", top: 50 + y, left: 0, width: 1000, opacity: arrive,
              transform: `translateX(${(1 - arrive) * fromX}px)` }}>
              <div style={{ background: C.panel, border: `1.5px solid ${tag === "Blocks a session" && sort > 0.5 ? C.err : C.rule}`, borderRadius: 16,
                padding: "16px 24px", display: "flex", gap: 24, alignItems: "baseline" }}>
                <span style={{ fontFamily: SANS, fontSize: 20, color: col, width: 190, fontWeight: 600 }}>{tag}</span>
                <span style={{ fontFamily: SANS, fontSize: 27, color: C.text }}>{q}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 450, top: 112, opacity: shotIn, transform: `translateY(${(1 - shotIn) * 20}px)` }}>
        <Shot src="decide.png" crop={[700, 553, 1470, 1160]} width={1000}>
          {(k) => (
            <>
              <Ring k={k} origin={DECIDE_ORIGIN} box={[738, 591, 230, 36]} at={v(6.6)} out={v(7.8)} color={C.err} />
              <Ring k={k} origin={DECIDE_ORIGIN} box={[744, 959, 333, 79]} at={v(7.6)} out={v(10.2)} />
              <Ring k={k} origin={DECIDE_ORIGIN} box={[744, 692, 990, 128]} at={v(10.5)} />
            </>
          )}
        </Shot>
      </div>
      <Rise at={v(7.7)} out={v(10.2)} style={{ position: "absolute", left: 1490, top: 560, width: 330 }}>
        <div style={{ fontFamily: SANS, fontSize: 24, color: C.accent, lineHeight: 1.35 }}>The first button is the answer the agent predicted</div>
      </Rise>
      <Rise at={v(10.7)} style={{ position: "absolute", left: 1490, top: 300, width: 330 }}>
        <div style={{ fontFamily: SANS, fontSize: 24, color: C.accent, lineHeight: 1.35 }}>Asked blind: no prediction on screen, choices in a fixed order</div>
      </Rise>
    </AbsoluteFill>
  );
};

const Dot: React.FC<{ state: "empty" | "right" | "wrong"; blind?: boolean; size?: number }> = ({ state, blind, size = 74 }) => (
  <div style={{ width: size, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
    <div style={{ width: size, height: size, borderRadius: size / 2, boxSizing: "border-box",
      background: state === "right" ? C.ok : state === "wrong" ? C.err : "transparent",
      border: `3px solid ${state === "empty" ? C.rule : state === "right" ? C.ok : C.err}` }} />
    <div style={{ fontFamily: SANS, fontSize: 21, color: C.accent, height: 26, opacity: blind ? 1 : 0 }}>blind</div>
  </div>
);

// 4. The gate: five right in a row, two blind, Wilson bound; then a decision taken alone, with its undo.
export const S4: React.FC<P> = ({ v, label }) => {
  const f = useCurrentFrame();
  const filled = Math.floor(interpolate(f, [v(5.0), v(6.5)], [0, 5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const blindOn = f > v(6.75);
  const partOut = useOut(v(11.4), 16);
  const shotIn = useIn(v(11.6), 22);
  const ledger = [
    ["copy", "Main button on a new invoice?", "Send invoice", "Send invoice", "right"],
    ["design", "Show the due date on the card?", "Always", "Only when it is late", "wrong"],
    ["copy", "Button to add a client?", "New client", "New client", "right"],
  ];
  return (
    <AbsoluteFill>
      <Label text={label} /><Fictional />
      <div style={{ opacity: partOut }}>
        <div style={{ position: "absolute", left: 140, top: 200, width: 1640 }}>
          {ledger.map(([d, q, p, a, r], i) => (
            <Rise key={q} at={v(0.3) + i * 14} dist={10}>
              <div style={{ display: "flex", gap: 22, fontFamily: MONO, fontSize: 21, color: C.muted, padding: "10px 0", whiteSpace: "nowrap", borderBottom: `1px solid ${C.rule}` }}>
                <span style={{ width: 110, color: C.text }}>{d}</span>
                <span style={{ width: 480 }}>{q}</span>
                <span style={{ width: 380 }}>predicted: {p}</span>
                <span style={{ width: 440 }}>actual: {a}</span>
                <span style={{ color: r === "right" ? C.ok : C.err }}>{r}</span>
              </div>
            </Rise>
          ))}
        </div>
        <Rise at={v(4.9)} style={{ position: "absolute", left: 160, top: 470 }}>
          <div style={{ fontFamily: SANS, fontSize: 30, color: C.text, marginBottom: 22 }}>copy</div>
          <div style={{ display: "flex", gap: 30 }}>
            {[0, 1, 2, 3, 4].map((i) => <Dot key={i} state={i < filled ? "right" : "empty"} blind={blindOn && (i === 1 || i === 3)} />)}
          </div>
        </Rise>
        <Rise at={v(8.0)} style={{ position: "absolute", left: 820, top: 480, width: 940 }}>
          <div style={{ fontFamily: SERIF, fontSize: 46, color: C.text, lineHeight: 1.3 }}>
            Lower end of the 95 % Wilson interval <span style={{ color: C.accent }}>≥ 0.5</span>
          </div>
          <div style={{ fontFamily: SANS, fontSize: 26, color: C.muted, marginTop: 18, lineHeight: 1.5 }}>
            5 right of 5: 0.57, passes. 6 right of 7: 0.49, not yet.
          </div>
        </Rise>
      </div>
      <div style={{ position: "absolute", left: 360, top: 200, opacity: shotIn, transform: `translateY(${(1 - shotIn) * 20}px)` }}>
        <Rise at={v(11.7)}><div style={{ fontFamily: SANS, fontSize: 28, color: C.ok, marginBottom: 24 }}>copy: the agent decides alone, and says how to undo it</div></Rise>
        <Shot src="decide.png" crop={[700, 1735, 1470, 300]} width={1200}>
          {(k) => <Ring k={k} origin={[700, 1735]} box={[2006, 1911, 118, 77]} at={v(13.2)} color={C.ok} />}
        </Shot>
      </div>
    </AbsoluteFill>
  );
};

// 5. Audits: one decision in five goes back to the founder; one wrong answer resets the domain.
export const S5: React.FC<P> = ({ v, label }) => {
  const f = useCurrentFrame();
  const shotOut = useOut(v(5.5), 14);
  const wrongAt = v(7.0);
  const resetAt = v(8.1);
  return (
    <AbsoluteFill>
      <Label text={label} /><Fictional />
      <div style={{ position: "absolute", left: 270, top: 260, opacity: shotOut }}>
        <Rise at={4}>
          <Shot src="decide.png" crop={[700, 1110, 1470, 260]} width={1380}>
            {(k) => (
              <>
                <Ring k={k} origin={[700, 1110]} box={[744, 1229, 432, 76]} at={v(1.4)} />
                <Ring k={k} origin={[700, 1110]} box={[1194, 1229, 197, 76]} at={v(3.2)} color={C.warn} />
              </>
            )}
          </Shot>
        </Rise>
        <Rise at={v(1.6)}>
          <div style={{ fontFamily: SANS, fontSize: 27, color: C.muted, marginTop: 30, width: 1380, lineHeight: 1.45 }}>
            Drawn at random, about one in five. Any answer but the decision counts as wrong; no session judges it.
          </div>
        </Rise>
      </div>
      <Rise at={v(6.1)} style={{ position: "absolute", left: 520, top: 330 }}>
        <div style={{ fontFamily: SANS, fontSize: 30, color: C.text, marginBottom: 26 }}>copy</div>
        <div style={{ display: "flex", gap: 34, alignItems: "flex-start" }}>
          {[0, 1, 2, 3, 4].map((i) => <Dot key={i} state={f >= resetAt ? "empty" : "right"} size={86} />)}
          <div style={{ width: 2, height: 86, background: C.rule, margin: "0 10px" }} />
          <Spring at={wrongAt}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <Dot state="wrong" size={86} />
              <div style={{ fontFamily: SANS, fontSize: 21, color: C.err, marginTop: -38 }}>audit: no</div>
            </div>
          </Spring>
        </div>
        <Rise at={resetAt + 4}>
          <div style={{ fontFamily: SANS, fontSize: 30, color: C.warn, marginTop: 34 }}>streak 0 of 5: the agent asks you again</div>
        </Rise>
      </Rise>
    </AbsoluteFill>
  );
};

const RESERVED = ["money", "legal", "pricing", "production", "irreversible"];
const GUARD_MERGE = "Agency: a release command runs after Mara's yes to a production question that quotes it, at most 60 minutes old, once per yes. Refused.";
const GUARD_LEDGER = "Agency: Agency's own state (its code, config, ledger, queue) is written by agency.py only. Refused.";

// 6. Reserved domains, and the guard: real refusals from the hook, cut to their first sentence.
export const S6: React.FC<P> = ({ v, label }) => {
  const f = useCurrentFrame();
  const bounce = interpolate(f, [v(4.1), v(4.9), v(5.4)], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const chipsOut = useOut(v(6.2), 16);
  const termIn = useIn(v(6.4), 18);
  return (
    <AbsoluteFill>
      <Label text={label} />
      <div style={{ opacity: chipsOut }}>
        <div style={{ position: "absolute", top: 300, width: "100%", display: "flex", justifyContent: "center", gap: 26 }}>
          {RESERVED.map((d, i) => (
            <Spring key={d} at={v(0.2) + i * 7}>
              <div style={{ fontFamily: SANS, fontSize: 36, color: C.warn, border: `2.5px solid ${C.warn}`, borderRadius: 999, padding: "14px 34px" }}>{d}</div>
            </Spring>
          ))}
        </div>
        <Rise at={v(3.9)} style={{ position: "absolute", top: 480, width: "100%", display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, transform: `translateY(${-bounce * 70}px)` }}>
            {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ width: 46, height: 46, borderRadius: 23, background: C.ok }} />)}
            <div style={{ fontFamily: SANS, fontSize: 30, color: bounce > 0.4 ? C.err : C.muted, marginLeft: 18 }}>
              {f > v(4.9) ? "unlocks nothing here" : "a streak"}
            </div>
          </div>
        </Rise>
        <Rise at={v(4.6)} style={{ position: "absolute", top: 600, width: "100%", textAlign: "center" }}>
          <div style={{ fontFamily: SERIF, fontSize: 46, color: C.text }}>Reserved to you, always. Asked one at a time, never in bulk.</div>
        </Rise>
      </div>
      <div style={{ position: "absolute", left: 210, top: 170, opacity: termIn, transform: `translateY(${(1 - termIn) * 20}px)` }}>
        <Terminal title="The agent's shell: each tool call goes through the guard first" width={1500}>
          <div><span style={{ color: C.muted }}>$ </span><Typed text="echo right >> .agency/predictions.md" at={v(6.6)} /></div>
          <Rise at={v(8.0)} dist={6}><div style={{ color: C.err, marginBottom: 20 }}>{GUARD_LEDGER}</div></Rise>
          <div><span style={{ color: f > v(9.1) ? C.muted : "transparent" }}>$ </span><Typed text="gh pr merge 42 --squash" at={v(9.2)} /></div>
          <Rise at={v(10.4)} dist={6}><div style={{ color: C.err }}>{GUARD_MERGE}</div></Rise>
        </Terminal>
        <Rise at={v(11.4)}>
          <div style={{ fontFamily: SANS, fontSize: 26, color: C.muted, marginTop: 30, width: 1500, lineHeight: 1.45 }}>
            A Claude Code hook that runs before every tool call, outside the agent's control. Exit code 2: the call never runs.
          </div>
        </Rise>
      </div>
    </AbsoluteFill>
  );
};

// 7. The measure (real panel, Teams, Results; fictional transcripts).
export const S7: React.FC<P> = ({ v, label }) => (
  <AbsoluteFill>
    <Label text={label} /><Fictional />
    <div style={{ position: "absolute", left: 300, top: 190 }}>
      <Rise at={4}>
        <Shot src="results.png" crop={[714, 550, 1454, 485]} width={1320}>
          {(k) => (
            <>
              <Ring k={k} origin={[714, 550]} box={[744, 635, 1340, 50]} at={v(0.4)} out={v(2.7)} />
              <Ring k={k} origin={[714, 550]} box={[744, 760, 1390, 62]} at={v(2.8)} color={C.ok} />
              <Ring k={k} origin={[714, 550]} box={[744, 902, 1390, 62]} at={v(4.4)} color={C.ok} />
            </>
          )}
        </Shot>
      </Rise>
      <Rise at={v(3.2)}>
        <div style={{ fontFamily: SANS, fontSize: 26, color: C.muted, marginTop: 30, width: 1320, lineHeight: 1.45 }}>
          Read from your Claude Code transcripts, on your machine, the last 14 days against the 14 before.
        </div>
      </Rise>
    </div>
  </AbsoluteFill>
);

const TREE = [
  ["your-product/", 0, C.text], [".agency/", 1, C.text], ["agency.py", 2, C.accent], ["brain.md", 2, C.muted], ["predictions.md", 2, C.muted],
  ["CHARTER.md", 2, C.muted], [".claude/settings.json", 1, C.muted],
] as const;

// 8. Install: the real commands from the README.
export const S8: React.FC<P> = ({ v, label }) => (
  <AbsoluteFill>
    <Label text={label} />
    <div style={{ position: "absolute", left: 120, top: 190 }}>
      <Rise at={4}>
        <Terminal title="Terminal" width={1080}>
          <div><span style={{ color: C.muted }}>$ </span><Typed text="gh repo clone Antoniflow/agency ~/.agency" at={v(0.3)} cps={44} /></div>
          <div><span style={{ color: C.muted }}>$ </span><Typed text="cd your-product" at={v(1.5)} cps={44} /></div>
          <div><span style={{ color: C.muted }}>$ </span><Typed text={'python3 ~/.agency/agency.py init --owner "Mara"'} at={v(2.1)} cps={44} /></div>
          <div><span style={{ color: C.muted }}>$ </span><Typed text="python3 .agency/agency.py doctor" at={v(3.4)} cps={44} /></div>
          <div><span style={{ color: C.muted }}>$ </span><Typed text="claude" at={v(4.4)} cps={44} /></div>
        </Terminal>
      </Rise>
      <Rise at={v(1.0)}>
        <div style={{ fontFamily: SANS, fontSize: 26, color: C.muted, marginTop: 30 }}>A single Python file, standard library only. It makes no network call.</div>
      </Rise>
    </div>
    <div style={{ position: "absolute", left: 1300, top: 220, fontFamily: MONO, fontSize: 30, lineHeight: 1.75 }}>
      {TREE.map(([name, depth, col], i) => (
        <Rise key={name} at={v(5.2) + i * 6} dist={8}>
          <div style={{ paddingLeft: depth * 38, color: col }}>{name}</div>
        </Rise>
      ))}
      <Rise at={v(7.6)}>
        <div style={{ fontFamily: SANS, fontSize: 24, color: C.muted, marginTop: 22, width: 480, lineHeight: 1.45 }}>
          Ledgers are plain Markdown, committed with your product.
        </div>
      </Rise>
    </div>
  </AbsoluteFill>
);

// 9. Sources, then the name.
export const S9: React.FC<P> = ({ v }) => {
  const cardOut = useOut(v(4.9), 16);
  return (
    <AbsoluteFill>
      <Center style={{ opacity: cardOut }}>
        <Rise at={v(0.2)}>
          <div style={{ background: C.panel, border: `1.5px solid ${C.rule}`, borderRadius: 18, padding: "34px 44px", width: 1180 }}>
            <div style={{ fontFamily: SERIF, fontSize: 44, color: C.text, lineHeight: 1.35 }}>
              An agent right half the time earns a domain within 54 answers in <span style={{ color: C.accent }}>4.9 %</span> of runs.
            </div>
            <Rise at={v(2.0)}>
              <div style={{ fontFamily: MONO, fontSize: 23, color: C.muted, marginTop: 22 }}>
                Simulated: 100,000 runs, seed 1. Source: tools/gate_sim.py
              </div>
            </Rise>
          </div>
        </Rise>
      </Center>
      <Center>
        <Rise at={v(5.1)} dist={14}><div style={{ fontFamily: SERIF, fontSize: 150, color: C.text, letterSpacing: -2 }}>Agency</div></Rise>
        <Rise at={v(6.4)}><div style={{ fontFamily: SERIF, fontSize: 46, color: C.muted, marginTop: 6, fontStyle: "italic" }}>Build alone, with agents that learn how you decide.</div></Rise>
        <Rise at={v(9.0)}><div style={{ fontFamily: SANS, fontSize: 22, color: C.muted, marginTop: 70 }}>For Claude Code · MIT licence · The panels in this video show fictional demo data</div></Rise>
      </Center>
    </AbsoluteFill>
  );
};

export const ALL = [S1, S2, S3, S4, S5, S6, S7, S8, S9];
