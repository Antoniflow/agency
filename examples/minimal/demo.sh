#!/usr/bin/env bash
# A two-minute tour of Agency in a throwaway repository, with the fictional brain of this folder.
# Usage: bash examples/minimal/demo.sh
set -eu
HERE="$(cd "$(dirname "$0")/../.." && pwd)"
DEMO="$(mktemp -d)/fernbill"
git init -q -b main "$DEMO" && cd "$DEMO"
step() { printf '\n\033[1m$ %s\033[0m\n' "$*"; "$@"; }

step python3 "$HERE/agency.py" init . --owner "Mara"
cp "$HERE/examples/minimal/brain.md" .agency/brain.md
printf '{\n  "owner": "Mara",\n  "reserved_domains": ["clients"]\n}\n' > .agency/config.json
A="python3 .agency/agency.py"

# The session asks five copy questions, each with its predicted answer. Mara accepts the prediction each time.
for label in "Send invoice" "Mark as paid" "New client" "Download PDF" "Done"; do
  id="$($A ask copy "Button label on the invoice screen: '$label'?" --predict "Yes, keep it short" --choice "Longer label" | head -1)"
  $A answer "$id" "Yes, keep it short" --via review >/dev/null
  $A score "$id" >/dev/null
done
step $A domains

# Five right in a row: the session may now decide copy alone, and says so. Mara can undo it.
step $A decide copy "Label of the cancel link?" --decision "Cancel"

# Pricing stays reserved, however good the streak elsewhere.
step $A ask pricing "A yearly Pro plan with two months free?" --predict "Yes, two months free" --choice "Monthly only"
set +e
step $A decide pricing "Price of the Pro plan?" --decision "9 a month"
step $A ask copy "Should we merge the new upgrade flow?" --predict "Yes"
set -e
step $A queue
step $A stats
echo
echo "Demo repository: $DEMO"
