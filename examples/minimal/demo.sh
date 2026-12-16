#!/usr/bin/env bash
# A short tour of Agency in a throwaway repository, with the fictional brain of this folder (Mara and Fernbill are made up).
# Usage: bash examples/minimal/demo.sh
set -eu
HERE="$(cd "$(dirname "$0")/../.." && pwd)"
DEMO="$(mktemp -d)/fernbill"
git init -q -b main "$DEMO" && cd "$DEMO"
step() {
  local shown="" a
  for a in "$@"; do case "$a" in *[[:space:]?\'!]*) shown="$shown\"$a\" " ;; *) shown="$shown$a " ;; esac; done
  printf '\n\033[1m$ %s\033[0m\n' "$shown"; "$@"
}
# Mara answers at her own terminal. Here a pseudo-terminal stands in for her: only answers from her terminal or from a
# single click in her panel extend a streak. Answers typed by a script or relayed from the chat are recorded, never counted.
mara() { python3 -c 'import pty,subprocess,sys; m,s=pty.openpty(); sys.exit(subprocess.run(sys.argv[1:],stdin=s).returncode)' "$@"; }

step python3 "$HERE/agency.py" init . --owner "Mara"
cp "$HERE/examples/minimal/brain.md" .agency/brain.md
printf '{\n  "owner": "Mara",\n  "reserved_domains": ["clients"]\n}\n' > .agency/config.json
A="python3 .agency/agency.py"

ask() { # <question> <prediction> <Mara's answer>
  if [ "$2" = "$3" ]; then other="Something longer"; else other="$3"; fi
  out="$($A ask copy "$1" --predict "$2" --choice "$other" --session demo)"
  id="$(echo "$out" | head -1)"
  case "$out" in *"without your prediction"*) blind=" (asked blind)" ;; *) blind="" ;; esac
  mara $A answer "$id" "$3" --via review >/dev/null
  $A score "$id" >/dev/null
  if [ "$2" = "$3" ]; then v="right"; else v="WRONG"; fi
  printf '  %-4s %-44s predicted %-16s Mara: %-16s %s%s\n' "$id" "$1" "\"$2\"" "\"$3\"" "$v" "$blind"
}

printf '\n\033[1mThe session asks copy questions while it builds, each with its prediction. Mara answers.\033[0m\n'
ask "Main button on a new invoice?" "Send invoice" "Send invoice"
ask "Label once a client has paid?" "Paid" "Mark as paid"
ask "Button to add a client?" "New client" "New client"
ask "Link to the PDF?" "Download PDF" "Download PDF"
ask "Empty invoice list says?" "No invoices yet" "No invoices yet"
ask "Button to remind a client?" "Send reminder" "Send reminder"
ask "Button to close the editor?" "Done" "Done"

# Five right in a row, but one miss before: not enough evidence yet.
set +e
step $A decide copy "Label of the cancel link?" --decision "Cancel"
set -e
printf '\n\033[1mOne more right answer.\033[0m\n'
ask "Button to duplicate an invoice?" "Duplicate" "Duplicate"
step $A domains

# Now the session may decide copy alone, visibly. Mara can undo it.
step $A decide copy "Label of the cancel link?" --decision "Cancel" --session demo

# Pricing stays Mara's, whatever the domain the question is filed under, and so does every merge.
set +e
step $A decide copy "Upgrade button: Pro at 9 a month?" --decision "Pro, 9 a month"
step $A decide copy "Merge the new upgrade flow?" --decision "Merged"
set -e
step $A ask pricing "A yearly Pro plan with two months free?" --predict "Yes, two months free" --choice "Monthly only" --session demo
step $A queue
step $A stats
echo
echo "Demo repository: $DEMO"
