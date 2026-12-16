#!/usr/bin/env bash
# The panel on a fictional week of Mara (Tidepool, an app that books swimming lessons) in a throwaway repository.
# Usage: bash examples/minimal/panel-demo.sh      Everything shown is made up; nothing leaves this machine.
set -eu
HERE="$(cd "$(dirname "$0")/../.." && pwd)"
DEMO="$(mktemp -d)/tidepool"
git init -q -b main "$DEMO" && cd "$DEMO"
python3 "$HERE/agency.py" init . --owner "Mara" >/dev/null
cp "$HERE/examples/minimal/brain.md" .agency/brain.md
printf '{\n  "owner": "Mara",\n  "reserved_domains": ["instructors"]\n}\n' > .agency/config.json
A="python3 .agency/agency.py"
mkdir -p .claude/agents
team() { # name, group, description
  printf -- '---\nname: %s\ngroup: %s\ndescription: "%s"\nmodel: opus\n---\n\nYou are the %s team of Tidepool.\n' "$1" "$2" "$3" "$1" > ".claude/agents/$1.md"
  mkdir -p ".claude/skills/$1"; printf '# Rules of the %s team\n\nKeep this file under 8 KB.\n' "$1" > ".claude/skills/$1/RULES.md"
}
team design Build "Screens and components of Tidepool, checked at 390 and 1440 px."
team copy Build "Every visible word of Tidepool, short and plain."
team back-end Build "Bookings, payments, e-mails and the database."
team product Product "How a parent really books a lesson, step by step."
team review Verify "Independent check of the real booking path before a release."
team seo Growth "Search pages for pools and lessons. Runs only when Mara asks."
d() { python3 -c "import datetime,sys;print((datetime.date.today()-datetime.timedelta(days=int(sys.argv[1]))).isoformat())" "$1"; }
# Logs: copy works every day and has not archived its log (Health shows it); product has been quiet for a month.
for n in $(seq 34 -1 1); do echo "- $(d $((n % 12))) | wrote the labels of a booking screen | Rules: C-2" >> .claude/skills/copy/LOG.md; done
for n in 3 6 9; do echo "- $(d $n) | slot card and calendar | Rules: D-1" >> .claude/skills/design/LOG.md; done
for n in 2 5; do echo "- $(d $n) | booking API for families | Rules: none" >> .claude/skills/back-end/LOG.md; done
echo "- $(d 30) | reviewed the parent journey | Rules: P-1" >> .claude/skills/product/LOG.md
echo "- $(d 4) | checked the cancel flow | Rules: V-2" >> .claude/skills/review/LOG.md
# The back-end rules grew past their cap (Health shows it as needing Mara).
python3 -c "import sys;open(sys.argv[1],'a').write(''.join('- B-%d. Fictional rule about bookings, kept long on purpose to pass the cap of the demo.\n' % i for i in range(1, 140)))" .claude/skills/back-end/RULES.md

# Five copy predictions in a row were right: copy is earned.
for label in "Book now" "See times" "Pick a pool" "Confirm" "Done"; do
  id="$($A ask copy "Button label after choosing a slot: '$label'?" --predict "Yes, keep it short" --choice "Longer label" | head -1)"
  $A answer "$id" "Yes, keep it short" --via review >/dev/null; $A score "$id" >/dev/null
done
# Design: four right, then one miss.
for i in 1 2 3 4; do
  id="$($A ask design "Calendar first on screen $i?" --predict "Yes" --choice "List first" | head -1)"
  $A answer "$id" "Yes" --via review >/dev/null; $A score "$id" >/dev/null
done
id="$($A ask design "Show the instructor rating on the slot card?" --predict "Yes" --choice "No" | head -1)"
$A answer "$id" "No" --via review >/dev/null; $A score "$id" >/dev/null
$A decide copy "Label of the cancel link?" --decision "Cancel lesson" --session s1 >/dev/null
$A decide copy "Subject of the booking e-mail?" --decision "Your lesson is booked" --session s1 >/dev/null
# Answered, not scored yet by the session that asked.
id="$($A ask copy "Title of the family page: 'Your swimmers'?" --predict "Yes" --choice "Your children" --session s5 | head -1)"
$A answer "$id" "Yes" --via review >/dev/null
id="$($A ask design "Show the pool's opening hours on the slot card?" --predict "No, on the pool page" --choice "Yes" | head -1)"
$A answer "$id" "Only the closing time" --via review >/dev/null

# What waits for Mara now.
$A ask onboarding "Should parents see the instructor's photo before booking?" --predict "Yes, with the first name" --choice "No photo" --blocking --session s2 >/dev/null
$A ask pricing "A pack of ten lessons at a lower price per lesson?" --predict "Yes, 10 % off" --choice "One price only" --session s3 >/dev/null
$A ask design "Empty state when no pool is near: map or list?" --predict "Map" --choice "List" --evidence "https://example.com/mockup" --session s4 >/dev/null

# The room.
$A room ask design product "Can a parent book two children in one go?" >/dev/null || true
$A room answer t1 product "Yes, up to three children, one payment." --source "onboarding annex" >/dev/null
$A room ask back-end copy "Wording for a failed payment?" >/dev/null || true
$A room answer t2 copy "Your payment did not go through. Nothing was charged." --source "copy rule C-4" >/dev/null
$A room ask copy back-end "What does the e-mail say when the pool cancels a lesson?" >/dev/null || true
$A room wake t3 --by copy >/dev/null

# The chief of staff's notes and last report.
cat >> .agency/scores.md <<'S'
- 2026-12-10 | copy | C-2 | +2 | agreement | "perfect, short"
- 2026-12-11 | copy | C-2 | +2 | agreement | "yes, that length"
- 2026-12-12 | copy | C-2 | +1 | help | room t2
- 2026-12-11 | design | D-3 | -2 | correction | "no rating on the card"
- 2026-12-12 | design | D-3 | -2 | correction | "again, no stars"
- 2026-12-13 | design | D-3 | -1 | reinvented | room t1
S
cat >> .agency/reports.md <<'R'

## 2026-12-12

### What Mara's reactions said
Copy: three agreements on short labels. Design: two corrections on ratings shown on slot cards.

### Proposed
- Reinforce C-2 (short labels): three events on two days, +5.
- Rewrite D-3 at its source: never show a rating on a slot card. Draft pull request opened.

### Brain
One line proposed, in Mara's words: "no stars on the cards". Waiting for her merge.
R

# Big projects under way, with their steps (In progress tab).
NOW="$(date +%s)"
at() { AGENCY_NOW=$((NOW - $1 * 60)) $A "${@:2}" >/dev/null; }
at 300 project open family "Book for the whole family" --shared
at 300 project open family-flow "Booking for several children" --in family --step "build:Pick the children, then the slot" --step "review:Design review"
at 300 project open family-pay "One payment for the family" --in family --step "build:One checkout for all lessons" --step "check:Refunds by child"
at 290 project open family-mail "Confirmation e-mails" --in family --step "build:One e-mail per family" --step "+review:Wording"
at 280 project step family-pay 1 doing
at 190 project step family-pay 1 done
at 100 project step family-pay 2 doing --news "Refunds pass for two children, testing three"
at 50 project step family-flow 1 doing --news "Child picker done, slot grid next"
at 60 project step family-mail 1 waiting --news "Waits on Mara: one e-mail per family or per child?"
at 200 project open pool-map "Pools on a map" --step "build:Map with the nearest pools" --step "review:Design review" --step "check:Real phone check"
at 195 project step pool-map 1 doing
at 70 project step pool-map 1 done
at 12 project step pool-map 2 doing --news "Map pins reviewed, list fallback next"
for p in swim-levels cancel-flow; do
  at 1500 project open "$p" "$([ $p = swim-levels ] && echo 'Swimming levels on the profile' || echo 'Cancel a lesson in two taps')" --step "build:Build" --step "check:Check"
  for n in 1 2 3; do at 1400 project step "$p" $n done; done
  at 1380 project done "$p"
done

# Two bets, written before they are tried (Learning, Bets).
$A bet add brief-one-line --hypothesis "A one-line brief per agent gets fewer corrections than a full page" --signal "three corrections on long briefs this week" --know "first-try rate over the next two weeks against the two before" --undo "put the full brief back" >/dev/null
$A bet set brief-one-line held >/dev/null
$A bet add map-first --hypothesis "Parents pick a pool faster from a map than from a list" --signal "Mara asked for the map twice" --know "time to the first booked slot in the real-user test" --undo "list first again, the map behind a button" >/dev/null

# Fictional Claude Code transcripts for the Teams measures (Results, missions). Made up, outside the repository.
TX="$(dirname "$DEMO")/fictional-transcripts"
python3 - "$TX" <<'PY'
import datetime, json, os, random, sys
out = sys.argv[1]; random.seed(7); os.makedirs(out, exist_ok=True)
today = datetime.date.today()
asks = ["Add a waiting list when a lesson is full", "Let parents move a lesson to another day", "Show the instructor's first name on the slot",
        "Send a reminder the evening before a lesson", "Add a filter for indoor pools", "Make the calendar start on Monday",
        "Let a parent cancel up to 24 hours before", "Show the price per lesson in the pack", "Add the pool's address to the e-mail"]
fixes = ["No, the button must stay at the bottom", "Still wrong on the phone, the grid overflows", "Not what I asked, keep the list",
         "You forgot the second child", "Again the date is in the wrong format"]
oks = ["ok go ahead", "perfect", "yes", "looks good, thanks"]
qs = ["Why does the map load slowly?", "How many pools are in the list?"]
agents = ["design", "design", "copy", "copy", "copy", "back-end", "back-end", "review", "general-purpose"]
def stamp(day, minute):
    return "%sT%02d:%02d:00.000Z" % (day.isoformat(), 8 + minute // 60, minute % 60)
def turn(f, day, minute, n, sid, model="claude-opus-5-5"):
    for k in range(n):
        f.write(json.dumps({"type": "assistant", "requestId": "req_%s_%d_%d" % (sid, minute, k), "timestamp": stamp(day, minute),
            "message": {"id": "msg_%s_%d_%d" % (sid, minute, k), "model": model, "role": "assistant", "content": [{"type": "text", "text": "Working."}],
                "usage": {"input_tokens": 1800, "cache_creation_input_tokens": 2500, "cache_read_input_tokens": 38000, "output_tokens": 700}}}) + "\n")
for back in range(27, -1, -1):
    if back % 2:
        continue
    day = today - datetime.timedelta(days=back); sid = "demo-%s" % day.isoformat()
    with open(os.path.join(out, sid + ".jsonl"), "w") as f:
        minute = 0
        for r in range(random.randint(2, 4)):
            f.write(json.dumps({"type": "user", "timestamp": stamp(day, minute), "message": {"role": "user", "content": random.choice(asks)}}) + "\n")
            turn(f, day, minute, random.randint(18, 30), sid); minute += 12
            f.write(json.dumps({"type": "user", "timestamp": stamp(day, minute), "message": {"role": "user", "content": [{"type": "tool_result", "content": "ok"}]}}) + "\n")
            if random.random() < (0.45 if back >= 14 else 0.25):
                f.write(json.dumps({"type": "user", "timestamp": stamp(day, minute), "message": {"role": "user", "content": random.choice(fixes)}}) + "\n")
                turn(f, day, minute, random.randint(6, 12), sid); minute += 6
            if random.random() < 0.3:
                f.write(json.dumps({"type": "user", "timestamp": stamp(day, minute), "message": {"role": "user", "content": random.choice(qs)}}) + "\n")
                turn(f, day, minute, 3, sid); minute += 2
            f.write(json.dumps({"type": "user", "timestamp": stamp(day, minute), "message": {"role": "user", "content": random.choice(oks)}}) + "\n")
            turn(f, day, minute, 2, sid); minute += 3
    sub = os.path.join(out, sid, "subagents"); os.makedirs(sub, exist_ok=True)
    for j in range(random.randint(1, 4)):
        name = "agent-%s-%d" % (day.strftime("%m%d"), j)
        with open(os.path.join(sub, name + ".meta.json"), "w") as f:
            json.dump({"agentType": random.choice(agents)}, f)
        with open(os.path.join(sub, name + ".jsonl"), "w") as f:
            turn(f, day, 30 + j, random.randint(8, 20), name, random.choice(["claude-opus-5-5", "claude-sonnet-5-5"]))
PY
echo "Fictional repository: $DEMO"
echo "Fictional transcripts for the Teams measures: $TX (made up for this demo, read through AGENCY_TRANSCRIPTS)"
export AGENCY_TRANSCRIPTS="$TX"
exec $A panel "$@"
