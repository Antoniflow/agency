import React from "react";
import { AbsoluteFill, Audio, Composition, Sequence, interpolate, staticFile } from "remotion";
import { Clip, Clone, EndCard, Team } from "./scenes";
import { C, clamp, loadFonts } from "./ui";
import { FPS, PARTS, TOTAL } from "./timeline";
import { TAKES } from "./takes";

// The music sits under the voice: down while a piece plays, back up in the gaps, faded in and out.
const musicVolume = (f: number) => {
  let duck = 0;
  for (const t of TAKES) {
    const a = Math.round(t.at * FPS), b = Math.round((t.at + t.seconds) * FPS);
    duck = Math.max(duck, interpolate(f, [a - 8, a, b, b + 10], [0, 1, 1, 0], clamp));
  }
  const fade = interpolate(f, [0, 4, TOTAL - 45, TOTAL], [0, 1, 1, 0], clamp);
  return fade * (0.3 - 0.22 * duck); // under the voice 0.08, in the gaps 0.3: never above the voice
};

loadFonts();

export const Agency: React.FC = () => (
  <AbsoluteFill style={{ background: C.paper }}>
    <Audio src={staticFile("music.wav")} volume={musicVolume} />
    {PARTS.map((p) => (
      <Sequence key={p.id} from={p.from} durationInFrames={p.length}>
        {p.id === "team" ? <Team /> : p.id === "clone" ? <Clone /> : p.id === "end" ? <EndCard /> : <Clip id={p.id} />}
      </Sequence>
    ))}
    {TAKES.map((t) => (
      <Sequence key={t.voice} from={Math.round(t.at * FPS)}>
        <Audio src={staticFile(`voice/${t.voice}`)} />
      </Sequence>
    ))}
  </AbsoluteFill>
);

export const Root: React.FC = () => (
  <>
    <Composition id="Agency" component={Agency} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
    <Composition id="AgencyVertical" component={Agency} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
  </>
);
