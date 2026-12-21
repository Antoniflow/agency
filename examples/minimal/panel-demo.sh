#!/usr/bin/env bash
# The panel on a fictional week of Mara (Fernbill, an app that turns a freelancer's hours into invoices) in a throwaway repository.
# Usage: bash examples/minimal/panel-demo.sh      Everything shown is made up; nothing leaves this machine.
set -eu
unset CLAUDECODE CLAUDE_CODE_CHILD_SESSION CLAUDE_CODE_SESSION_ID CLAUDE_CODE_ENTRYPOINT  # this script plays Mara at her own terminal, so it must not look like a Claude Code shell
HERE="$(cd "$(dirname "$0")/../.." && pwd)"
DEMO="$(mktemp -d)/fernbill"
git init -q -b main "$DEMO" && cd "$DEMO"
python3 "$HERE/agency.py" init . --owner "Mara" >/dev/null
cp "$HERE/examples/minimal/brain.md" .agency/brain.md
printf '{\n  "owner": "Mara",\n  "reserved_domains": ["clients"]\n}\n' > .agency/config.json
A="python3 .agency/agency.py"
# Mara answers at her own terminal; a pseudo-terminal stands in for her (only her terminal or one click in her panel counts).
mara() { python3 -c 'import pty,subprocess,sys; m,s=pty.openpty(); sys.exit(subprocess.run(sys.argv[1:],stdin=s).returncode)' "$@"; }
mkdir -p .claude/agents
team() { # name, group, description
  printf -- '---\nname: %s\ngroup: %s\ndescription: "%s"\nmodel: opus\n---\n\nYou are the %s team of Fernbill.\n' "$1" "$2" "$3" "$1" > ".claude/agents/$1.md"
  mkdir -p ".claude/skills/$1"; printf '# Rules of the %s team\n\nKeep this file under 200 lines.\n' "$1" > ".claude/skills/$1/RULES.md"
}
team design Build "Screens and components of Fernbill, checked on a phone and on a laptop."
team copy Build "Every word of Fernbill a freelancer or their client reads, short and plain."
team back-end Build "Invoices, PDFs, payments, e-mails and the database."
team product Product "How a freelancer really goes from hours worked to a paid invoice."
team review Verify "Independent check of the real invoicing path before a release."
team seo Growth "Search pages for freelancers looking for invoicing help. Runs only when Mara asks."
d() { python3 -c "import datetime,sys;print((datetime.date.today()-datetime.timedelta(days=int(sys.argv[1]))).isoformat())" "$1"; }
# Logs: copy works every day and has not archived its log (Health shows it); product has been quiet for a month.
for n in $(seq 34 -1 1); do echo "- $(d $((n % 12))) | wrote the labels of an invoice screen | Rules: C-2" >> .claude/skills/copy/LOG.md; done
for n in 3 6 9; do echo "- $(d $n) | invoice card and dashboard | Rules: D-1" >> .claude/skills/design/LOG.md; done
for n in 2 5; do echo "- $(d $n) | PDF and payment API | Rules: none" >> .claude/skills/back-end/LOG.md; done
echo "- $(d 30) | reviewed the first-invoice journey | Rules: P-1" >> .claude/skills/product/LOG.md
echo "- $(d 4) | checked the refund flow | Rules: V-2" >> .claude/skills/review/LOG.md
# The back-end rules grew past their cap (Health shows it as needing Mara).
python3 -c "import sys;open(sys.argv[1],'a').write(''.join('- B-%d. Fictional rule about invoices, kept long on purpose to pass the cap of the demo.\n' % i for i in range(1, 140)))" .claude/skills/back-end/RULES.md

# Copy predictions right in a row, two of them asked blind: copy is earned.
earned() { $A domains --json | python3 -c 'import json,sys; sys.exit(0 if any(r["domain"]=="copy" and r["earned"] for r in json.load(sys.stdin)["domains"]) else 1)'; }
while IFS='|' read -r q p; do
  earned && break
  id="$($A ask copy "$q" --predict "$p" --choice "Something longer" | head -1)"
  mara $A answer "$id" "$p" --via review >/dev/null; $A score "$id" >/dev/null
done <<'Q'
Main button on a new invoice?|Send invoice
Button to add a client?|New client
Link to the PDF?|Download PDF
Button to remind a client?|Send reminder
Button to close the editor?|Done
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
# Design: four right, then one miss.
for i in 1 2 3 4; do
  id="$($A ask design "Money owed first on screen $i?" --predict "Yes" --choice "Invoice list first" | head -1)"
  mara $A answer "$id" "Yes" --via review >/dev/null; $A score "$id" >/dev/null
done
id="$($A ask design "Show the client's logo on the invoice card?" --predict "Yes" --choice "No" | head -1)"
mara $A answer "$id" "No" --via review >/dev/null; $A score "$id" >/dev/null
$A decide copy "Label of the cancel link?" --decision "Cancel" --undo "Back to Close" --session s1 >/dev/null || true
$A decide copy "Subject of the invoice e-mail?" --decision "Your invoice from {business}" --undo "Back to Invoice {number}" --session s1 >/dev/null || true
# Answered, not scored yet by the session that asked.
id="$($A ask copy "Title of the clients page: 'Your clients'?" --predict "Yes" --choice "Customers" --session s5 | head -1)"
mara $A answer "$id" "Yes" --via review >/dev/null
id="$($A ask design "Show the due date on the invoice card?" --predict "No, on the invoice page" --choice "Yes" | head -1)"
mara $A answer "$id" "Only when it is late" --via review >/dev/null

# What waits for Mara now.
$A ask onboarding "Import: keep spreadsheet rows that have no client e-mail?" --predict "Yes, ask for it before the first invoice" --choice "No, skip the row" --blocking --session s2 >/dev/null
$A ask pricing "A yearly Pro plan with two months free?" --predict "Yes, two months free" --choice "Monthly only" --session s3 >/dev/null
$A ask design "Empty state with no client yet: a sample invoice or a blank form?" --predict "A sample invoice" --choice "A blank form" --evidence "https://example.com/mockup" --session s4 >/dev/null

# The room.
$A room ask design product "Can one invoice hold two currencies?" >/dev/null || true
$A room answer t1 product "No, one currency per invoice, the client's." --source "product annex" >/dev/null
$A room ask back-end copy "Wording for a failed payment?" >/dev/null || true
$A room answer t2 copy "Your payment did not go through. Nothing was charged." --source "copy rule C-4" >/dev/null
$A room ask copy back-end "What does the e-mail say when a Pro renewal payment fails?" >/dev/null || true
$A room wake t3 --by copy >/dev/null

# The chief of staff's notes and last report.
cat >> .agency/scores.md <<'S'
- 2026-12-10 | copy | C-2 | +2 | agreement | "perfect, short"
- 2026-12-11 | copy | C-2 | +2 | agreement | "yes, that length"
- 2026-12-12 | copy | C-2 | +1 | help | room t2
- 2026-12-11 | design | D-3 | -2 | correction | "no logo on the card"
- 2026-12-12 | design | D-3 | -2 | correction | "again, no logos"
- 2026-12-13 | design | D-3 | -1 | reinvented | room t1
S
cat >> .agency/reports.md <<'R'

## 2026-12-12

### What Mara's reactions said
Copy: three agreements on short labels. Design: two corrections on client logos shown on invoice cards.

### Proposed
- Reinforce C-2 (short labels): three events on two days, +5.
- Rewrite D-3 at its source: never show a client logo on an invoice card. Draft pull request opened.

### Brain
One line proposed, in Mara's words: "no logos on the cards". Waiting for her merge.
R

# Big projects under way, with their steps (In progress tab).
NOW="$(date +%s)"
at() { AGENCY_NOW=$((NOW - $1 * 60)) $A "${@:2}" >/dev/null; }
at 300 project open upgrade "Upgrade from Free to Pro" --shared
at 300 project open upgrade-plans "Plan picker" --in upgrade --step "build:Free and Pro side by side" --step "review:Design review"
at 300 project open upgrade-pay "Card payment" --in upgrade --step "build:Pay by card" --step "check:Refused and expired cards"
at 290 project open upgrade-mail "Receipt e-mails" --in upgrade --step "build:Receipt after the upgrade" --step "+review:Wording"
at 280 project step upgrade-pay 1 doing
at 190 project step upgrade-pay 1 done
at 100 project step upgrade-pay 2 doing --news "Refused cards pass, testing expired ones"
at 50 project step upgrade-plans 1 doing --news "Plan cards done, yearly toggle next"
at 60 project step upgrade-mail 1 waiting --news "Waits on Mara: one receipt a month or one a year?"
at 200 project open import "Import clients from a spreadsheet" --step "build:Read the spreadsheet" --step "review:Design review" --step "check:Real file check"
at 195 project step import 1 doing
at 70 project step import 1 done
at 12 project step import 2 doing --news "Columns matched, rows with no e-mail wait on q14"
for p in due-reminder duplicate; do
  at 1500 project open "$p" "$([ $p = due-reminder ] && echo 'Reminder before an invoice is due' || echo 'Duplicate an invoice in one click')" --step "build:Build" --step "check:Check"
  for n in 1 2 3; do at 1400 project step "$p" $n done; done
  at 1380 project done "$p"
done

# Two bets, written before they are tried (Learning, Bets).
$A bet add preview-first --hypothesis "New users send their first invoice sooner when they see the PDF before the form" --signal "three new users in a row asked what their client will see" --know "first invoices sent on day one over the next wave" --undo "form first again, the preview behind a button" >/dev/null
$A bet set preview-first held >/dev/null
$A bet add client-reminders --hypothesis "Fernbill reminds the client, not the freelancer, when an invoice is late" --signal "two support e-mails in one week said 'I hate chasing my clients'" --know "share of late invoices paid within a week of the reminder" --undo "switch the reminder off" >/dev/null

# Fictional Claude Code transcripts for the Teams measures (Results, missions). Made up, outside the repository.
TX="$(dirname "$DEMO")/fictional-transcripts"
python3 - "$TX" <<'PY'
import datetime, json, os, random, sys
out = sys.argv[1]; random.seed(7); os.makedirs(out, exist_ok=True)
today = datetime.date.today()
asks = ["Add a reminder when an invoice is late", "Let the freelancer duplicate an invoice", "Show VAT on the PDF",
        "Export invoices as a spreadsheet for my accountant", "Add a filter for unpaid invoices", "Make the time log start on Monday",
        "Let the client pay by bank transfer", "Show the total owed on the dashboard", "Add the client's address to the PDF"]
fixes = ["No, the send button must stay at the bottom", "Still wrong on the phone, the table overflows", "Not what I asked, keep the list",
         "You forgot the VAT line", "Again the date is in the wrong format"]
oks = ["ok go ahead", "perfect", "yes", "looks good, thanks"]
qs = ["Why does the PDF load slowly?", "How many invoices are unpaid?"]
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
[ -n "${DEMO_STATE_ONLY:-}" ] && { $A queue; $A domains; $A stats; exit 0; }
exec $A panel "$@"
