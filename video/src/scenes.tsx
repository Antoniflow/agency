// The film's three kinds of scene: the opening (the founder's problem), a product scene (frames of a demo of
// site/demos, filmed by tools/capture.mjs) and the end card. Everything sits in the top 85 % of the frame.
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT } from "./ui";
import { PICTURE } from "./timeline";

const useFrameSize = () => {
  const { width: W, height: H } = useVideoConfig();
  return { W, H, tall: H > W, safe: H > W ? PICTURE.tall : PICTURE.wide };
};

// The scene title, set where the demos set theirs, so a cut keeps it in place.
const Title: React.FC<{ children: React.ReactNode; width?: number }> = ({ children, width = 560 }) => {
  const { tall } = useFrameSize();
  return (
    <div style={{ position: "absolute", left: tall ? 72 : 100, top: 100, width: tall ? 936 : width, font: `500 ${tall ? 84 : 80}px/.95 ${FONT.grotesk}`, color: C.ink, textWrap: "balance" } as React.CSSProperties}>
      {children}
    </div>
  );
};

// Opening: the questions that keep stopping your sessions, arriving one per beat.
const ASKED = [
  "Keep spreadsheet rows that have no client e-mail?",
  "What exact wording for the failed payment e-mail?",
  "Label on the plan picker button?",
  "A yearly Pro plan with two months free?",
];
export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const { tall } = useFrameSize();
  const k = tall ? 1.35 : 1;
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Title width={700}>Your Agents Keep Asking You</Title>
      {ASKED.map((q, i) => {
        if (f < 3 + i * 18) return null;
        const x = tall ? 40 + (i % 2) * 48 : 990 + (i % 2) * 64;
        const y = tall ? 400 + i * 292 : 105 + i * 200;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, right: -40, background: C.paper, border: `3px solid ${C.ink}`, boxShadow: `${8 * k}px ${8 * k}px 0 0 ${C.ink}` }}>
            <div style={{ background: C.ink, color: C.paper, font: `400 ${30 * k}px/1 ${FONT.terminal}`, padding: `${6 * k}px ${14 * k}px` }}>~/fernbill</div>
            <div style={{ padding: `${16 * k}px ${20 * k}px ${18 * k}px` }}>
              <div style={{ font: `400 ${28 * k}px/1.25 ${FONT.grotesk}`, color: C.ink }}>{q}</div>
              <div style={{ display: "inline-block", marginTop: 14 * k, background: C.mark, color: C.ink, font: `400 ${21 * k}px/1 ${FONT.mono}`, letterSpacing: ".04em", padding: `${7 * k}px ${12 * k}px` }}>Waiting for your answer</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// A product scene: one captured frame per film frame, on paper, fading out where the window runs off the picture, and
// the scene's title, in the film's own words.
const TITLES: Record<string, string> = {
  ladder: "Agency Answers First", queue: "One Queue, One Click", autonomy: "Autonomy Is Earned, Domain by Domain", guard: "Releases Wait for Your Yes",
};
export const Clip: React.FC<{ id: string }> = ({ id }) => {
  const f = useCurrentFrame();
  const { W, tall, safe } = useFrameSize();
  const file = `frames/${tall ? "v" : "w"}/${id}/f${String(f).padStart(5, "0")}.png`;
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Img src={staticFile(file)} style={{ position: "absolute", left: 0, top: 0, width: W, height: safe }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: safe - 80, height: 80, background: `linear-gradient(to bottom, rgba(254,254,254,0), ${C.paper})` }} />
      <Title>{TITLES[id]}</Title>
    </AbsoluteFill>
  );
};

// The end card: the name, the promise, what it is, how to get it.
export const EndCard: React.FC = () => {
  const { tall } = useFrameSize();
  return (
    <AbsoluteFill style={{ background: C.ground }}>
      <div style={{ position: "absolute", left: tall ? 72 : 100, top: tall ? 520 : 190, width: tall ? 936 : 1400 }}>
        <div style={{ font: `500 ${tall ? 200 : 220}px/.85 ${FONT.grotesk}`, color: C.ink, letterSpacing: "-.01em" }}>Agency</div>
        <div style={{ marginTop: tall ? 70 : 64, font: `500 ${tall ? 72 : 64}px/1 ${FONT.grotesk}`, color: C.ink, textWrap: "balance" } as React.CSSProperties}>
          Your agents find the answer before they ask you
        </div>
        <div style={{ marginTop: tall ? 64 : 56, display: "inline-block", background: C.ink, color: C.paper, font: `400 ${tall ? 44 : 36}px/1 ${FONT.mono}`, letterSpacing: ".04em", padding: tall ? "16px 22px" : "14px 20px" }}>
          A mod for Claude Code
        </div>
        <div style={{ marginTop: tall ? 40 : 34, font: `400 ${tall ? 44 : 36}px/1.2 ${FONT.grotesk}`, color: C.ink }}>Access is given person by person.</div>
      </div>
    </AbsoluteFill>
  );
};
