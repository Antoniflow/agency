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
for t in design copy back-end product review; do printf -- '---\nname: %s\n---\n' "$t" > ".claude/agents/$t.md"; done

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
echo "Fictional repository: $DEMO"
exec $A panel "$@"
