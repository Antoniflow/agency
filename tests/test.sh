#!/usr/bin/env bash
# End-to-end test of Agency in a throwaway git repository. Usage: bash tests/test.sh
set -u
HERE="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
PASS=0
FAIL=0
ok() { PASS=$((PASS + 1)); }
ko() { FAIL=$((FAIL + 1)); echo "FAIL: $1"; }
expect() { # expect <exit code> <description> <command...>
  local want="$1" what="$2"; shift 2
  OUT="$("$@" 2>&1)"; local got=$?
  if [ "$got" = "$want" ]; then ok; else ko "$what (exit $got, wanted $want): $OUT"; fi
}
has() { case "$OUT" in *"$1"*) ok ;; *) ko "$2: output lacks '$1': $OUT" ;; esac; }
# The owner at a real terminal: the command runs with a terminal on its standard input, as `review` does.
term() { python3 -c 'import pty,subprocess,sys; m,s=pty.openpty(); sys.exit(subprocess.run(sys.argv[1:],stdin=s).returncode)' "$@"; }

cd "$TMP" && git init -q -b main project && cd project || exit 1
export AGENCY_TODAY=2026-12-01
export AGENCY_NO_PANEL=1
A="python3 .agency/agency.py"

expect 2 "init refuses without an owner" python3 "$HERE/agency.py" init .
expect 0 "init" python3 "$HERE/agency.py" init . --owner "Mara"
has "installed" "init output"
expect 0 "init again keeps the brain" python3 "$HERE/agency.py" init .
has "= .agency/brain.md (kept" "second init"
grep -q '"owner": "Mara"' .agency/config.json && ok || ko "owner written in config"
grep -q 'hook session-start' .claude/settings.json && ok || ko "session hook wired"
grep -q '"matcher": "startup|clear|compact"' .claude/settings.json && ok || ko "the brief is not sent again on a resumed session"
grep -q '.agency/predictions.md merge=union' .gitattributes && ok || ko "the ledgers merge without conflict"
expect 0 "doctor passes on a fresh install, the empty brain is a warning" python3 .agency/agency.py doctor
has "warn 0 dated brain line" "doctor warns about the empty brain"
has "the SessionStart hook runs" "doctor runs the hooks"
expect 0 "brain add" python3 .agency/agency.py brain add rule "New users reach a first invoice in two minutes" "two minutes, no more"
grep -q '^- \[rule\] (2026-12-01) New users reach a first invoice in two minutes. "two minutes, no more"$' .agency/brain.md && ok || ko "brain add writes one dated line"
expect 2 "brain add refuses an unknown type" python3 .agency/agency.py brain add wish "x" "y"
[ "$(grep -c 'agency.py' .claude/settings.json)" = 2 ] && ok || ko "hooks wired once, not twice"

# The brain and the session brief.
cat >> .agency/brain.md <<'EOF'
- [rule] (2026-11-20) Shorter text wins over complete text. "cut it in half"
- [taste] (2026-08-01) Dark mode first. "dark is our brand"
EOF
OUT="$(echo '{"session_id":"s1"}' | $A hook session-start)"
has "Mara's chief of staff" "brief title"
has "--session s1" "brief carries the session id"
has "No domain is earned yet" "nothing earned at start"
has "reconfirm" "a line older than 60 days is marked (AG-4)"
has "Shorter text wins" "brief carries the brain"

# Asking: refusals first.
expect 2 "a question needs a prediction" $A ask copy "Which headline?"
expect 2 "a merge is asked in production only" $A ask copy "Should we merge the onboarding branch?" --predict "Yes"
expect 2 "no secret in the queue" $A ask copy "Use key sk-ant-abcdefghijklmnopqrstuvwxyz0123?" --predict "No"
expect 2 "no e-mail address in the queue" $A ask copy "Write to someone@example.com?" --predict "No"
expect 2 "no IBAN in the queue" $A ask copy "Refund to FR76 3000 6000 0112 3456 7890 189?" --predict "No"
expect 2 "no card number in the queue" $A ask copy "Charge 4111 1111 1111 1111 again?" --predict "No"
expect 2 "no US phone number in the queue" $A ask copy "Call (415) 555-0132 back?" --predict "No"
expect 0 "an invoice number is not a card" $A ask copy "Show invoice 2026-0001234 in the list?" --predict "Yes" --session s0
expect 0 "withdraw it" $A withdraw "$(echo "$OUT" | head -1)"
expect 2 "no personal domain" $A ask personal "Which flat?" --predict "The first"
expect 2 "duplicate choices refused" $A ask copy "Which headline?" --predict "A" --choice "a"
expect 0 "a release question in production" $A ask production "Merge the onboarding branch?" --predict "Yes" --session s1
has "rank: reserved" "production is reserved"

# Five right answers in a row earn a domain.
for i in 1 2 3 4 5; do
  expect 0 "ask $i" $A ask copy "Headline variant $i?" --predict "Short one" --choice "Long one" --session s1
  id="$(echo "$OUT" | head -1)"
  expect 0 "answer $i" term $A answer "$id" "Short one" --via review
  has "prediction right" "accepting the prediction is right"
  expect 0 "score $i" $A score "$id"
done
expect 2 "production can never be decided alone" $A decide production "Merge it?" --decision "Merged"
expect 2 "a price is never decided alone, whatever the domain" $A decide copy "Button label: Pro at 12 per month?" --decision "Pro, 12 a month"
expect 2 "a merge is never decided alone, whatever the domain" $A decide copy "Merge the new upgrade flow?" --decision "Merged"
expect 2 "a contract is never decided alone" $A decide copy "Wording of the terms of service?" --decision "Short"
expect 0 "copy is earned" $A decide copy "Button label for signup?" --decision "Start now" --session s1
grep -q '| self$' .agency/predictions.md && ok || ko "a self line is written"
expect 0 "domains" $A domains
has "copy             EARNED" "copy shows as earned"
OUT="$(echo '{"session_id":"s1"}' | $A hook session-start)"
has "earned domains: copy" "the brief grants the earned domain"

# Undo resets the streak.
did="$(echo "$OUT" >/dev/null; $A queue --json | python3 -c 'import json,sys; print([x["id"] for x in json.load(sys.stdin)["items"] if x["type"]=="decision"][0])')"
expect 2 "undo needs a source" $A undo "$did"
expect 0 "undo" $A undo "$did" --via review
expect 2 "an undone decision blocks the domain" $A decide copy "Another label?" --decision "Go"
expect 0 "score the undo" $A score "$did"
expect 2 "the streak starts again after an undo" $A decide copy "Another label?" --decision "Go"

# Free answers are judged on the owner's words, and delivered to the asking session once.
expect 0 "ask design" $A ask design "Hero image or none?" --predict "None" --session s2
q="$(echo "$OUT" | head -1)"
expect 0 "free answer" $A answer "$q" "Actually keep a small image" --via review
has "to be judged" "free answer awaits a verdict"
expect 2 "free answer needs a verdict" $A score "$q"
OUT="$(echo '{"session_id":"s2"}' | $A hook turn)"
has "Actually keep a small image" "the turn hook delivers the answer"
OUT="$(echo '{"session_id":"s2"}' | $A hook turn)"
[ -z "$OUT" ] && ok || ko "an answer is delivered once: $OUT"
expect 0 "free answer scored wrong" $A score "$q" --verdict wrong
expect 2 "a click verdict cannot be changed" $A score "$(echo q2)" --verdict wrong

# Stats count production apart.
expect 0 "stats" $A stats --json
python3 -c '
import json,sys
d=json.loads(sys.argv[1])
t=d["totals"]["excluding_production"]
assert t["judged"]==7 and t["right"]==5, t
assert "terminal" in d["by_channel_excluding_production"], d["by_channel_excluding_production"]
' "$OUT" && ok || ko "stats totals: $OUT"

# Only the owner's own channel earns: answers typed by a script, relayed from the chat or judged by the session never do.
for i in 1 2 3 4 5; do
  $A ask ui "Corner radius $i?" --predict "8px" --session s3 >/dev/null
  id="$($A queue --json | python3 -c 'import json,sys; print([x["id"] for x in json.load(sys.stdin)["items"] if x["state"]=="open"][-1])')"
  if [ "$i" -le 3 ]; then $A answer "$id" "8px" --via review >/dev/null; else $A answer "$id" "8px" --via chat >/dev/null; fi
  $A score "$id" >/dev/null
done
expect 2 "five rights from a script and the chat earn nothing" $A decide ui "Corner radius of cards?" --decision "8px"
has "streak of 0 out of 5 counted answers" "the refusal says why"
grep -q '| script$' .agency/predictions.md && ok || ko "a script answer is tagged in the ledger"
grep -q '| chat$' .agency/predictions.md && ok || ko "a chat answer is tagged in the ledger"

# A streak is not enough when the domain missed a lot before: the lower bound must clear 0.5.
for i in 1 2 3 4 5 6 7 8 9 10; do
  $A ask layout "Grid $i?" --predict "Two columns" --choice "One column" --session s3 >/dev/null
  id="$($A queue --json | python3 -c 'import json,sys; print([x["id"] for x in json.load(sys.stdin)["items"] if x["state"]=="open"][-1])')"
  if [ "$i" -le 5 ]; then term $A answer "$id" "One column" --via review >/dev/null; else term $A answer "$id" "Two columns" --via review >/dev/null; fi
  $A score "$id" >/dev/null
done
expect 2 "five right after five wrong is not enough" $A decide layout "Grid of the dashboard?" --decision "Two columns"
has "too many misses" "the refusal names the bound"

# One decision in five that an earned domain would take alone goes to the owner first.
for i in 1 2 3 4 5; do
  $A ask labels "Label $i?" --predict "Send" --session s4 >/dev/null
  id="$($A queue --json | python3 -c 'import json,sys; print([x["id"] for x in json.load(sys.stdin)["items"] if x["state"]=="open"][-1])')"
  term $A answer "$id" "Send" --via review >/dev/null
  $A score "$id" >/dev/null
done
for i in 1 2 3 4; do expect 0 "labels decision $i" $A decide labels "Label of button $i?" --decision "Save" --session s4; done
expect 0 "the fifth goes to the owner" $A decide labels "Label of button 5?" --decision "Save" --session s4
has "Not decided: audit" "an audit is announced"
$A queue --json | python3 -c 'import json,sys; x=[i for i in json.load(sys.stdin)["items"] if i.get("audit")]; assert len(x)==1 and x[0]["state"]=="open" and x[0]["predict"]=="Save", x' && ok || ko "the audit waits in the queue with the decision as prediction"

# One question in five is asked blind: no prediction shown, never in the bulk button.
$A queue --json | python3 -c 'import json,sys; b=[i for i in json.load(sys.stdin)["items"] if i.get("blind")]; assert b, "no blind question"' && ok || ko "some questions are asked blind"
grep -q " blind$" .agency/predictions.md && ok || ko "a blind answer is tagged in the ledger"

# Two branches that each add ledger lines merge without a conflict.
git add -A >/dev/null && git -c user.name=t -c user.email=t@t commit -qm base >/dev/null
git checkout -qb side
echo "- 2026-12-01 | copy | Side question? | predicted: A | actual: A | right | terminal" >> .agency/predictions.md
git -c user.name=t -c user.email=t@t commit -qam side
git checkout -q main
echo "- 2026-12-01 | copy | Main question? | predicted: B | actual: B | right | terminal" >> .agency/predictions.md
git -c user.name=t -c user.email=t@t commit -qam main
expect 0 "the ledgers of two branches merge" git -c user.name=t -c user.email=t@t merge -q --no-edit side
grep -q 'Side question' .agency/predictions.md && grep -q 'Main question' .agency/predictions.md && ok || ko "both lines are kept"

# The room.
mkdir -p .claude/agents .claude/skills/design
printf -- '---\nname: design\n---\n' > .claude/agents/design.md
printf -- '---\nname: copy\n---\n' > .claude/agents/copy.md
echo "- D-1 (2026-11-02) Buttons are at least 44 px tall on mobile screens." > .claude/skills/design/RULES.md
expect 2 "the room refuses an unknown team" $A room ask copy legal "Can we say free?"
expect 2 "a team does not ask itself" $A room ask copy copy "Which tone?"
expect 0 "already written comes back first" $A room ask copy design "How tall are buttons on mobile screens?"
has "Already written" "room finds the rule"
has "D-1" "room cites the rule"
expect 3 "nothing written: to wake" $A room ask copy design "Which illustration style for the empty inbox?"
has "TO WAKE: design" "room says who to wake"
t="$(echo "$OUT" | sed -n 's/.*(thread \(t[0-9]*\)).*/\1/p')"
OUT="$(echo '{"session_id":"s3"}' | $A hook turn)"
has "Room: 1 thread" "the turn hook shows the waiting thread"
expect 0 "wake" $A room wake "$t" --by copy
has "You wake nobody" "wake prints the brief"
expect 2 "a question wakes once" $A room wake "$t" --by main
expect 2 "the woken team wakes nobody (depth 1)" $A room wake t1 --by design
expect 0 "the woken team raises" $A room raise "$t" design "No rule on illustrations yet."
expect 0 "escalate to the owner" $A room escalate "$t" --domain design --predict "Line drawings"
expect 2 "a thread with the owner takes no room answer" $A room answer "$t" design "Photos"
expect 0 "pending is empty" $A room pending
has "Nobody to wake" "nothing left to route"

# Scores.
cat >> .agency/scores.md <<'EOF'
- 2026-11-20 | copy | C-2 | +2 | agreement | "perfect, short"
- 2026-11-21 | copy | C-2 | +2 | agreement | "yes, that length"
- 2026-11-22 | copy | C-2 | +1 | help | room t1
- 2026-11-22 | copy | C-3 | +5 | agreement | "x"
EOF
expect 1 "scores reports the malformed line" $A scores
has "reinforce copy" "three events on two days reach reinforce"
has "LINE" "the bad line is named"

# Big projects, for the panel's In progress tab.
expect 2 "a small task is not a project" $A project open tiny "One step" --step "build:Do it"
expect 2 "a project id is lower-case" $A project open "Big One" "Title" --step "build:a" --step "check:b"
expect 2 "an unknown kind of step is refused" $A project open signup "Signup" --step "paint:a" --step "check:b"
expect 2 "no secret in a project" $A project open signup "Key sk-ant-abcdefghijklmnopqrstuvwxyz0123" --step "build:a" --step "check:b"
expect 0 "open a project" $A project open signup "New signup" --step "build:Form" --step "+review:Copy pass"
expect 2 "an open project is not opened twice" $A project open signup "Again" --step "build:a" --step "check:b"
expect 0 "list" $A project list
has "[todo] Ship (ship)" "the release step is added at the end"
expect 0 "a lot of a bigger project" $A project open billing "Billing" --shared
expect 0 "its first lot" $A project open billing-api "Billing API" --in billing --step "build:Endpoints"
expect 2 "a lot has its own steps" $A project open billing-ui "Billing screens" --in billing
expect 2 "a step state is one of four" $A project step signup 1 started
expect 2 "a step number exists" $A project step signup 9 done
AGENCY_NOW=1795000000 expect 0 "a step starts" $A project step signup 1 doing --news "Form fields in place"
AGENCY_NOW=1795003000 expect 0 "a step ends" $A project step signup 1 done
expect 0 "a thing not to forget" $A project point signup "Check the error message"
expect 2 "done is refused while steps remain" $A project done signup
has "Copy pass" "the refusal names what remains"
expect 2 "a lot is not closed alone" $A project done billing-api
expect 0 "json list" $A project list --json
python3 -c '
import json,sys
d=json.loads(sys.argv[1])["projects"]
b=[p for p in d["open"] if p["id"]=="billing"][0]
assert [s["title"] for s in b["steps"]]==["Merge everything","Full check","Real-user test","Ship"], b["steps"]
assert b["lots"][0]["id"]=="billing-api" and b["steps"][2]["with"] is True
s=[p for p in d["open"] if p["id"]=="signup"][0]
assert [x["title"] for x in s["steps"]][-2:]==["Check the error message","Ship"], s["steps"]
assert s["steps"][0]["end"]-s["steps"][0]["start"]==3000 and 0<s["estimate"]["ratio"]<0.95, s
' "$OUT" && ok || ko "projects: shared end, lots, point before the release, estimate: $OUT"
for n in 2 3 4; do $A project step signup $n done >/dev/null; done
expect 0 "done once every step is done" $A project done signup
grep -q '"build": \[' "$(git rev-parse --git-common-dir)/agency-projects.json" && ok || ko "a measured build time is kept"

# Bets: written before they are tried.
expect 2 "a bet says how we undo it" $A bet add short-briefs --hypothesis "Shorter briefs, fewer corrections" --know "first-try rate"
expect 2 "a bet name is lower-case words" $A bet add "Short Briefs" --hypothesis "a" --know "b" --undo "c"
expect 0 "a bet" $A bet add short-briefs --hypothesis "Shorter briefs, fewer corrections" --know "first-try rate over two weeks" --undo "restore the long briefs" --signal "three corrections on long briefs"
expect 2 "a bet is written once" $A bet add short-briefs --hypothesis "a" --know "b" --undo "c"
expect 2 "a bet state is one of four" $A bet set short-briefs won
expect 0 "a bet is held" $A bet set short-briefs held
grep -q '^- 2026-12-01 | short-briefs | held | Shorter briefs, fewer corrections | three corrections on long briefs | first-try rate over two weeks | restore the long briefs$' .agency/bets.md && ok || ko "bet line written: $(cat .agency/bets.md)"

# Settings: local to the clone, kept when Agency is switched off and on.
expect 2 "autonomy is 1, 2 or 3" $A settings --autonomy 4
expect 2 "auto-open is on or off" $A settings --auto-open yes
expect 0 "settings" $A settings --autonomy 2 --auto-open on
expect 0 "off keeps the settings" $A off
expect 0 "on" $A on
python3 -c '
import json,sys
s=json.load(open(sys.argv[1]))
assert s["autonomy"]==2 and s["auto_open"] is True and s["enabled"] is True, s
' "$(git rev-parse --git-common-dir)/agency-state.json" && ok || ko "state keeps autonomy and auto_open across off and on"
expect 0 "the session-start hook honours auto-open without failing" sh -c "echo '{}' | $A hook session-start"
has "Mara's chief of staff" "the brief still comes with auto-open on"
$A settings --auto-open off >/dev/null
mkdir -p .claude/skills/copy
for i in $(seq 1 32); do echo "- 2026-11-$(printf %02d $((i % 28 + 1))) | labels | Rules: C-2" >> .claude/skills/copy/LOG.md; done
OUT="$(echo '{}' | $A hook session-start)"
case "$OUT" in *"Automatic upkeep"*) ko "no upkeep below level 3" ;; *) ok ;; esac
expect 0 "level 3" $A settings --autonomy 3
OUT="$(echo '{}' | $A hook session-start)"
has "Automatic upkeep is on" "level 3 brings the weekly upkeep"
has "LOG-archive.md" "the upkeep names the safe fix"
OUT="$(echo '{}' | $A hook session-start)"
case "$OUT" in *"Automatic upkeep"*) ko "the upkeep comes once a week, not every session" ;; *) ok ;; esac
expect 0 "settings shows the last review" $A settings
has "last review 2026-12-01" "the upkeep wrote the review date"

# The panel: this machine only, the key on every call, the owner's clicks only.
TX="$TMP/transcripts"
mkdir -p "$TX/sess1/subagents"
python3 - "$TX" <<'PY'
import json, os, sys
d = sys.argv[1]
def user(text, ts): return json.dumps({"type": "user", "timestamp": ts, "message": {"role": "user", "content": text}})
def bot(rid, ts, model, inp, out): return json.dumps({"type": "assistant", "requestId": rid, "timestamp": ts, "message": {"id": rid, "model": model, "usage": {"input_tokens": inp, "output_tokens": out}}})
lines = [user("Add a filter for unpaid invoices", "2026-11-28T09:00:00Z"), bot("r1", "2026-11-28T09:01:00Z", "claude-sonnet-5-5", 1000000, 0),
         bot("r1", "2026-11-28T09:01:00Z", "claude-sonnet-5-5", 1000000, 0),
         user([{"type": "tool_result", "content": "ok"}], "2026-11-28T09:02:00Z"),
         user("No, keep the list first", "2026-11-28T09:03:00Z"), user("Show the VAT on the PDF", "2026-11-28T09:05:00Z"),
         user("<system-reminder>x</system-reminder>", "2026-11-28T09:06:00Z"), user("ok go ahead", "2026-11-28T09:07:00Z"),
         user("Add the address to the e-mail", "2026-11-10T09:00:00Z")]
open(os.path.join(d, "sess1.jsonl"), "w").write("\n".join(lines) + "\n")
open(os.path.join(d, "sess1/subagents/agent-a.jsonl"), "w").write(bot("r9", "2026-11-28T09:04:00Z", "claude-opus-5-5", 0, 100000) + "\n")
json.dump({"agentType": "design"}, open(os.path.join(d, "sess1/subagents/agent-a.meta.json"), "w"))
PY
LOG="$TMP/panel.log"
$A panel --port 0 --no-open --transcripts "$TX" > "$LOG" 2>&1 &
PANEL=$!
for i in $(seq 1 50); do grep -q 'http://127.0.0.1' "$LOG" && break; sleep 0.1; done
URL="$(sed -n 's/.*\(http:\/\/127\.0\.0\.1:[0-9]*\)\/?k=.*/\1/p' "$LOG" | head -1)"
KEY="$(sed -n 's/.*?k=\([A-Za-z0-9_-]*\).*/\1/p' "$LOG" | head -1)"
[ -n "$URL" ] && [ -n "$KEY" ] && ok || ko "panel prints its link: $(cat "$LOG")"
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
[ "$(code "$URL/")" = 200 ] && ok || ko "panel page served"
[ "$(code "$URL/api/state")" = 403 ] && ok || ko "state refused without the key"
[ "$(code -H "X-Agency-Key: wrong" "$URL/api/state")" = 403 ] && ok || ko "state refused with a wrong key"
[ "$(code -H "X-Agency-Key: $KEY" -H "Host: evil.example:80" "$URL/api/state")" = 403 ] && ok || ko "another host is refused"
OUT="$(curl -s -H "X-Agency-Key: $KEY" "$URL/api/state")"
python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert d["owner"]=="Mara" and d["queue"]["open"] and any(r["domain"]=="copy" for r in d["domains"]), d' "$OUT" && ok || ko "state carries queue and domains: $OUT"
# Measure: Sonnet 5.5, 1M input tokens = $2.00; Opus 5.5, 100k output tokens = $2.00; a reply logged twice counts once.
python3 -c '
import json,sys
d=json.loads(sys.argv[1])
assert d["settings"]["autonomy"]==3 and d["bets"][0]["state"]=="held", d["settings"]
assert [p["id"] for p in d["projects"]["open"]]==["billing"] and d["projects"]["finished"][0]["id"]=="signup", d["projects"]
m={x["id"]:x for x in d["team"]["members"]}
assert m["design"]["missions"]==1 and m["copy"]["log_lines"]==32, m
assert any(s["team"]=="copy" and s["safe"] for s in d["team"]["signals"]), d["team"]["signals"]
r=d["results"]
assert r["available"] and r["now"]["requests"]==2 and r["now"]["first_try"]==1 and r["now"]["messages"]==4, r["now"]
assert r["before"]["requests"]==1 and r["teams"][0]["id"]=="design" and r["teams"][0]["runs"]==1, r
assert abs(r["now"]["cost"]-4.0)<1e-9 and abs(r["now"]["cost_per_success"]-4.0)<1e-9, r["now"]
' "$OUT" && ok || ko "state carries projects, bets, settings, teams and the measure from transcripts: $OUT"
mkdir -p "$TMP/none"
AGENCY_TRANSCRIPTS="$TMP/none" python3 -c 'import os,sys; sys.path.insert(0, ".agency"); import agency; r=agency.results_data(os.getcwd(), agency.transcript_data(os.getcwd()), []); assert r["available"] is False and "now" not in r, r' && ok || ko "no transcript: nothing measured, no number"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d '{"autonomy":7}' "$URL/api/settings")" = 409 ] && ok || ko "a wrong autonomy level is refused"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d '{"autonomy":1,"auto_open":false}' "$URL/api/settings")" = 200 ] && ok || ko "settings written from the panel"
$A settings | grep -q "Autonomy 1 (See), panel at session start off" && ok || ko "the panel's settings reach the clone"
expect 0 "ask for the panel" $A ask design "Round or square avatars?" --predict "Round" --choice "Square" --session s9
pq="$(echo "$OUT" | head -1)"
BODY="{\"id\":\"$pq\",\"text\":\"Round\"}"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: text/plain' -d "$BODY" "$URL/api/answer")" = 415 ] && ok || ko "a form post is refused"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Origin: https://evil.example' -H 'Content-Type: application/json' -d "$BODY" "$URL/api/answer")" = 403 ] && ok || ko "another origin is refused"
[ "$(code -X POST -H 'Content-Type: application/json' -d "$BODY" "$URL/api/answer")" = 403 ] && ok || ko "a write without the key is refused"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d "$BODY" "$URL/api/answer")" = 200 ] && ok || ko "the owner answers from the panel"
$A queue --json | python3 -c 'import json,sys; x=[i for i in json.load(sys.stdin)["items"] if i["id"]==sys.argv[1]][0]; assert x["via"]=="panel" and x["verdict"]=="right" and x["how"]=="panel", x' "$pq" && ok || ko "the panel answer is recorded, via panel, prediction right"
bq="$($A ask design "Shadow on cards?" --predict "None" --session s9 | head -1)"
if $A queue --json | python3 -c 'import json,sys; sys.exit(0 if [i for i in json.load(sys.stdin)["items"] if i["id"]==sys.argv[1]][0]["blind"] else 1)' "$bq"; then
  R="$(curl -s -X POST -H "X-Agency-Key: $KEY" -H "Content-Type: application/json" -d "{\"id\":\"$bq\",\"text\":\"None\",\"bulk\":true}" "$URL/api/answer")"; case "$R" in *"asked blind"*) ok ;; *) ko "a blind question is refused in bulk: $R" ;; esac
  bq="$($A ask design "Border on cards?" --predict "None" --session s9 | head -1)"
fi
R="$(curl -s -X POST -H "X-Agency-Key: $KEY" -H "Content-Type: application/json" -d "{\"id\":\"$bq\",\"text\":\"None\",\"bulk\":true}" "$URL/api/answer")"; case "$R" in *recorded*) ok ;; *) ko "a bulk click is recorded: $R" ;; esac
$A queue --json | python3 -c 'import json,sys; x=[i for i in json.load(sys.stdin)["items"] if i["id"]==sys.argv[1]][0]; assert x["how"]=="bulk", x' "$bq" && ok || ko "a bulk click is tagged bulk: it never extends a streak"
rq="$($A ask pricing "A yearly plan with two months free?" --predict "Yes" --session s9 | head -1)"
RB="{\"id\":\"$rq\",\"text\":\"Yes\"}"
RC="{\"id\":\"$rq\",\"text\":\"Yes\",\"confirm\":true}"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d "$RB" "$URL/api/answer")" = 409 ] && ok || ko "a reserved answer needs its own confirmation"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d "$RC" "$URL/api/answer")" = 200 ] && ok || ko "a confirmed reserved answer is recorded"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d '{"on":false}' "$URL/api/switch")" = 200 ] && ok || ko "switch off from the panel"
OUT="$(echo '{"session_id":"s1"}' | $A hook session-start)"
[ -z "$OUT" ] && ok || ko "off from the panel sends nothing"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d '{"on":true}' "$URL/api/switch")" = 200 ] && ok || ko "switch on from the panel"
kill "$PANEL" 2>/dev/null; wait "$PANEL" 2>/dev/null

# Search, switch, doctor.
expect 0 "search" $A search buttons mobile
has "RULES.md" "search finds the rule"
expect 0 "off" $A off
OUT="$(echo '{"session_id":"s1"}' | $A hook session-start)"
[ -z "$OUT" ] && ok || ko "off sends nothing"
expect 0 "on" $A on
expect 0 "doctor" $A doctor

echo "$PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
