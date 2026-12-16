# The Agency film

The 46-second launch film under the hero of the project page, built with [Remotion](https://www.remotion.dev) in the Agency design system (`../design/DESIGN.md`). Two cuts from one source: `Agency` (1920 by 1080) and `AgencyVertical` (1080 by 1920, for phones).

It opens on the founder's problem (agent questions piling up, each waiting for an answer), then plays the four product demos of `../site/demos` (the agents ask each other first, one queue with one click, autonomy earned domain by domain, releases wait for your yes) and ends on a six-second card: the name, the promise, what it is, how access is given.

- `tools/capture.mjs`: films a demo of `site/demos/stage.html` frame by frame, headless, from `file://`. The film plays each demo faster than the page does (ladder 1.7 times, queue 2, autonomy 1.6 from its first second, guard 1.9); the film sets each scene's title in its own words, where the demo sets its own. Frames go to `public/frames/` (not committed; rebuild them with the commands below).
- `src/timeline.ts`: the cuts (on the music's beat) and `vtt()`, the captions, one cue per phrase, never two at once.
- `src/takes.ts`: the narration, one take cut at its pauses, with the second of the film where each piece starts and its word timings.
- `src/scenes.tsx`: the opening, a product scene and the end card. A product scene fills the top 85 % of the wide frame and 81 % of the upright one; the rest is left to a player's controls.
- `public/fonts/`: Inter Tight, JetBrains Mono and VT323, all under the SIL Open Font License.
- `public/voice/`: the narration, synthesized with ElevenLabs (voice "Jon", model `eleven_v4`). It imitates no real person.
- `public/music.wav`: written by `tools/music.py` from Apple Loops (the "07 Chillwave" set that ships with GarageBand, licensed for use in your own soundtracks), arranged on the film's cuts. It is not committed, and the loops are never redistributed: run the script on a Mac where GarageBand's loops are installed.

```sh
npm install
(cd ../site/demos && npm install && node build.mjs)
for f in "w 1920 918" "v 1080 1560"; do set -- $f
  node tools/capture.mjs ladder   $2 $3 public/frames/$1/ladder   17.6471 0 15.25 --bare
  node tools/capture.mjs queue    $2 $3 public/frames/$1/queue    15      0 13.14 --bare
  node tools/capture.mjs autonomy $2 $3 public/frames/$1/autonomy 18.75   1 19.19 --bare
  node tools/capture.mjs guard    $2 $3 public/frames/$1/guard    15.7895 0 17.04 --bare
done
python3 tools/music.py public/music.wav
npx tsc --noEmit --jsx react-jsx --strict --module esnext --moduleResolution bundler --target es2022 \
  --allowImportingTsExtensions --skipLibCheck --lib es2022,dom src/index.ts                          # typecheck
node tools/stills.mjs out/stills Agency 70 300 1300                                                     # check frames
npx remotion render src/index.ts Agency out/agency_raw.mp4 --codec=h264 --crf=16
npx remotion render src/index.ts AgencyVertical out/agency_vertical_raw.mp4 --codec=h264 --crf=16
python3 tools/master.py out/agency_raw.mp4 ../site/media/agency.mp4                                   # -16 LUFS, two passes
python3 tools/master.py out/agency_vertical_raw.mp4 ../site/media/agency-vertical.mp4
node --experimental-strip-types -e "import('./src/timeline.ts').then(t=>process.stdout.write(t.vtt()))" > ../site/media/agency.vtt
```

The music sits about 12 dB under the voice and rises in the gaps. The page serves the mastered cuts, their captions as a WebVTT track (not burned in) and a poster for each (`agency-poster.jpg`, `agency-vertical-poster.jpg`), taken in the queue scene.
