# The Agency film

The 51-second launch film on the project page, built with [Remotion](https://www.remotion.dev) in the Agency design system (`../design/DESIGN.md`). Two cuts from one source: `Agency` (1920 by 1080) and `AgencyVertical` (1080 by 1920, for phones, nothing meant to be read under 48 px).

It follows the knowledge ladder (already written, the team that knows, the chief of staff, you), then the learning (scored answers, an earned domain with its undo, a random audit that takes it back, reserved topics and the guard), and ends on the name, the promise and the install. Every line in its windows is a real command run with `agency.py` in a throwaway git repository (a project called `invoices`, owner "the founder", teams `copy`, `design` and `support`) or that command's real output, verbatim and in the order it ran; scene 2 shows `SEARCH_SOURCES` and scene 8 the first four lines of `agency.py`. Where an output is longer than the screen, whole lines or sentences are left out and a dashed line in the window says so.

- `src/takes.ts`: the narration, one take cut at its pauses into one piece per scene, with the word timings of the generation.
- `src/timeline.ts`: each scene starts 3 frames before its piece of voice and ends on the next half beat of the music (100 bpm), so no pause between two lines passes 0.8 s; the end card holds 3 s. `vtt()` writes the captions, one cue per phrase, never two at once.
- `src/scenes.tsx`, `src/ui.tsx`: the scenes and their parts (one blue ground, ink for the guard, a key phrase per scene, a four-item list that says where the story is (the knowledge ladder, then the learning, then the facts), a terminal window whose scrollback runs from scene to scene; nothing is set in the bottom 15 % of the frame, where a player's controls sit), drawn from `../design/tokens.ts`. Hard cuts; lines arrive whole on the word that names them.
- `public/fonts/`, `public/textures/`: copies of `../design/fonts` and `../design/textures` (Inter Tight, JetBrains Mono and VT323 under the SIL Open Font License; dithered textures from `../design/dither.py`).
- `public/voice/`: the narration, synthesized with ElevenLabs (voice "Jon", model `eleven_v4`). It imitates no real person.
- `public/music.wav`: written by `tools/music.py` from Apple Loops (the "07 Chillwave" set that ships with GarageBand, licensed for use in your own soundtracks), arranged on the film's cuts. It is not committed, and the loops are never redistributed: run the script on a Mac where GarageBand's loops are installed.

```sh
npm install
python3 tools/music.py public/music.wav
npx tsc --noEmit --jsx react-jsx --strict --module esnext --moduleResolution bundler --target es2022 \
  --allowImportingTsExtensions --skipLibCheck --lib es2022,dom src/index.ts                          # typecheck
npx remotion studio src/index.ts                                                                      # preview
node tools/stills.mjs out/stills Agency 75 200 728 1330                                                  # check frames
npx remotion render src/index.ts Agency out/agency_raw.mp4 --codec=h264 --crf=16
npx remotion render src/index.ts AgencyVertical out/agency_vertical_raw.mp4 --codec=h264 --crf=16
python3 tools/master.py out/agency_raw.mp4 ../site/media/agency.mp4                                   # -16 LUFS, two passes
python3 tools/master.py out/agency_vertical_raw.mp4 ../site/media/agency-vertical.mp4
node --experimental-strip-types -e "import('./src/timeline.ts').then(t=>process.stdout.write(t.vtt()))" > ../site/media/agency.vtt
ffmpeg -i ../site/media/agency.mp4 -vf "fps=1,scale=480:-1,tile=6x9" -frames:v 1 out/sheet.png       # watch it, one frame a second
```

The music sits about 12 dB under the voice and rises to the voice's level in the gaps. The page serves the mastered cuts (`site/media/agency.mp4`, `agency-vertical.mp4`), their captions as a WebVTT track (`site/media/agency.vtt`, not burned in) and a poster for each (`agency-poster.jpg`, `agency-vertical-poster.jpg`), taken at 24.27 s, the ladder at its last step.
