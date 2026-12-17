# The Agency film

The 46-second launch film under the hero of the project page, built with [Remotion](https://www.remotion.dev) in the Agency design system (`../design/DESIGN.md`). Two cuts from one source: `Agency` (1920 by 1080) and `AgencyVertical` (1080 by 1920, for phones).

It tells the product in four beats, one idea each, and ends on a six-second card. One founder, one orchestrator (the main Claude Code session as chief of staff, handing each piece of work to the team that owns it, beside the Teams place of the Agency pane), many expert agents, each with its own memory, expertise and guardrails. They ask each other first (the room, filmed from the page's demo). What no one can settle lands in one queue, one click, reserved domains stay the founder's (the queue, filmed from the page's demo). Every answer scores a prediction and grows the brain, until a domain decides alone (the brain file beside the Learning place). The card: The Last Harness, what it is, the install line, how access is given.

- `tools/capture.mjs`: films a demo of `site/demos/stage.html` frame by frame, headless, from `file://`, at the size of the picture (the top 85 % of the wide frame, 81 % of the upright one). `src/timeline.ts` (`CLIPS`) says how much faster than the page the film plays each demo and how long it holds its first frame, so a beat lands on the word that names it. Frames go to `public/frames/` (not committed; rebuild them with the commands below). In the wide frame the film sets the demo's readout under its own title.
- `src/scenes.tsx`: the team and the brain, drawn in the demos' grammar from what the Agency pane shows (`../mod/hooks/view.tsx`: the Teams and Learning places) and what `agency.py` writes (a brain line, dated, in the owner's words; a line a session proposes is the owner's once they merge it); the two filmed demos; the end card. Example project: Fernbill; its owner is "the founder".
- `src/timeline.ts`: the cuts (on the music's bars) and `vtt()`, the captions, one cue per phrase, never two at once.
- `tools/voice.py`, `src/takes.ts`: the narration, one take cut into one piece per scene, only in the middle of its own silences, with the second of the film where each piece starts and its words (each run of speech is measured; the words inside it share its time).
- `public/fonts/`: Inter Tight, JetBrains Mono and VT323, all under the SIL Open Font License.
- `public/voice/`: the narration, synthesized with ElevenLabs (voice "Blain - Conversational Ad Voice", model `eleven_v4`). It imitates no real person.
- `public/music.wav`: written by `tools/music.py` from Apple Loops (the "07 Chillwave" set that ships with GarageBand, licensed for use in your own soundtracks), arranged on the film's cuts. It is not committed, and the loops are never redistributed: run the script on a Mac where GarageBand's loops are installed.

```sh
npm install
(cd ../site/demos && npm install && node build.mjs)
python3 tools/voice.py <take.mp3>                                                                     # once, from the generation
for f in "w 1920 918" "v 1080 1560"; do set -- $f
  node tools/capture.mjs ladder $2 $3 public/frames/$1/ladder 15 0 18.9 --bare
  node tools/capture.mjs queue  $2 $3 public/frames/$1/queue  30 0 11   --bare
done
python3 tools/music.py public/music.wav
npx tsc --noEmit --jsx react-jsx --strict --module esnext --moduleResolution bundler --target es2022 \
  --allowImportingTsExtensions --skipLibCheck --lib es2022,dom src/index.ts                          # typecheck
node tools/stills.mjs out/stills Agency 300 480 800 1120 1380                                                     # check frames
npx remotion render src/index.ts Agency out/agency_raw.mp4 --codec=h264 --crf=16
npx remotion render src/index.ts AgencyVertical out/agency_vertical_raw.mp4 --codec=h264 --crf=16
python3 tools/master.py out/agency_raw.mp4 ../site/media/agency.mp4                                   # -16 LUFS, two passes
python3 tools/master.py out/agency_vertical_raw.mp4 ../site/media/agency-vertical.mp4
node --experimental-strip-types -e "import('./src/timeline.ts').then(t=>process.stdout.write(t.vtt()))" > ../site/media/agency.vtt
```

The music sits about 12 dB under the voice and rises in the gaps. The page serves the mastered cuts, their captions as a WebVTT track (not burned in) and a poster for each (`agency-poster.jpg`, `agency-vertical-poster.jpg`), taken in the brain scene, once the domain decides alone.
