# Cuts the narration take into one piece per scene and writes src/takes.ts.
# python3 tools/voice.py <take.mp3>
# The take is one ElevenLabs generation (voice "Blain - Conversational Ad Voice", model eleven_v4). It is cut only in
# the middle of its own silences (ffmpeg silencedetect, -40 dB, 0.25 s), so no cut falls inside a word. Each phrase
# below is one run of speech between two silences, checked against the generation's word list; its caption shows from
# the first sound to the last.
import json, re, subprocess, sys
take = sys.argv[1]
# The text of each run of speech, in order, and the scene that plays it.
RUNS = [
    ("team", "One founder."), ("team", "One orchestrator."), ("team", "And a team of expert agents, on your computer."),
    ("team", "Each with its own memory, expertise, and guardrails."),
    ("ask", "They ask each other first."), ("ask", "The team that knows,"), ("ask", "answers."),
    ("gov", "What no one can settle reaches you,"), ("gov", "in one queue, with the answer it predicts."), ("gov", "One click."),
    ("gov", "Money, legal and releases stay yours."),
    ("clone", "Every answer scores a prediction, and grows your brain."), ("clone", "Until a domain earns the right to decide alone."),
    ("end", "Agency."), ("end", "The last harness."),
]
# Where each scene's piece starts in the film, in seconds (src/timeline.ts places the cuts around them).
AT = {"team": 0.4, "ask": 13.4, "gov": 20.9, "clone": 31.6, "end": 41.0}
err = subprocess.run(["ffmpeg", "-hide_banner", "-i", take, "-af", "silencedetect=n=-40dB:d=0.25", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
length = float(re.search(r"Duration: (\d+):(\d+):([\d.]+)", err).group(3)) + 60 * int(re.search(r"Duration: (\d+):(\d+)", err).group(2))
speech = list(zip([0.0] + ends, starts + [length]))
assert len(speech) == len(RUNS), f"{len(speech)} runs of speech in the take, {len(RUNS)} expected"
scenes = list(AT)
out = []
for i, sc in enumerate(scenes):
    idx = [k for k, r in enumerate(RUNS) if r[0] == sc]
    a = 0.0 if idx[0] == 0 else (speech[idx[0] - 1][1] + speech[idx[0]][0]) / 2
    b = length if idx[-1] == len(RUNS) - 1 else (speech[idx[-1]][1] + speech[idx[-1] + 1][0]) / 2
    name = f"v{i + 1}.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", take,
                    "-af", f"afade=t=in:d=0.02,afade=t=out:st={b - a - 0.03:.3f}:d=0.03", "-ar", "48000", "-ac", "1",
                    f"public/voice/{name}"], check=True)
    words = []
    for k in idx:
        s, e = speech[k][0] - a, speech[k][1] - a
        ws = RUNS[k][1].split()
        total = sum(len(w) for w in ws)
        t = s
        for w in ws:  # within a run, words share its time by length: only the run's edges are measured
            d = (e - s) * len(w) / total
            words.append([w, round(t, 2), round(t + d, 2)])
            t += d
    out.append({"voice": name, "at": AT[sc], "seconds": round(b - a, 2), "words": words})
head = ('// The narration: one take (ElevenLabs voice "Blain - Conversational Ad Voice", model eleven_v4), cut by tools/voice.py\n'
        "// in the middle of its silences. Each piece has the second of the film where it starts, its length and its words\n"
        "// (from the start of the piece): each run of speech is measured, the words inside it share its time by length.\n"
        "export type Take = { voice: string; at: number; seconds: number; words: [string, number, number][] };\nexport const TAKES: Take[] = [\n")
open("src/takes.ts", "w").write(head + ",\n".join("  " + json.dumps(o) for o in out) + "\n];\n")
for o in out: print(o["voice"], o["at"], o["seconds"], o["words"][0], o["words"][-1])
