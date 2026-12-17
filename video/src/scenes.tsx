// The film's scenes. Two are filmed from the page's product demos (site/demos, tools/capture.mjs): the room and the
// queue. Two are drawn here in the same 1-bit grammar as the demos and the page: the Teams place of the Agency pane
// beside a chat with the chief of staff, and the brain file beside the Learning place. Then the end card.
// Everything sits in the top 85 % of the frame.
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, clamp } from "./ui";
import { CLIPS, FPS, PICTURE } from "./timeline";
import { byId } from "../../site/demos/src/meta.ts";

const useFrameSize = () => {
  const { width: W, height: H } = useVideoConfig();
  return { W, H, tall: H > W, safe: H > W ? PICTURE.tall : PICTURE.wide };
};

// The scene title, set where the demos set theirs, so a cut keeps it in place.
const Title: React.FC<{ children: React.ReactNode; width?: number }> = ({ children, width = 600 }) => {
  const { tall } = useFrameSize();
  return (
    <div style={{ position: "absolute", left: tall ? 72 : 100, top: 100, width: tall ? 936 : width, font: `500 ${tall ? 84 : 80}px/.95 ${FONT.grotesk}`, color: C.ink, textWrap: "balance" } as React.CSSProperties}>
      {children}
    </div>
  );
};

/** Seconds into the scene. */
const useT = () => useCurrentFrame() / FPS;
/** 0 before `at`, 1 a fifth of a second later: things arrive whole, fast, on the word that names them. */
const arrive = (t: number, at: number) => interpolate(t, [at, at + 0.2], [0, 1], clamp);
const Drop: React.FC<{ t: number; at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ t, at, children, style }) => {
  const k = arrive(t, at);
  if (k === 0) return null;
  return <div style={{ opacity: k, transform: `translateY(${(1 - k) * -8}px)`, ...style }}>{children}</div>;
};
/** The ground-blue flash a card takes when it changes, as in the demos. */
const flash = (t: number, at: number) => (t >= at && t < at + 0.9 ? C.ground : C.paper);

// The stage: a window drawn at design size and scaled into the picture, the way the demos are. Wide: right of the
// title, running off the frame's right edge. Upright: under the title.
const Stage: React.FC<{ design: number; top?: { wide: number; tall: number }; children: React.ReactNode }> = ({ design, top = { wide: 94, tall: 520 }, children }) => {
  const { W, tall, safe } = useFrameSize();
  const left = tall ? 40 : 840;
  const width = tall ? W - left + 40 : W - left + 40;
  const s = width / design;
  const y = tall ? top.tall : top.wide;
  return (
    <>
      <div style={{ position: "absolute", left, top: y, width: design, height: (safe - y) / s, transform: `scale(${s})`, transformOrigin: "0 0", overflow: "hidden" }}>
        {children}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: safe - 80, height: 80, background: `linear-gradient(to bottom, rgba(254,254,254,0), ${C.paper})` }} />
    </>
  );
};

const bar: React.CSSProperties = { height: 26, padding: "0 10px", background: C.ink, color: C.chromeLight, font: `400 22px/26px ${FONT.terminal}`, letterSpacing: ".02em" };
const tag = (bg: string, color: string = C.ink): React.CSSProperties => ({ display: "inline-block", padding: "0 6px", background: bg, color, font: `400 12.5px/20px ${FONT.mono}`, letterSpacing: ".03em", whiteSpace: "nowrap" });
const card: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 9, padding: "13px 15px 14px", border: `1px solid ${C.ink}` };
const label: React.CSSProperties = { font: `300 12.5px/1.2 ${FONT.mono}`, letterSpacing: ".05em", color: C.ink };
const small: React.CSSProperties = { font: `400 13px/1.4 ${FONT.grotesk}`, color: "#4a4a4a" };

/** The Agency pane's top, as the mod draws it. */
const PaneHead: React.FC<{ place: string }> = ({ place }) => (
  <>
    <div style={bar}>Agency · Fernbill</div>
    <div style={{ display: "flex", gap: 8, padding: "12px 18px 0" }}><span style={tag(C.ok)}>● On since Nov 24</span></div>
    <div style={{ display: "flex", gap: 20, padding: "12px 18px", borderBottom: "1px solid #1e1e1e26", font: `400 15px/1.2 ${FONT.grotesk}`, color: "#4a4a4a" }}>
      {["In Progress", "To Decide", "Teams", "Learning"].map((p) => (
        <span key={p} style={p === place ? { color: C.ink, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 6, textDecorationThickness: 2 } : undefined}>{p}</span>
      ))}
    </div>
  </>
);

// ---------------------------------------------------------------- 1. The team

// The founder gives one direction; the main session, as chief of staff, hands each piece to the team that owns it, and
// the Teams place shows those teams at work. Each team is an agent in .claude/agents/ with its memory in
// .claude/skills/<team>/. Example project: Fernbill.
const DISPATCH: [string, string, number][] = [
  ["billing", "Yearly prices in the billing code", 3.0],
  ["copy", "The plan picker wording", 3.5],
  ["design", "The plan picker screen", 4.0],
];
// [team, missions in 14 days, last work, status]; billing has not worked yet and becomes active when it gets its piece.
const GROUPS: [string, [string, number, string, string][]][] = [
  ["build", [["billing", 0, "", "at rest"], ["review", 9, "Dec 14", "on request"]]],
  ["product", [["design", 21, "Dec 16", "active"], ["copy", 14, "Dec 15", "active"]]],
];
const HARNESS: [string, string, number][] = [
  ["Its own memory", "Rules and a log, reread every run", 6.8],
  ["One expertise", "A field it owns; the others ask it", 7.5],
  ["Its guardrails", "Money, legal and releases stay yours", 8.3],
];

export const Team: React.FC = () => {
  const t = useT();
  const { tall } = useFrameSize();
  const sent = (id: string) => DISPATCH.find((d) => d[0] === id);
  const worked = (id: string) => { const d = sent(id); return !!d && t >= d[2] + 0.15; };
  const active = GROUPS.flatMap((g) => g[1]).filter(([id, , , st]) => st === "active" || worked(id)).length;
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Title width={640}>One Founder, One Orchestrator, Many Experts</Title>
      {tall ? (
        <div style={{ position: "absolute", left: 72, top: 390, display: "flex", gap: 16 }}>
          {HARNESS.map(([k, , at]) => (
            <Drop key={k} t={t} at={at}><span style={{ display: "inline-block", background: C.ink, color: C.paper, font: `400 34px/1 ${FONT.mono}`, padding: "12px 16px" }}>{k.replace(/^(Its own|One|Its) /, "")}</span></Drop>
          ))}
        </div>
      ) : (
        <div style={{ position: "absolute", left: 100, top: 430, width: 640, display: "flex", flexDirection: "column", gap: 34 }}>
          {HARNESS.map(([k, v, at]) => (
            <Drop key={k} t={t} at={at} style={{ borderLeft: `3px solid ${C.ink}`, paddingLeft: 20 }}>
              <div style={{ font: `400 26px/1.2 ${FONT.mono}`, letterSpacing: ".04em", color: C.ink }}>{k}</div>
              <div style={{ marginTop: 8, font: `400 34px/1.2 ${FONT.grotesk}`, color: C.ink }}>{v}</div>
            </Drop>
          ))}
        </div>
      )}
      <Stage design={tall ? 560 : 680} top={{ wide: 94, tall: 480 }}>
        <div style={{ position: "absolute", inset: "0 0 -40px 0", background: C.chrome, border: `1px solid ${C.ink}`, display: "flex", flexDirection: "column" }}>
          <div style={bar}>~/fernbill</div>
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: tall ? "column" : "row" }}>
          <div style={{ margin: 3, background: C.paper, border: `1px solid ${C.ink}`, padding: tall ? "10px 16px 12px" : "16px 16px", display: "flex", flexDirection: "column", gap: tall ? 6 : 10, ...(tall ? {} : { width: 270, flex: "none" }) }}>
            <Drop t={t} at={0.15}><p style={{ margin: 0, padding: "8px 12px", background: C.chromeLight, font: `400 16px/1.38 ${FONT.grotesk}`, color: C.ink }}>Add yearly plans to billing.</p></Drop>
            {tall ? null : <Drop t={t} at={1.5}>
              <p style={{ margin: 0, paddingLeft: 18, position: "relative", font: `400 16px/1.38 ${FONT.grotesk}`, color: C.ink }}>
                <span style={{ position: "absolute", left: 0, top: 8, width: 7, height: 7, background: C.ink }} />
                Three pieces. Each goes to the team that owns it.
              </p>
            </Drop>}
            {DISPATCH.map(([id, what, at]) => (
              <Drop key={id} t={t} at={at}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, border: `1px solid ${C.ink}`, padding: tall ? "4px 10px" : "7px 10px" }}>
                  <span style={{ padding: "0 6px", background: C.chromeLight, font: `400 12px/20px ${FONT.mono}`, letterSpacing: ".05em" }}>Agent</span>
                  <code style={{ font: `400 14px/1.3 ${FONT.mono}`, color: C.ink }}><b style={{ fontWeight: 600 }}>{id}</b>{tall ? ` · ${what}` : <><br />{what}</>}</code>
                </div>
              </Drop>
            ))}
          </div>
          <div style={{ margin: tall ? "0 3px" : "3px 3px 3px 0", background: C.paper, border: `1px solid ${C.ink}`, flex: 1, minHeight: 0 }}>
            <PaneHead place="Teams" />
            <div style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
              {tall ? null : <div style={card}>
                <div style={{ font: `400 16px/1.3 ${FONT.grotesk}`, color: C.ink, background: flash(t, 3.15), margin: "0 -6px", padding: "0 6px" }}>4 agents · {active} active in the last 14 days</div>
                <div style={small}>Each agent in .claude/agents/ is a team. Its memory lives in .claude/skills/&lt;team&gt;/ (RULES.md, LOG.md).</div>
              </div>}
              {GROUPS.map(([g, ms]) => (
                <div key={g} style={card}>
                  <div style={label}>{g}</div>
                  {ms.filter(([id]) => !(tall && id === "review")).map(([id, n0, last, st0]) => {
                    const d = sent(id);
                    const on = worked(id);
                    const st = on ? "active" : st0;
                    const n = n0 + (on ? 1 : 0);
                    return (
                      <div key={id} style={{ background: d ? flash(t, d[2] + 0.15) : C.paper, margin: "-2px -6px", padding: "2px 6px" }}>
                        <div style={{ font: `500 14px/1.3 ${FONT.grotesk}`, color: C.ink }}>
                          {id}
                          <span style={{ fontWeight: 400, color: st === "active" ? C.ok : "#6a6a6a" }}>{`  ${st}`}</span>
                        </div>
                        <div style={small}>{`${on ? "last work today" : last ? `last work ${last}` : "no work yet"} · ${n} ${n === 1 ? "mission" : "missions"} in 14 days`}</div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 2, 3. Filmed demos

// A product scene: one captured frame per film frame, on paper, fading out where the window runs off the picture, and
// the scene's title, in the film's own words.
const TITLES: Record<string, string> = { ladder: "They Ask Each Other First", queue: "Governance, Built In" };
export const Clip: React.FC<{ id: string }> = ({ id }) => {
  const f = useCurrentFrame();
  const { W, tall, safe } = useFrameSize();
  const { speed, lead, to } = CLIPS[id];
  const i = Math.min(Math.floor((to * FPS) / speed), Math.max(0, f - lead));
  const file = `frames/${tall ? "v" : "w"}/${id}/f${String(i).padStart(5, "0")}.png`;
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Img src={staticFile(file)} style={{ position: "absolute", left: 0, top: 0, width: W, height: safe }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: safe - 80, height: 80, background: `linear-gradient(to bottom, rgba(254,254,254,0), ${C.paper})` }} />
      <Title>{TITLES[id]}</Title>
      {tall ? null : <Readout text={readout(id, (i * speed) / FPS)} />}
    </AbsoluteFill>
  );
};

/** In the wide frame, what the demo's readout says at that second of the demo, as the page shows it under the scene (src/meta.ts). */
const readout = (id: string, sec: number) => {
  const beats = byId(id)!.beats;
  return [...beats].reverse().find((b) => b.at <= sec * 1000)!.readout;
};
const Readout: React.FC<{ text: string }> = ({ text }) => {
  return (
    <div key={text} style={{ position: "absolute", left: 100, top: 430, width: 600, borderLeft: `3px solid ${C.ink}`, paddingLeft: 20, font: `400 38px/1.22 ${FONT.grotesk}`, color: C.ink, textWrap: "balance" } as React.CSSProperties}>
      {text}
    </div>
  );
};

// ---------------------------------------------------------------- 4. The brain

// An answer scores the prediction the agent made; the chief of staff proposes the rule behind it for the brain, in the
// founder's words (a line is theirs once they merge it); and a domain that reaches five right in a row decides alone.
// Reserved domains never unlock. The project's owner is "the founder".
const BRAIN: [string, string][] = [
  ["- [rule] (2026-11-20) New users reach a first invoice in two minutes.", '"two minutes, no more"'],
  ["- [taste] (2026-12-02) Shorter text wins over complete text.", '"cut it in half"'],
];
const NEW_LINE: [string, string] = ["- [taste] (2026-12-17) An empty screen shows one next step.", '"one button, no tour"'];
const SCORE = 1.3, GROW = 2.3, EARN = 4.9;

export const Clone: React.FC = () => {
  const t = useT();
  const { tall } = useFrameSize();
  const typed = Math.round(interpolate(t, [GROW, GROW + 1.0], [0, NEW_LINE[0].length], clamp));
  const scored = t >= SCORE, earned = t >= EARN;
  const mono: React.CSSProperties = { font: `400 14px/1.55 ${FONT.mono}`, color: C.ink, whiteSpace: "pre-wrap" };
  const pips = (n: number) => "■".repeat(n) + "□".repeat(5 - n);
  const rows: [string, string, number, string, string | undefined][] = [
    ["copy", "6 of 6", 5, "decides alone", C.ok],
    ["design", earned ? "5 of 6" : "4 of 5", earned ? 5 : 4, earned ? "decides alone" : "streak 4 of 5", earned ? C.ok : undefined],
    ["pricing", "2 of 3", 0, "reserved to you", C.mark],
    ["production", "2 of 2", 0, "reserved to you", C.mark],
  ];
  const brain = (
    <div style={{ background: C.chrome, border: `1px solid ${C.ink}`, boxShadow: `8px 8px 0 0 ${C.ink}` }}>
      <div style={{ ...bar, display: "flex", justifyContent: "space-between" }}><span>.agency/brain.md</span><span>read by every session</span></div>
      <div style={{ margin: 3, background: C.paper, border: `1px solid ${C.ink}`, padding: "14px 18px" }}>
        <div style={mono}>{"# How the founder decides\n\n## What the founder wants above all\n"}</div>
        {BRAIN.slice(tall ? 1 : 0).map(([a, b]) => <div key={a} style={mono}>{`${a}\n  ${b}`}</div>)}
        <div style={{ ...mono, minHeight: 44, background: t >= GROW && t < GROW + 1.9 ? C.ground : C.paper, margin: "0 -6px", padding: "0 6px" }}>
          {t >= GROW ? <>{NEW_LINE[0].slice(0, typed)}{typed < NEW_LINE[0].length ? "▌" : `\n  ${NEW_LINE[1]}`}</> : null}
        </div>
        <div style={{ marginTop: 6, minHeight: 22 }}>
          <Drop t={t} at={GROW + 1.1}><span style={tag(C.chromeLight)}>proposed by your chief of staff, yours once you merge it</span></Drop>
        </div>
      </div>
    </div>
  );
  const pane = (
    <div style={{ background: C.chrome, border: `1px solid ${C.ink}`, padding: "0 0 3px" }}>
      <div style={{ margin: "0 0 0", background: C.paper }}>
        <PaneHead place="Learning" />
        <div style={{ padding: "14px 18px 16px" }}>
          <div style={card}>
            <div style={label}>Predictions Of Your Answers, By Domain</div>
            <div style={{ font: `400 16px/1.3 ${FONT.grotesk}`, color: C.ink, background: flash(t, SCORE), margin: "0 -6px", padding: "0 6px" }}>
              {scored ? "18 right of 22" : "17 right of 21"}
            </div>
            {rows.slice(0, tall ? 3 : 4).map(([d, r, n, st, color]) => (
              <div key={d} style={{ background: d === "design" ? flash(t, EARN) : C.paper, margin: "-2px -6px", padding: "2px 6px" }}>
                <div style={{ font: `400 15px/1.35 ${FONT.grotesk}`, color: C.ink }}>
                  <span style={{ fontWeight: 500 }}>{d}</span>
                  <span style={{ color: "#6a6a6a" }}>{`  ${r}  `}</span>
                  <span style={{ font: `400 15px/1 ${FONT.mono}`, letterSpacing: ".08em" }}>{pips(n)}</span>
                </div>
                <div style={{ ...small, color: color ?? "#4a4a4a" }}>{st}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Title>Clone Your Brain</Title>
      {tall ? (
        <Stage design={560} top={{ wide: 0, tall: 300 }}>
          <div style={{ marginRight: 48 }}>{brain}</div>
          <div style={{ marginTop: 26 }}>{pane}</div>
        </Stage>
      ) : (
        <>
          <div style={{ position: "absolute", left: 100, top: 250, width: 420, transform: "scale(1.5)", transformOrigin: "0 0" }}>{pane}</div>
          <Stage design={640} top={{ wide: 250, tall: 0 }}><div style={{ marginRight: 100 }}>{brain}</div></Stage>
        </>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 5. The end card

export const EndCard: React.FC = () => {
  const t = useT();
  const { tall } = useFrameSize();
  return (
    <AbsoluteFill style={{ background: C.ground }}>
      <div style={{ position: "absolute", left: tall ? 72 : 100, top: tall ? 420 : 150, width: tall ? 936 : 1700 }}>
        <div style={{ font: `400 ${tall ? 40 : 34}px/1 ${FONT.mono}`, letterSpacing: ".04em", color: C.ink }}>Agency</div>
        <div style={{ marginTop: tall ? 36 : 30, font: `500 ${tall ? 190 : 200}px/.85 ${FONT.grotesk}`, color: C.ink, letterSpacing: "-.01em", textWrap: "balance" } as React.CSSProperties}>
          The Last Harness
        </div>
        <div style={{ marginTop: tall ? 64 : 54, font: `500 ${tall ? 58 : 52}px/1.1 ${FONT.grotesk}`, color: C.ink }}>A team of expert agents for Claude Code</div>
        <Drop t={t} at={1.2} style={{ marginTop: tall ? 64 : 54 }}>
          <div style={{ display: "inline-block", background: C.ink, color: C.paper, font: `400 ${tall ? 36 : 34}px/1.5 ${FONT.mono}`, letterSpacing: ".02em", padding: tall ? "16px 22px" : "14px 22px" }}>
            gh repo clone Antoniflow/agency ~/.agency
          </div>
          <div style={{ marginTop: tall ? 34 : 28, font: `400 ${tall ? 40 : 34}px/1.2 ${FONT.grotesk}`, color: C.ink }}>Access is given person by person.</div>
        </Drop>
      </div>
    </AbsoluteFill>
  );
};
