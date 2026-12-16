#!/usr/bin/env bash
# A two-minute tour of Agency in a throwaway repository, with the fictional brain of this folder.
# Usage: bash examples/minimal/demo.sh
set -eu
HERE="$(cd "$(dirname "$0")/../.." && pwd)"
DEMO="$(mktemp -d)/tidepool"
git init -q -b main "$DEMO" && cd "$DEMO"
step() { printf '\n\033[1m$ %s\033[0m\n' "$*"; "$@"; }

step python3 "$HERE/agency.py" init . --owner "Mara"
cp "$HERE/examples/minimal/brain.md" .agency/brain.md
printf '{\n  "owner": "Mara",\n  "reserved_domains": ["instructors"]\n}\n' > .agency/config.json
A="python3 .agency/agency.py"

# The session asks five copy questions, each with its predicted answer. Mara accepts the prediction each time.
for label in "Book now" "See times" "Pick a pool" "Confirm" "Done"; do
  id="$($A ask copy "Label of the button after choosing a slot: '$label'?" --predict "Yes, keep it short" --choice "Longer label" | head -1)"
  $A answer "$id" "Yes, keep it short" --via review >/dev/null
  $A score "$id" >/dev/null
done
step $A domains

# Five right in a row: the session may now decide copy alone, and says so. Mara can undo it.
step $A decide copy "Label of the cancel link?" --decision "Cancel lesson"

# Pricing stays reserved, however good the streak elsewhere.
step $A ask pricing "Lesson pack of ten at a lower unit price?" --predict "Yes, 10 % off" --choice "No pack"
set +e
step $A decide pricing "Lesson pack price?" --decision "Ten for the price of nine"
step $A ask copy "Should we merge the new booking flow?" --predict "Yes"
set -e
step $A queue
step $A stats
echo
echo "Demo repository: $DEMO"
