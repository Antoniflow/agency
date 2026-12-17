"""Public pages carry no making-of notes: nothing that says how a page, a film or a demo was made.

Reads the visible text and the text attributes (alt, aria-label, title, meta content) of every public page,
and every caption file, and fails on the first phrase of that kind. Run: python3 tests/public_copy.py
"""
import glob, html, re, sys
from html.parser import HTMLParser

PHRASES = [r"real output", r"scripted", r"demo repositor", r"fictional", r"made up", r"\bin \d+ seconds\b",
           r"\b\d+ s, with sound\b", r"with sound and captions", r"\bgenerated\b", r"\brendered\b", r"made with",
           r"stageshow", r"\banatomy\b", r"elevenlabs", r"remotion", r"playwright", r"throwaway"]
# Process bragging: how carefully we sourced or checked our own copy is not a benefit to the reader, and it reads
# as filler. Say what the reader gets instead. A product behaviour (the room refuses an answer without a source) is not
# bragging and is not caught here.
PHRASES += [r"source on every line", r"every line (?:has|with|is) (?:its |a )?(?:link|source|cited|sourced)",
            r"every line linked", r"with its link", r"\bsourced (?:from|on)\b", r"every (?:one|fact|claim|number) "
            r"(?:links|is (?:cited|sourced|linked))", r"links? the page (?:it|they) comes? from", r"linked to its source",
            r"fully sourced", r"(?:no|nothing) invented", r"\bhonest(?:ly)?\b", r"output is real", r"carefully"]
# Credits for how the pages were set (typefaces, palette, design guide) are making-of notes too.
# Notes about how a page was researched or a run was recorded are internal notes, not copy.
PHRASES += [r"facts on this page", r"output shortened", r"full record", r"grounded in the page", r"fixed since",
            r"test machine", r"the page wins", r"the docs win"]
PHRASES += [r"set in inter", r"open font license", r"design guide", r"brand\.base\.org", r"public palette"]
PAT = re.compile("|".join(PHRASES), re.I)
ATTRS = {"alt", "aria-label", "title", "content", "data-tip"}

# A reference list quotes other people's titles, which are not our copy: it is skipped.
class Text(HTMLParser):
    def __init__(self):
        super().__init__(); self.out = []; self.skip = 0; self.ol = []
    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"): self.skip += 1
        if tag == "ol":
            refs = "refs" in (dict(attrs).get("class") or "").split()
            self.ol.append(refs); self.skip += refs
        for k, v in attrs:
            if k in ATTRS and v: self.out.append(v)
    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.skip: self.skip -= 1
        if tag == "ol" and self.ol and self.ol.pop(): self.skip -= 1
    def handle_data(self, d):
        if not self.skip: self.out.append(d)

bad = []
pages = sorted(glob.glob("site/*.html") + glob.glob("site/demos/*.html"))
for p in pages:
    t = Text(); t.feed(open(p, encoding="utf-8").read())
    for chunk in t.out:
        for m in PAT.finditer(chunk):
            bad.append(f"{p}: «{chunk.strip()[:120]}»")
for p in sorted(glob.glob("site/media/*.vtt")):
    for line in open(p, encoding="utf-8"):
        if PAT.search(line): bad.append(f"{p}: «{line.strip()[:120]}»")
# The READMEs face the public too: only the process-bragging phrases apply there (they describe how the tool is made).
BRAG = re.compile("|".join(PHRASES[PHRASES.index(r"source on every line"):]), re.I)
for p in ["README.md", "variants/base/README.md", "CONTRIBUTING.md"]:
    for line in open(p, encoding="utf-8"):
        if BRAG.search(line): bad.append(f"{p}: «{line.strip()[:120]}»")
if bad:
    print("Making-of notes on public pages:"); print("\n".join(sorted(set(bad)))); sys.exit(1)
print(f"public copy: {len(pages)} pages and captions, no making-of note")
