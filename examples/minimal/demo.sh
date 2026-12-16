#!/usr/bin/env bash
# A short tour of Agency in a throwaway repository, with the fictional brain of this folder (Mara and Fernbill are made up).
# Usage: bash examples/minimal/demo.sh
set -eu
unset CLAUDECODE CLAUDE_CODE_CHILD_SESSION CLAUDE_CODE_SESSION_ID CLAUDE_CODE_ENTRYPOINT  # this script plays Mara at her own terminal, so it must not look like a Claude Code shell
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
  id="$($A ask copy "$1" --predict "$2" --choice "$other" --session demo | head -1)"
  if $A queue --json | python3 -c 'import json,sys; sys.exit(0 if [x for x in json.load(sys.stdin)["items"] if x["id"]==sys.argv[1]][0]["blind"] else 1)' "$id"; then blind=" (asked blind)"; else blind=""; fi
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

# Five right in a row, but one miss before: not enough evidence yet (or fewer than two of the five were asked blind).
set +e
step $A decide copy "Label of the cancel link?" --decision "Cancel" --undo "Back to Close"
set -e
earned() { $A domains --json | python3 -c 'import json,sys; sys.exit(0 if any(r["domain"]=="copy" and r["earned"] for r in json.load(sys.stdin)["domains"]) else 1)'; }
printf '\n\033[1mMore right answers, until copy is earned. About one question in five is asked blind, at random.\033[0m\n'
while IFS='|' read -r q p; do
  earned && break
  ask "$q" "$p" "$p"
done <<'Q'
Button to duplicate an invoice?|Duplicate
Title of the settings page?|Settings
Button to archive a client?|Archive
Label of the tax field?|Tax
Button to preview a PDF?|Preview
Link back to all invoices?|All invoices
Label of the notes field?|Notes
Button to save a draft?|Save draft
Title of the reports page?|Reports
Label of the due date?|Due date
Label of the client name?|Client name
Label of the client e-mail?|Client e-mail
Label of the invoice number?|Invoice number
Label of the issue date?|Issue date
Label of the payment terms?|Payment terms
Label of the currency?|Currency
Label of the VAT number?|VAT number
Label of the discount line?|Discount line
Label of the total due?|Total due
Label of the amount paid?|Amount paid
Label of the balance?|Balance
Label of the payment method?|Payment method
Label of the bank details?|Bank details
Label of the late fee?|Late fee
Label of the item description?|Item description
Label of the quantity?|Quantity
Label of the unit price?|Unit price
Label of the subtotal?|Subtotal
Label of the shipping?|Shipping
Label of the purchase order?|Purchase order
Label of the company address?|Company address
Label of the footer note?|Footer note
Label of the reminder delay?|Reminder delay
Label of the thank-you note?|Thank-you note
Label of the receipt?|Receipt
Label of the credit note?|Credit note
Label of the recurring invoice?|Recurring invoice
Label of the export button?|Export button
Label of the import button?|Import button
Label of the search box?|Search box
Label of the filter menu?|Filter menu
Label of the sort menu?|Sort menu
Label of the help link?|Help link
Label of the sign-out link?|Sign-out link
Q
step $A domains

# Now the session may decide copy alone, visibly, saying how to undo it. About one decision in five goes to Mara first.
step $A decide copy "Label of the cancel link?" --decision "Cancel" --undo "Back to Close" --session demo

# Pricing stays Mara's, whatever the domain the question is filed under, and so does every merge.
set +e
step $A decide copy "Upgrade button: Pro at 9 a month?" --decision "Pro, 9 a month" --undo "Old label"
step $A decide copy "Merge the new upgrade flow?" --decision "Merged" --undo "Revert"
set -e
step $A ask pricing "A yearly Pro plan with two months free?" --predict "Yes, two months free" --choice "Monthly only" --session demo
step $A queue
step $A stats
echo
echo "Demo repository: $DEMO"
