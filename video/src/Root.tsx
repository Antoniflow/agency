import React from "react";
import { AbsoluteFill, Audio, Composition, Sequence, interpolate, staticFile } from "remotion";
import { ALL } from "./scenes";
import { C, clamp, loadFonts } from "./ui";
import { PLACED, TOTAL } from "./timeline";

// The music sits under the voice: down while a take plays, back up in the gaps, faded in and out.
const musicVolume = (f: number) => {
  let duck = 0;
  for (const p of PLACED) {
    const end = p.voiceFrom + Math.round(p.words[p.words.length - 1][2] * 30);
    duck = Math.max(duck, interpolate(f, [p.voiceFrom - 8, p.voiceFrom, end, end + 10], [0, 1, 1, 0], clamp));
  }
  const fade = interpolate(f, [0, 6, TOTAL - 50, TOTAL], [0, 1, 1, 0], clamp);
  return fade * (0.45 - 0.33 * duck); // under the voice 0.12 (about 12 dB below it), in the gaps 0.45 (level with it)
};

loadFonts();

// Each scene is cut hard on the bar: no dip, no dissolve.
const Cut: React.FC<{ children: React.ReactNode }> = ({ children }) => <AbsoluteFill>{children}</AbsoluteFill>;

export const Agency: React.FC = () => (
  <AbsoluteFill style={{ background: C.paper }}>
    <Audio src={staticFile("music.wav")} volume={musicVolume} />
    {PLACED.map((p, i) => {
      const Scene = ALL[i];
      return (
        <Sequence key={i} from={p.from} durationInFrames={p.length}>
          <Cut><Scene p={p} /></Cut>
          <Sequence from={p.voiceFrom - p.from}>
            <Audio src={staticFile(`voice/${p.voice}`)} />
          </Sequence>
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

export const Root: React.FC = () => (
  <>
    <Composition id="Agency" component={Agency} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="AgencyVertical" component={Agency} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  </>
);
