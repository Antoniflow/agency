# The Agency video

The two-minute presentation on the project page, built with [Remotion](https://www.remotion.dev) from real screens of the Agency panel. Every panel in it shows the fictional demo of `examples/minimal/panel-demo.sh` (a founder named Mara, an invoicing product named fernbill); nothing comes from a real project.

- `src/timeline.ts`: the nine scenes, the narration take of each and its caption cues.
- `src/scenes.tsx`, `src/ui.tsx`: the motion, in the page's dark palette and type.
- `public/shots/`: panel captures at 2x, taken from the demo repository with headless Chrome.
- `public/voice/`: the narration, one take per scene, synthesized with ElevenLabs (voice "Valerius", model `eleven_multilingual_v2`). It imitates no real person.
- `public/music.wav`: written by `tools/music.py` (a synthesized pad and bell, numpy only), and not committed: run `python3 tools/music.py 116 public/music.wav` first. No sample or third-party recording is used, so the music carries this repository's licence.

```sh
npm install
python3 tools/music.py 116 public/music.wav
npx remotion studio src/index.ts                                    # preview
npx remotion render src/index.ts Agency out/agency_raw.mp4 --codec=h264 --crf=16
node --experimental-strip-types -e "import('./src/timeline.ts').then(t=>process.stdout.write(t.vtt()))" > out/agency.vtt
```

The page serves a loudness-normalised, compressed copy (`site/media/agency.mp4`), its captions (`site/media/agency.vtt`) and a poster (`site/media/agency-poster.jpg`). The video also has its captions burned in.
