import React from "react";
import { AbsoluteFill, Audio, Composition, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ALL } from "./scenes";
import { C, SANS } from "./ui";
import { FPS, PLACED, TOTAL } from "./timeline";

// Burned-in captions, from the same cues as the WebVTT file.
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  for (const p of PLACED) {
    for (const [a, b, text] of p.cues) {
      const from = p.voiceFrom + a * FPS, to = p.voiceFrom + b * FPS;
      if (f >= from - 3 && f <= to + 6) {
        const o = interpolate(f, [from - 3, from + 3, to, to + 6], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <div style={{ position: "absolute", bottom: 48, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
            <div style={{ fontFamily: SANS, fontSize: 50, lineHeight: 1.25, color: "#fff", background: "rgba(10,10,10,0.82)",
              padding: "12px 26px", borderRadius: 12, maxWidth: 1640, textAlign: "center" }}>{text}</div>
          </div>
        );
      }
    }
  }
  return null;
};

// The music sits under the voice: lower while a take plays, back up in the gaps, faded in and out.
const musicVolume = (f: number) => {
  let duck = 0;
  for (const p of PLACED) {
    duck = Math.max(duck, interpolate(f, [p.voiceFrom - 10, p.voiceFrom, p.voiceTo, p.voiceTo + 12], [0, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  const fade = interpolate(f, [0, 30, TOTAL - 90, TOTAL], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return fade * (0.32 - 0.2 * duck);
};

export const Agency: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Audio src={staticFile("music.wav")} volume={musicVolume} />
    {PLACED.map((p, i) => {
      const Scene = ALL[i];
      const lead = p.voiceFrom - p.from;
      return (
        <Sequence key={i} from={p.from} durationInFrames={p.length}>
          <SceneFade length={p.length} first={i === 0} last={i === PLACED.length - 1}>
            <Scene v={(sec: number) => lead + Math.round(sec * FPS)} label={p.label} />
          </SceneFade>
          <Sequence from={lead}>
            <Audio src={staticFile(`voice/${p.voice}`)} />
          </Sequence>
        </Sequence>
      );
    })}
    <Captions />
  </AbsoluteFill>
);

const SceneFade: React.FC<{ length: number; first: boolean; last: boolean; children: React.ReactNode }> = ({ length, first, last, children }) => {
  const f = useCurrentFrame();
  const a = interpolate(f, [0, first ? 24 : 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const b = interpolate(f, [length - (last ? 40 : 10), length], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ opacity: a * b }}>{children}</AbsoluteFill>;
};

export const Root: React.FC = () => (
  <Composition id="Agency" component={Agency} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
);
