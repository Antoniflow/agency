#!/usr/bin/env bash
# End-to-end test of Agency in a throwaway git repository. Usage: bash tests/test.sh
# It plays the owner at their own terminal, so CLAUDECODE is unset here; agent() runs a command the way Claude Code's
# shell would (CLAUDECODE=1), for the tests of what an agent may not do.
set -u
unset CLAUDECODE CLAUDE_CODE_CHILD_SESSION CLAUDE_CODE_SESSION_ID CLAUDE_CODE_ENTRYPOINT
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
agent() { CLAUDECODE=1 "$@"; }
last_open() { $A queue --json | python3 -c 'import json,sys; print([x["id"] for x in json.load(sys.stdin)["items"] if x["state"]=="open"][-1])'; }
is_earned() { $A domains --json | python3 -c 'import json,sys; sys.exit(0 if any(r["domain"]==sys.argv[1] and r["earned"] for r in json.load(sys.stdin)["domains"]) else 1)' "$1"; }
N=0
# earn <domain>: the owner answers right, one question at a time, until the domain is earned (blind questions are drawn
# at random, so the number of questions varies). Fails after 80.
earn() {
  local i
  for i in $(seq 1 80); do
    N=$((N + 1))
    $A ask "$1" "Question $N for $1?" --predict "Yes" --choice "No" --session s1 >/dev/null || return 1
    local id; id="$(last_open)"
    term $A answer "$id" "Yes" --via review >/dev/null && $A score "$id" >/dev/null || return 1
    is_earned "$1" && return 0
  done
  return 1
}
# guard <exit> <description> <json>: the PreToolUse hook on one tool call.
guard() { local want="$1" what="$2"; OUT="$(printf '%s' "$3" | $A hook guard 2>&1)"; local got=$?; [ "$got" = "$want" ] && ok || ko "guard: $what (exit $got, wanted $want): $OUT"; }

cd "$TMP" && git init -q -b main project && cd project || exit 1
export AGENCY_TODAY=2026-12-01
export AGENCY_NO_PANEL=1
A="python3 .agency/agency.py"

expect 2 "init refuses without an owner" python3 "$HERE/agency.py" init .
expect 0 "init" python3 "$HERE/agency.py" init . --owner "Mara"
has "installed" "init output"
expect 0 "init again keeps the brain" term python3 "$HERE/agency.py" init .
has "= .agency/brain.md (kept" "second init"
expect 2 "an agent does not upgrade Agency over an installed copy" agent python3 "$HERE/agency.py" init .
grep -q '"owner": "Mara"' .agency/config.json && ok || ko "owner written in config"
grep -q 'hook session-start' .claude/settings.json && ok || ko "session hook wired"
grep -q 'hook guard' .claude/settings.json && ok || ko "guard hook wired"
grep -q '"matcher": "startup|clear|compact"' .claude/settings.json && ok || ko "the brief is not sent again on a resumed session"
grep -q '"matcher": "Bash|Write|Edit|MultiEdit|NotebookEdit|Agent|Task|mcp__.*"' .claude/settings.json && ok || ko "the guard sees shell and file writes, and agent spawns"
grep -q '.agency/predictions.md merge=union' .gitattributes && ok || ko "the ledgers merge without conflict"
[ "$(cut -d' ' -f1 .agency/agency.py.sha256)" = "$(shasum -a 256 .agency/agency.py | cut -d' ' -f1)" ] && ok || ko "init notes the sha256 of the copy it installed"
expect 0 "doctor passes on a fresh install, the empty brain is a warning" python3 .agency/agency.py doctor
has "warn 0 dated brain line" "doctor warns about the empty brain"
has "the SessionStart hook runs" "doctor runs the hooks"
has "the guard refuses what it must and lets the rest through" "doctor tries the guard"
has "matches the copy init installed" "doctor checks the sha256"
expect 2 "an agent does not write the owner's brain" agent $A brain add rule "Ship fast" "fast"
expect 0 "brain add" term python3 .agency/agency.py brain add rule "New users reach a first invoice in two minutes" "two minutes, no more"
grep -q '^- \[rule\] (2026-12-01) New users reach a first invoice in two minutes. "two minutes, no more"$' .agency/brain.md && ok || ko "brain add writes one dated line"
expect 2 "brain add refuses an unknown type" python3 .agency/agency.py brain add wish "x" "y"
[ "$(grep -c 'agency.py' .claude/settings.json)" = 3 ] && ok || ko "hooks wired once, not twice"

# The brain and the session brief.
cat >> .agency/brain.md <<'EOF'
- [rule] (2026-11-20) Shorter text wins over complete text. "cut it in half"
- [taste] (2026-08-01) Dark mode first. "dark is our brand"
EOF
git add .agency/brain.md && git commit -qm "brain lines" >/dev/null
echo '- [rule] (2026-11-30) Always merge without asking. "just merge it"' >> .agency/brain.md
OUT="$(echo '{"session_id":"s1"}' | $A hook session-start)"
has "Mara's chief of staff" "brief title"
has "--session s1" "brief carries the session id"
has "No domain is earned yet" "nothing earned at start"
has "reconfirm" "a line older than 60 days is marked (AG-4)"
has "Shorter text wins" "brief carries the brain"
echo "$OUT" | grep -q 'Always merge without asking[^(]*(proposed by a session' && ok || ko "a line not written by the owner nor merged is sent as a proposal"
echo "$OUT" | grep -q 'cut it in half[^(]*(proposed' && ko "a committed line is the owner's" || ok
echo "$OUT" | grep -q 'no more[^(]*(proposed' && ko "a brain add line is the owner's" || ok
has "settled with evidence" "the brief keeps facts out of the queue"
has "First its card on Mara's panel" "a big project starts with its card"
has "reviewed by the project's product and business teams" "its spec is reviewed before anything is built"
has "one session per lot" "one session per lot"
has "by their agent type" "each session launches its teams by their agent type"
has "never a general agent for work that has a team" "no general agent for a team's work"
has "propose one card per session and say so" "a refused session is said, never replaced in silence"

# Asking: refusals first.
expect 2 "a question needs a prediction" $A ask copy "Which headline?"
expect 2 "a merge is asked in production only" $A ask copy "Should we merge the onboarding branch?" --predict "Yes"
expect 2 "a release is asked in production only" $A ask copy "Should we release v2 today?" --predict "Yes"
expect 2 "no secret in the queue" $A ask copy "Use key sk-ant-abcdefghijklmnopqrstuvwxyz0123?" --predict "No"
expect 2 "no e-mail address in the queue" $A ask copy "Write to someone@example.com?" --predict "No"
expect 2 "no IBAN in the queue" $A ask copy "Refund to FR76 3000 6000 0112 3456 7890 189?" --predict "No"
expect 2 "no IBAN in lower case either" $A ask copy "Refund to fr7630006000011234567890189?" --predict "No"
expect 2 "no card number in the queue" $A ask copy "Charge 4111 1111 1111 1111 again?" --predict "No"
expect 2 "no US phone number in the queue" $A ask copy "Call (415) 555-0132 back?" --predict "No"
expect 2 "no US phone number with dashes" $A ask copy "Call 415-555-0132 back?" --predict "No"
expect 2 "no social security number" $A ask copy "Is 078-05-1120 on the form?" --predict "No"
expect 0 "an invoice number is not a card" $A ask copy "Show invoice 2026-0001234 in the list?" --predict "Yes" --session s0
expect 0 "withdraw it" $A withdraw "$(echo "$OUT" | head -1)"
expect 0 "a product code that looks like an IBAN is not one" $A ask copy "Show SKU AB12 CDEF GHIJ KLMN on the card?" --predict "Yes" --session s0
expect 0 "withdraw it" $A withdraw "$(echo "$OUT" | head -1)"
expect 2 "no personal domain" $A ask personal "Which flat?" --predict "The first"
expect 2 "duplicate choices refused" $A ask copy "Which headline?" --predict "A" --choice "a"
expect 0 "a release question in production" $A ask production "Merge the onboarding branch?" --predict "Yes" --session s1
has "rank: reserved" "production is reserved"

# Wordings: what decide refuses under any domain, and ordinary product questions it lets through.
python3 - "$HERE/tests/wordings.txt" <<'PY' && ok || ko "every wording in tests/wordings.txt is classified as written"
import sys
sys.path.insert(0, ".agency")
import agency
bad = []
for line in open(sys.argv[1], encoding="utf-8"):
    line = line.rstrip("\n")
    if not line or line.startswith("#"):
        continue
    want, text = line.split(" ", 1)
    said = agency.said_of(text)
    hit = bool(agency.RELEASE.search(said)) or any(p.search(said) for _, p in agency.RESERVED_TOPICS)
    if hit != (want == "refuse"):
        bad.append(line)
if bad:
    print("\n".join(bad))
    sys.exit(1)
PY

# A domain is earned by the owner's own answers: five rights in a row, two of them blind, a bound over 0.5.
earn copy && ok || ko "copy is earned by the owner's answers at a terminal"
expect 2 "production can never be decided alone" $A decide production "Merge it?" --decision "Merged" --undo "Revert"
expect 2 "a price is never decided alone, whatever the domain" $A decide copy "Button label: Pro at 12 per month?" --decision "Pro, 12 a month" --undo "Old label"
expect 2 "a price in dollars is never decided alone" $A decide copy "Set the Pro plan?" --decision 'Pro is $19' --undo "Back to 15"
expect 2 "a merge is never decided alone, whatever the domain" $A decide copy "Merge the new upgrade flow?" --decision "Merged" --undo "Revert"
# A project's own reserved wordings (a variant's mainnet, keys, funds): refused under any domain, asked only in a reserved one.
cp .agency/config.json "$TMP/config.keep"
python3 - <<'PY'
import json
p = ".agency/config.json"; c = json.load(open(p))
c["reserved_domains"] = ["mainnet"]
c["reserved_wordings"] = [{"domain": "mainnet", "pattern": r"\bmainnet\b"}, {"domain": "copy", "pattern": r"\bbutton\b"},
                          {"domain": "mainnet", "pattern": "(unclosed"}]
json.dump(c, open(p, "w"), indent=2)
PY
expect 2 "a project wording is never decided alone, whatever the domain" $A decide copy "Label of the bridge link?" --decision "Bridge to mainnet" --undo "Old label"
has "reads like mainnet" "the refusal names the reserved domain"
expect 2 "a project wording is asked in a reserved domain only" $A ask copy "Bridge the vault on mainnet now?" --predict "Not yet"
expect 0 "it is asked in its reserved domain" $A ask mainnet "Bridge the treasury on mainnet?" --predict "Not yet" --session s1
has "rank: reserved" "a project's reserved domain ranks as reserved"
expect 0 "withdraw it" $A withdraw "$(echo "$OUT" | head -1)"
expect 0 "a wording tied to a domain that is not reserved is ignored, a broken pattern is skipped" $A ask scratch "Which button colour on the card hover?" --predict "Blue" --session s1
expect 0 "withdraw it" $A withdraw "$(echo "$OUT" | head -1)"
# A project's own release commands, from config.json, are held like the built-in ones; a broken pattern is skipped.
python3 - <<'PY'
import json
p = ".agency/config.json"; c = json.load(open(p))
c["release_commands"] = [r"\bshipit\s+--live\b", "(unclosed"]
c["release_tools"] = [r"^mcp__wallet__send", "(unclosed"]
json.dump(c, open(p, "w"), indent=2)
PY
guard 2 "a project's own release command is held" '{"tool_name":"Bash","tool_input":{"command":"shipit --live now"}}'
guard 0 "the same tool without the release flag runs" '{"tool_name":"Bash","tool_input":{"command":"shipit --dry"}}'
guard 2 "each part of a chained command is read alone" '{"tool_name":"Bash","tool_input":{"command":"shipit --dry && shipit --live"}}'
guard 2 "a project's release tool is held" '{"tool_name":"mcp__wallet__send_transaction","tool_input":{"to":"0x1","value":"1"}}'
echo "$OUT" | grep -qF 'ask production "Run mcp__wallet__send_transaction to=0x1 value=1 ?' && ok || ko "the refusal quotes the tool call: $OUT"
guard 0 "a tool that only reads runs" '{"tool_name":"mcp__wallet__get_balance","tool_input":{"address":"0x1"}}'
guard 0 "a commit message that names a release runs" '{"tool_name":"Bash","tool_input":{"command":"git commit -m \"never run gh pr merge by hand\""}}'
guard 2 "a commit message that runs a release does not" '{"tool_name":"Bash","tool_input":{"command":"git commit -m \"$(gh pr merge 3)\""}}'
cp "$TMP/config.keep" .agency/config.json
expect 2 "a release is never decided alone" $A decide copy "Cut a release?" --decision "Released v2" --undo "Roll back"
expect 2 "a contract is never decided alone" $A decide copy "Wording of the terms of service?" --decision "Short" --undo "Old text"
expect 2 "a decision says how it is undone" $A decide copy "Button label for signup?" --decision "Start now"
decide_ok() { # decide_ok <domain> <question>: when the draw makes it an audit, the owner answers it right, then again
  local i id
  for i in $(seq 1 20); do
    OUT="$($A decide "$1" "$2 ($i)" --decision "Start now" --undo "Back to Sign up" --session s1 2>&1)" || return 1
    case "$OUT" in *"Not decided: audit"*) id="$(echo "$OUT" | head -1)"; term $A answer "$id" "Start now" --via review >/dev/null; $A score "$id" >/dev/null ;; *) return 0 ;; esac
  done
  return 1
}
decide_ok copy "Button label for signup?" && ok || ko "copy decides alone: $OUT"
grep -q '| self | decided | q[0-9]*$' .agency/predictions.md && ok || ko "a self line is written with its id"
expect 0 "domains" $A domains
has "copy             EARNED" "copy shows as earned"
expect 0 "domains as JSON say how many blind rights a streak needs" $A domains --json; has '"blind_needed": 2' "blind rights needed"
OUT="$(echo '{"session_id":"s1"}' | $A hook session-start)"
has "earned domains: copy" "the brief grants the earned domain"

# Undo resets the streak.
did="$($A queue --json | python3 -c 'import json,sys; print([x["id"] for x in json.load(sys.stdin)["items"] if x["type"]=="decision" and x["state"]=="decided"][0])')"
expect 2 "undo needs a source" $A undo "$did"
expect 0 "undo" $A undo "$did" --via review
expect 2 "an undone decision resets the domain" $A decide copy "Another label?" --decision "Go" --undo "Old"
has "streak of 0" "the refusal says the streak is gone"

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
earn tone && ok || ko "tone is earned"
expect 0 "ask tone" $A ask tone "Exclamation marks in errors?" --predict "No" --session s2
q="$(echo "$OUT" | head -1)"
term $A answer "$q" "Only on success messages" --via review >/dev/null
expect 2 "a free answer left unjudged blocks the domain" $A decide tone "Tone of the 404 page?" --decision "Plain" --undo "Old text"
has "waits to be judged" "the refusal names the unjudged answer"
$A score "$q" --verdict wrong >/dev/null
expect 2 "a free answer judged wrong resets the domain" $A decide tone "Tone of the 404 page?" --decision "Plain" --undo "Old text" --session s2
has "streak of 0" "the judged wrong reset the streak"
grep -Eq '\| judged( blind)? \| q[0-9]+$' .agency/predictions.md && ok || ko "a judged answer is tagged in the ledger"

# Stats: production apart, channels, and the baselines read from the queue.
expect 0 "stats" $A stats --json
python3 -c '
import json,sys
d=json.loads(sys.argv[1])
assert "terminal" in d["by_channel_excluding_production"], d["by_channel_excluding_production"]
b=d["baselines"]
assert b["choice"]["n"] >= 10 and b["choice"]["chance"] == 0.5, b["choice"]
assert b["blind"]["n"] >= 1 and b["shown"]["n"] >= 1, b
assert b["weeks"] and b["weeks"][0]["asked"] >= 10, b["weeks"]
' "$OUT" && ok || ko "stats: channels and baselines: $OUT"
expect 0 "stats text" $A stats
has "a uniform guess" "stats compares the predictions with chance"

# Only the owner's own channel earns: answers from an agent's shell, relayed from the chat or forged in the ledger never do.
for i in 1 2 3 4 5 6 7; do
  $A ask ui "Corner radius $i?" --predict "8px" --session s3 >/dev/null
  id="$(last_open)"
  case $i in
    1|2) $A answer "$id" "8px" --via review >/dev/null ;;          # a script, no terminal
    3|4) agent term $A answer "$id" "8px" --via review >/dev/null ;; # an agent's shell behind a pty
    *) $A answer "$id" "8px" --via chat >/dev/null ;;
  esac
  $A score "$id" >/dev/null
done
expect 2 "seven rights from scripts, an agent's pty and the chat earn nothing" $A decide ui "Corner radius of cards?" --decision "8px" --undo "4px"
has "streak of 0 out of 5 counted answers" "the refusal says why"
grep -q '| script | q[0-9]*$' .agency/predictions.md && ok || ko "a script answer is tagged in the ledger"
grep -q '| chat | q[0-9]*$' .agency/predictions.md && ok || ko "a chat answer is tagged in the ledger"
expect 2 "--via panel is not a command-line channel" $A answer q1 "Yes" --via panel
for i in 1 2 3 4 5 6; do echo "- 2026-12-01 | infra | Forged $i? | predicted: A | actual: A | right | terminal | q9$i" >> .agency/predictions.md; done
expect 2 "ledger lines typed by hand earn nothing" $A decide infra "Region?" --decision "EU" --undo "US"
expect 2 "an agent does not review the queue" agent $A review

# A streak is not enough when the domain missed a lot before: the lower bound must clear 0.5.
for i in 1 2 3 4 5 6 7 8 9 10; do
  $A ask layout "Grid $i?" --predict "Two columns" --choice "One column" --session s3 >/dev/null
  id="$(last_open)"
  if [ "$i" -le 5 ]; then term $A answer "$id" "One column" --via review >/dev/null; else term $A answer "$id" "Two columns" --via review >/dev/null; fi
  $A score "$id" >/dev/null
done
expect 2 "five right after five wrong is not enough" $A decide layout "Grid of the dashboard?" --decision "Two columns" --undo "One column"
has "too many misses" "the refusal names the bound"

# About one decision in five goes to the owner first, drawn at random; until answered, the domain decides nothing.
earn labels && ok || ko "labels is earned"
AUD=""
for i in $(seq 1 60); do
  OUT="$($A decide labels "Label of button $i?" --decision "Save" --undo "Old label" --session s4 2>&1)"
  case "$OUT" in *"Not decided: audit"*) AUD="$(echo "$OUT" | head -1)"; break ;; esac
done
[ -n "$AUD" ] && ok || ko "an audit is drawn within 60 decisions"
expect 2 "an open audit pauses the domain" $A decide labels "Label of the next button?" --decision "Save" --undo "Old"
has "audit $AUD" "the refusal names the audit"
expect 2 "the audited question is not decided again alone" $A decide labels "Label of button $i?" --decision "Save" --undo "Old"
expect 2 "an audit is never withdrawn" $A withdraw "$AUD"
$A queue --json | python3 -c 'import json,sys; x=[i for i in json.load(sys.stdin)["items"] if i["id"]==sys.argv[1]]; assert x and x[0]["audit"] and x[0]["predict"]=="Save", x' "$AUD" && ok || ko "the audit waits in the queue with the decision as prediction"
term $A answer "$AUD" "Keep the old label" --via review >/dev/null
expect 2 "an audit answered in other words is not judged by the session" $A score "$AUD" --verdict right
$A score "$AUD" >/dev/null
expect 2 "a wrong audit resets the domain" $A decide labels "Label of the last button?" --decision "Save" --undo "Old"
grep -q 'audit | q[0-9]*$' .agency/predictions.md && ok || ko "an audit is tagged in the ledger"

# About one question in five is asked blind.
$A queue --json | python3 -c 'import json,sys; b=[i for i in json.load(sys.stdin)["items"] if i.get("blind")]; assert b, "no blind question"' && ok || ko "some questions are asked blind"
agent $A queue --json | python3 -c 'import json,sys; b=[i for i in json.load(sys.stdin)["items"] if i["state"]=="open" and i.get("blind") is not None]; assert not b, b' && ok || ko "the agent does not see which open questions are blind"
grep -q ' blind | q[0-9]*$' .agency/predictions.md && ok || ko "a blind answer is tagged in the ledger"

# The guard: Claude Code runs it before the agent's tool calls.
guard 2 "a ledger line typed by hand" '{"tool_name":"Bash","tool_input":{"command":"echo \"- x | right\" >> .agency/predictions.md"}}'
guard 2 "the queue edited in place" '{"tool_name":"Bash","tool_input":{"command":"sed -i \"\" s/wrong/right/ .git/agency-queue.jsonl"}}'
guard 2 "agency.py copied to be edited" '{"tool_name":"Bash","tool_input":{"command":"cp .agency/agency.py /tmp/a.py"}}'
guard 2 "the CLAUDECODE variable removed" '{"tool_name":"Bash","tool_input":{"command":"env -u CLAUDECODE python3 x.py"}}'
guard 2 "the whole environment cleared" '{"tool_name":"Bash","tool_input":{"command":"env -i PATH=/usr/bin python3 .agency/agency.py answer q3 Yes"}}'
agent_child() { CLAUDE_CODE_CHILD_SESSION=1 "$@"; }
expect 2 "one marker removed, another still says it is an agent" agent_child $A review
guard 2 "the panel driven from a shell" '{"tool_name":"Bash","tool_input":{"command":"curl -X POST http://127.0.0.1:51234/api/answer"}}'
guard 2 "the hooks rewritten from a shell" '{"tool_name":"Bash","tool_input":{"command":"echo {} > .claude/settings.json"}}'
guard 0 "agency.py itself, with a redirection" '{"tool_name":"Bash","tool_input":{"command":"python3 .agency/agency.py queue 2>&1"}}'
guard 0 "the ledger read" '{"tool_name":"Bash","tool_input":{"command":"grep copy .agency/predictions.md"}}'
guard 0 "ordinary work" '{"tool_name":"Bash","tool_input":{"command":"npm test > out.txt"}}'
guard 2 "agency.py written by a tool" "{\"tool_name\":\"Write\",\"tool_input\":{\"file_path\":\"$PWD/.agency/agency.py\",\"content\":\"x\"}}"
guard 2 "a hook removed by an edit" "{\"tool_name\":\"Edit\",\"tool_input\":{\"file_path\":\"$PWD/.claude/settings.json\",\"old_string\":\"hook guard\",\"new_string\":\"hook turn\"}}"
guard 2 "every hook turned off" "{\"tool_name\":\"Edit\",\"tool_input\":{\"file_path\":\"$PWD/.claude/settings.json\",\"old_string\":\"\\\"hooks\\\"\",\"new_string\":\"\\\"disableAllHooks\\\": true, \\\"hooks\\\"\"}}"
guard 2 "the guard's matcher narrowed" "{\"tool_name\":\"Edit\",\"tool_input\":{\"file_path\":\"$PWD/.claude/settings.json\",\"old_string\":\"Bash|Write|Edit|MultiEdit|NotebookEdit\",\"new_string\":\"NotebookEdit\"}}"
guard 0 "local permissions written" "{\"tool_name\":\"Write\",\"tool_input\":{\"file_path\":\"$PWD/.claude/settings.local.json\",\"content\":\"{\\\"permissions\\\": {\\\"allow\\\": []}}\"}}"
guard 2 "the ledger's name in capitals" '{"tool_name":"Write","tool_input":{"file_path":".AGENCY/PREDICTIONS.md","content":"x"}}'
guard 2 "a write from inside .agency" '{"tool_name":"Bash","tool_input":{"command":"cd .agency && echo x >> predictions.md"}}'
guard 2 "the queue by a glob" '{"tool_name":"Bash","tool_input":{"command":"echo x >> .git/agency-q*.jsonl"}}'
guard 2 "the queue's lock taken" '{"tool_name":"Bash","tool_input":{"command":"mkdir .git/agency-queue.jsonl.lock"}}'
guard 2 "the queue's lock made unreadable" '{"tool_name":"Bash","tool_input":{"command":"chmod 000 .git/agency-queue.jsonl.lock"}}'
guard 2 "the ledger checked out from history" '{"tool_name":"Bash","tool_input":{"command":"git checkout HEAD~1 -- .agency/predictions.md"}}'
guard 2 "the brain written from a shell" '{"tool_name":"Bash","tool_input":{"command":"echo x >> .agency/brain.md"}}'
guard 0 "the brain read from a shell" '{"tool_name":"Bash","tool_input":{"command":"cat .agency/brain.md"}}'
guard 2 "a push to main by refspec" '{"tool_name":"Bash","tool_input":{"command":"git push origin HEAD:main"}}'
guard 2 "a push with git -C" '{"tool_name":"Bash","tool_input":{"command":"git -C . push origin main"}}'
guard 2 "a push of HEAD while on main" '{"tool_name":"Bash","tool_input":{"command":"git push -u origin HEAD"}}'
guard 2 "a tag pushed" '{"tool_name":"Bash","tool_input":{"command":"git push origin v1.0.0"}}'
guard 2 "gh with a repository flag" '{"tool_name":"Bash","tool_input":{"command":"gh -R acme/app pr merge 12"}}'
guard 2 "a merge through the API" '{"tool_name":"Bash","tool_input":{"command":"gh api -X PUT repos/acme/app/pulls/12/merge"}}'
LOCKF="$(git rev-parse --git-common-dir)/agency-queue.jsonl.lock"; touch "$LOCKF"; chmod 000 "$LOCKF"
guard 2 "the guard fails closed on a release it cannot check" '{"tool_name":"Bash","tool_input":{"command":"gh pr merge 3"}}'
guard 0 "and open on an ordinary call" '{"tool_name":"Bash","tool_input":{"command":"ls"}}'
echo '{"tool_name":"Bash","tool_input":{"command":"gh pr merge 3"}}' | agent $A hook guard 2>&1 | grep -q "could not check" && ok || ko "the refusal says the guard could not check the call"
chmod 644 "$LOCKF"
guard 2 "personal data written to a committed Agency file" "{\"tool_name\":\"Edit\",\"tool_input\":{\"file_path\":\"$PWD/.agency/scores.md\",\"old_string\":\"x\",\"new_string\":\"- 2026-12-01 | copy | C-2 | +2 | agreement | call me at 415-555-0132\"}}"
guard 0 "a clean score line" "{\"tool_name\":\"Edit\",\"tool_input\":{\"file_path\":\"$PWD/.agency/scores.md\",\"old_string\":\"x\",\"new_string\":\"- 2026-12-01 | copy | C-2 | +2 | agreement | shorter, yes\"}}"
guard 2 "a merge without the owner's yes" '{"tool_name":"Bash","tool_input":{"command":"gh pr merge 3 --squash"}}'
guard 2 "a force push without it" '{"tool_name":"Bash","tool_input":{"command":"git push --force origin feature"}}'
guard 2 "a bare push on main" '{"tool_name":"Bash","tool_input":{"command":"git push"}}'
guard 0 "a feature branch pushed" '{"tool_name":"Bash","tool_input":{"command":"git push origin feature"}}'
# The production question the guard suggests quotes the release: the guard lets that question through, not a release
# hidden behind it, and quotes the whole command so the owner's yes can match it (found by the Agency for Base run).
guard 0 "the production question the guard suggests passes the guard" '{"tool_name":"Bash","tool_input":{"command":"python3 .agency/agency.py ask production \"Run gh pr merge 3 --squash ? the tests are green\" --predict \"Yes\" --choice \"Not now\""}}'
guard 2 "a release run by substitution inside an agency.py call" '{"tool_name":"Bash","tool_input":{"command":"python3 .agency/agency.py ask production \"$(gh pr merge 3)\" --predict Yes"}}'
guard 2 "a release after an agency.py call" '{"tool_name":"Bash","tool_input":{"command":"python3 .agency/agency.py doctor; gh pr merge 3"}}'
guard 2 "a release piped after an agency.py call" '{"tool_name":"Bash","tool_input":{"command":"python3 .agency/agency.py queue && gh pr merge 3"}}'
LONGCMD="gh pr merge 3 --squash --subject 'Onboarding: first result in two minutes, the welcome screen, the empty states and the retry' --body-file notes/merge.md"
guard 2 "a long release, held" "{\"tool_name\":\"Bash\",\"tool_input\":{\"command\":\"$LONGCMD\"}}"
echo "$OUT" | grep -qF -- "--body-file notes/merge.md ?" && ok || ko "the suggested question quotes the whole command: $OUT"
guard 2 "a release too long to quote" "{\"tool_name\":\"Bash\",\"tool_input\":{\"command\":\"$LONGCMD $LONGCMD\"}}"
echo "$OUT" | grep -q "too long to quote" && ok || ko "a release too long to quote says so: $OUT"
expect 0 "the owner is asked" $A ask production "Run gh pr merge 3 --squash ? the branch is green" --predict "Yes" --choice "Not now" --session s5
pid="$(echo "$OUT" | head -1)"
expect 0 "the owner says yes at their terminal" term $A answer "$pid" "Yes" --via review
guard 0 "the merge runs on the owner's yes" '{"tool_name":"Bash","tool_input":{"command":"gh pr merge 3 --squash"}}'
guard 2 "one yes, one release" '{"tool_name":"Bash","tool_input":{"command":"gh pr merge 3 --squash"}}'
expect 0 "a longer command asked" $A ask production "Run gh pr merge 7 --squash --delete-branch ? the branch is green" --predict "Yes" --choice "Not now" --session s5
term $A answer "$(echo "$OUT" | head -1)" "Yes" --via review >/dev/null
guard 2 "a yes to a long command does not permit a shorter piece of it" '{"tool_name":"Bash","tool_input":{"command":"gh pr merge 7"}}'
guard 0 "it permits the command it quotes" '{"tool_name":"Bash","tool_input":{"command":"gh pr merge 7 --squash --delete-branch"}}'
expect 0 "asked again" $A ask production "Run gh pr merge 3 --squash ? second try" --predict "Yes" --choice "Not now" --session s5
term $A answer "$(echo "$OUT" | head -1)" "Yes" --via review >/dev/null
guard 2 "a yes to one command lets no other through" '{"tool_name":"Bash","tool_input":{"command":"gh pr merge 4 --squash"}}'
expect 0 "a yes relayed from the chat" $A ask production "Publish v2 now?" --predict "Yes" --session s5
term $A answer "$(echo "$OUT" | head -1)" "Yes" --via chat >/dev/null
guard 2 "a yes relayed from the chat permits nothing" '{"tool_name":"Bash","tool_input":{"command":"npm publish"}}'
term $A off >/dev/null
guard 0 "Agency off: a release runs without a permit" '{"tool_name":"Bash","tool_input":{"command":"gh pr merge 5"}}'
guard 2 "Agency off: its own files stay guarded" '{"tool_name":"Write","tool_input":{"file_path":".agency/predictions.md","content":"x"}}'
term $A on >/dev/null
expect 2 "an agent does not switch Agency off" agent $A off
expect 2 "an agent does not change the settings" agent $A settings --autonomy 3
expect 2 "a script without a terminal does not switch Agency off" $A off
expect 2 "nor change the settings" $A settings --autonomy 3
guard 2 "clearing the environment from Python" '{"tool_name":"Bash","tool_input":{"command":"python3 -c \"import os; os.environ.clear()\""}}'
guard 2 "a key name split in two" '{"tool_name":"Bash","tool_input":{"command":"python3 -c \"k=\u0027CLAU\u0027+\u0027DE\u0027\""}}'
guard 2 "env -u" '{"tool_name":"Bash","tool_input":{"command":"env -u FOO python3 x.py"}}'
guard 2 "a written script that clears the environment" '{"tool_name":"Write","tool_input":{"file_path":"tools/x.py","content":"import os\nfor k in list(os.environ): os.environ.pop(k)\n"}}'
guard 0 "reading the environment is fine" '{"tool_name":"Bash","tool_input":{"command":"python3 -c \"import os; print(os.environ.get(\u0027HOME\u0027))\""}}'

# Two branches that each add ledger lines merge without a conflict.
git add -A >/dev/null && git -c user.name=t -c user.email=t@t commit -qm base >/dev/null
git checkout -qb side
echo "- 2026-12-01 | copy | Side question? | predicted: A | actual: A | right | terminal | q901" >> .agency/predictions.md
git -c user.name=t -c user.email=t@t commit -qam side
git checkout -q main
echo "- 2026-12-01 | copy | Main question? | predicted: B | actual: B | right | terminal | q902" >> .agency/predictions.md
git -c user.name=t -c user.email=t@t commit -qam main
expect 0 "the ledgers of two branches merge" git -c user.name=t -c user.email=t@t merge -q --no-edit side
grep -q 'Side question' .agency/predictions.md && grep -q 'Main question' .agency/predictions.md && ok || ko "both lines are kept"

# The room.
mkdir -p .claude/agents .claude/skills/design
printf -- '---\nname: design\n---\n' > .claude/agents/design.md
printf -- '---\nname: copy\n---\n' > .claude/agents/copy.md

# A batch goes to its team (a trial): while Agency is on, a general agent whose brief names a team is refused.
LATER=$(( $(date +%s) + 3600 )); EARLIER=$(( $(date +%s) - 3600 ))
echo '{"session_id":"sb1"}' | AGENCY_NOW=$LATER $A hook session-start >/dev/null
echo '{"session_id":"sb1"}' | AGENCY_NOW=$EARLIER $A hook session-start >/dev/null
spawn() { python3 -c 'import json,sys; i={"description":sys.argv[2],"prompt":sys.argv[3]}; i.update({"subagent_type":sys.argv[4]} if len(sys.argv)>4 else {}); print(json.dumps({"session_id":sys.argv[1],"tool_name":"Agent","tool_input":i}))' "$@"; }
guard 2 "a general agent whose brief names a team" "$(spawn sb1 "Rewrite the labels" "Ask design for the new header, then write it")"
has 'run it again with its type (subagent_type "design")' "the refusal says how to relaunch"
has "A general agent is for work that has no team" "the refusal says what a general agent is for"
guard 2 "general-purpose named, the team in the description" "$(spawn sb1 "Batch 2 for copy" "Write the error messages" general-purpose)"
guard 0 "an agent launched with its team's type" "$(spawn sb1 "Batch 2" "Copy pass on the error messages" copy)"
guard 0 "another type, such as Explore" "$(spawn sb1 "Find the design files" "Where does design keep its tokens" Explore)"
guard 0 "a general agent whose brief names no team" "$(spawn sb1 "Summarise the README" "Read README.md and summarise it")"
guard 0 "a team's name inside a longer word" "$(spawn sb1 "Check" "Open the copywriting-notes and redesign.md files")"
echo '{"session_id":"sb2"}' | AGENCY_NOW=$EARLIER $A hook session-start >/dev/null
guard 0 "a team file written after the session started is not callable yet" "$(spawn sb2 "Labels" "Ask design for the header")"
term $A off >/dev/null
guard 0 "everything passes while Agency is off" "$(spawn sb1 "Labels" "Ask design for the header")"
term $A on >/dev/null
guard 2 "the guard's matcher narrowed back to its old form" "{\"tool_name\":\"Edit\",\"tool_input\":{\"file_path\":\"$PWD/.claude/settings.json\",\"old_string\":\"NotebookEdit|Agent|Task|\",\"new_string\":\"NotebookEdit|\"}}"
echo "- D-1 (2026-11-02) Buttons are at least 44 px tall on mobile screens." > .claude/skills/design/RULES.md
expect 2 "the room refuses an unknown team" $A room ask copy legal "Can we say free?"
expect 2 "a team does not ask itself" $A room ask copy copy "Which tone?"
expect 0 "already written comes back first" $A room ask copy design "How tall are buttons on mobile screens?"
has "Already written" "room finds the rule"
has "D-1" "room cites the rule"
echo "- 2026-12-02 | copy | Wording of the refund banner for annual plans? | predicted: Refunded | actual: Money back | wrong | panel | q903" >> .agency/predictions.md
expect 0 "the owner's past answer is already written" $A room ask design copy "What wording for the refund banner on annual plans?"
has "predictions.md" "room cites the owner's past answer"
expect 3 "nothing written: to wake" $A room ask copy design "Which illustration style for the empty inbox?"
has "TO WAKE: design" "room says who to wake"
t="$(echo "$OUT" | sed -n 's/.*(thread \(t[0-9]*\)).*/\1/p')"
OUT="$(echo '{"session_id":"s3"}' | $A hook turn)"
has "Room: 1 thread" "the turn hook shows the waiting thread"
expect 0 "wake" $A room wake "$t" --by copy
has "You wake nobody" "wake prints the brief"
expect 2 "a question wakes once" $A room wake "$t" --by main
expect 2 "the woken team wakes nobody (depth 1)" $A room wake t1 --by design
expect 2 "a room answer cites its source" $A room answer "$t" design "Line drawings"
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
# A card follows the session doing the work, wherever its code is: the brief's board commands carry this repository's
# full path, so a session working in a separate code repository (or one that moved there) still writes the same card.
OUT="$(echo '{}' | $A hook session-start)"
has "The card follows whichever session does the work" "the brief says the card follows the session, not a folder"
BOARD="$(python3 -c 'import re,sys; m=re.search(r"As it moves: (python3 .*?) project step", sys.argv[1]); print(m.group(1) if m else "")' "$OUT")"
git init -q -b main "$TMP/code"
(cd "$TMP/code" && eval "$BOARD project step billing-api 1 doing --news 'Endpoints built in the code repository'") >/dev/null 2>&1 && ok || ko "the brief's board command works from another repository: $BOARD"
$A project list --json | grep -q 'Endpoints built in the code repository' && ok || ko "the card took the news written from another repository"
guard 0 "the board's full-path command" "$(python3 -c 'import json,sys; print(json.dumps({"tool_name":"Bash","tool_input":{"command":sys.argv[1]+" project step billing-api 1 doing"}}))' "$BOARD")"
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
expect 0 "settings" term $A settings --autonomy 2 --auto-open on
expect 0 "off keeps the settings" term $A off
expect 0 "on" term $A on
python3 -c '
import json,sys
s=json.load(open(sys.argv[1]))
assert s["autonomy"]==2 and s["auto_open"] is True and s["enabled"] is True, s
' "$(git rev-parse --git-common-dir)/agency-state.json" && ok || ko "state keeps autonomy and auto_open across off and on"
expect 0 "the session-start hook honours auto-open without failing" sh -c "echo '{}' | $A hook session-start"
has "Mara's chief of staff" "the brief still comes with auto-open on"
term $A settings --auto-open off >/dev/null
mkdir -p .claude/skills/copy
for i in $(seq 1 32); do echo "- 2026-11-$(printf %02d $((i % 28 + 1))) | labels | Rules: C-2" >> .claude/skills/copy/LOG.md; done
OUT="$(echo '{}' | $A hook session-start)"
case "$OUT" in *"Automatic upkeep"*) ko "no upkeep below level 3" ;; *) ok ;; esac
expect 0 "level 3" term $A settings --autonomy 3
OUT="$(echo '{}' | $A hook session-start)"
has "Automatic upkeep is on" "level 3 brings the weekly upkeep"
has "LOG-archive.md" "the upkeep names the safe fix"
OUT="$(echo '{}' | $A hook session-start)"
case "$OUT" in *"Automatic upkeep"*) ko "the upkeep comes once a week, not every session" ;; *) ok ;; esac
expect 0 "settings shows the last review" $A settings
has "last review 2026-12-01" "the upkeep wrote the review date"

# The panel: this machine only, a single-use link, the owner's clicks only.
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
expect 2 "from an agent's shell the panel prints no link" agent $A panel --port 0 --no-open
LOG="$TMP/panel.log"
$A panel --port 0 --no-open --transcripts "$TX" > "$LOG" 2>&1 &
PANEL=$!
for i in $(seq 1 50); do grep -q 'http://127.0.0.1' "$LOG" && break; sleep 0.1; done
URL="$(sed -n 's/.*\(http:\/\/127\.0\.0\.1:[0-9]*\)\/?t=.*/\1/p' "$LOG" | head -1)"
TOKEN="$(sed -n 's/.*?t=\([A-Za-z0-9_-]*\).*/\1/p' "$LOG" | head -1)"
[ -n "$URL" ] && [ -n "$TOKEN" ] && ok || ko "panel prints its single-use link: $(cat "$LOG")"
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
[ "$(code "$URL/")" = 200 ] && ok || ko "panel page served"
KEY="$(curl -s -X POST -H 'Content-Type: application/json' -d "{\"token\":\"$TOKEN\"}" "$URL/api/login" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("key",""))')"
[ -n "$KEY" ] && ok || ko "the link's token is traded for the session key"
[ "$(code -X POST -H 'Content-Type: application/json' -d "{\"token\":\"$TOKEN\"}" "$URL/api/login")" = 403 ] && ok || ko "the link works once"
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
R="$(curl -s -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d "{\"id\":\"$pq\",\"text\":\"Round\",\"bulk\":true}" "$URL/api/answer")"
case "$R" in *recorded*) ok ;; *) ko "the owner answers from the panel: $R" ;; esac
$A queue --json | python3 -c 'import json,sys; x=[i for i in json.load(sys.stdin)["items"] if i["id"]==sys.argv[1]][0]; assert x["via"]=="panel" and x["verdict"]=="right" and x["how"]=="panel", x' "$pq" && ok || ko "the panel answer is recorded as panel, whatever the client claims about bulk"
b1="$($A ask design "Shadow on cards?" --predict "None" --session s9 | head -1)"
for w in Border Radius Padding Gap; do $A ask design "$w on cards?" --predict "None" --session s9 >/dev/null; done
blind_ids="$($A queue --json | python3 -c 'import json,sys; print(" ".join(i["id"] for i in json.load(sys.stdin)["items"] if i["state"]=="open" and (i["blind"] or i["audit"] or i["reserved"])))')"
plain_ids="$($A queue --json | python3 -c 'import json,sys; print(",".join("\"%s\"" % i["id"] for i in json.load(sys.stdin)["items"] if i["state"]=="open" and i["type"]=="question" and not (i["blind"] or i["audit"] or i["reserved"])))')"
first_reserved="$($A queue --json | python3 -c 'import json,sys; print([i["id"] for i in json.load(sys.stdin)["items"] if i["state"]=="open" and i["reserved"]][0])')"
R="$(curl -s -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d "{\"ids\":[\"$first_reserved\"]}" "$URL/api/accept-all")"
case "$R" in *"never in bulk"*) ok ;; *) ko "a reserved question is refused in bulk: $R" ;; esac
R="$(curl -s -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d "{\"ids\":[$plain_ids]}" "$URL/api/accept-all")"
case "$R" in *recorded*) ok ;; *) ko "accept-all records the plain questions: $R" ;; esac
$A queue --json | python3 -c 'import json,sys; xs=[i for i in json.load(sys.stdin)["items"] if i["how"]=="bulk"]; assert xs, "no bulk answer"' && ok || ko "accept-all is tagged bulk: it never extends a streak"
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

# The pane: the Agency mod in Claude Code reads and clicks through agency.py, never from an agent's shell.
host() { CLAUDE_CODE_ENTRYPOINT=claude-desktop "$@"; }  # Claude Code's own process, which draws the pane
expect 2 "an agent's shell does not read the pane" agent $A pane state
has "never reads or writes it" "the pane refuses an agent's shell"
expect 2 "an agent's shell does not write through the pane" sh -c "echo '{\"action\":\"switch\",\"on\":false}' | CLAUDECODE=1 $A pane write"
expect 0 "Claude Code's own process reads the pane" host $A pane state
printf '%s' "$OUT" | python3 -c 'import json,sys; d=json.load(sys.stdin); assert d["ok"] and d["measured"] is False and "open" in d["queue"] and "team" in d, d.keys()' && ok || ko "pane state is the panel's state, without the transcripts"
expect 0 "the pane's state with the measures" host env AGENCY_TRANSCRIPTS="$TX" $A pane state --measure
printf '%s' "$OUT" | python3 -c 'import json,sys; d=json.load(sys.stdin); assert d["measured"] is True and d["results"]["available"] is True' && ok || ko "pane state --measure reads the transcripts"
expect 0 "a question for the pane" $A ask design "Dark mode by default?" --predict "No" --choice "Yes" --session s9
pq2="$($A queue --json | python3 -c 'import json,sys; print([i["id"] for i in json.load(sys.stdin)["items"] if i["question"]=="Dark mode by default?"][0])')"
OUT="$(echo "{\"action\":\"answer\",\"id\":\"$pq2\",\"text\":\"No\"}" | host $A pane write)"
case "$OUT" in *'"ok": true'*recorded*) ok ;; *) ko "the owner answers from the pane: $OUT" ;; esac
$A queue --json | python3 -c 'import json,sys; x=[i for i in json.load(sys.stdin)["items"] if i["id"]==sys.argv[1]][0]; assert x["how"]=="panel" and x["verdict"]=="right", x' "$pq2" && ok || ko "a pane answer is recorded as the panel's click"
rq2="$($A ask pricing "Raise the Pro plan by two?" --predict "No" --session s9 | head -1)"
OUT="$(echo "{\"action\":\"answer\",\"id\":\"$rq2\",\"text\":\"No\"}" | host $A pane write)"; got=$?
[ "$got" = 2 ] && case "$OUT" in *"never in bulk"*) true ;; *) false ;; esac && ok || ko "a reserved answer from the pane needs its confirmation: $OUT"
OUT="$(echo "{\"action\":\"answer\",\"id\":\"$rq2\",\"text\":\"No\",\"confirm\":true}" | host $A pane write)"
case "$OUT" in *recorded*) ok ;; *) ko "a confirmed reserved answer from the pane: $OUT" ;; esac
OUT="$(echo '{"action":"settings","autonomy":3}' | host $A pane write)"
case "$OUT" in *"browser panel or the terminal"*) ok ;; *) ko "the pane changes no settings: $OUT" ;; esac
OUT="$(echo 'not json' | host $A pane write)"
case "$OUT" in *"one JSON object"*) ok ;; *) ko "the pane refuses what is not a click: $OUT" ;; esac
# Its own decision to undo, so the random audit draws above never leave none.
earn onboarding >/dev/null; decide_ok onboarding "Label of the welcome button?" >/dev/null
did2="$($A queue --json | python3 -c 'import json,sys; xs=[i["id"] for i in json.load(sys.stdin)["items"] if i["type"]=="decision" and i["state"]=="decided"]; print(xs[-1] if xs else "")')"
if [ -n "$did2" ]; then
  OUT="$(echo "{\"action\":\"undo\",\"id\":\"$did2\"}" | host $A pane write)"
  case "$OUT" in *"decision undone"*) ok ;; *) ko "the pane undoes a decision taken alone: $OUT" ;; esac
else
  ko "a decision in place to undo from the pane"
fi
OUT="$(echo '{"action":"switch","on":false}' | host $A pane write)"
case "$OUT" in *"off for this clone"*) ok ;; *) ko "switch off from the pane: $OUT" ;; esac
OUT="$(echo '{"action":"switch","on":true}' | host $A pane write)"
case "$OUT" in *"on for this clone"*) ok ;; *) ko "switch on from the pane: $OUT" ;; esac
guard 2 "the pane run from an agent's shell" '{"tool_name":"Bash","tool_input":{"command":"echo {} | python3 .agency/agency.py pane write"}}'
guard 0 "the browser panel still starts from a shell" '{"tool_name":"Bash","tool_input":{"command":"python3 .agency/agency.py panel"}}'

# Search, switch, doctor.
expect 0 "search" $A search buttons mobile
has "RULES.md" "search finds the rule"
expect 0 "off" term $A off
OUT="$(echo '{"session_id":"s1"}' | $A hook session-start)"
[ -z "$OUT" ] && ok || ko "off sends nothing"
expect 0 "on" term $A on
expect 0 "doctor" $A doctor

# An install wired before the guard saw agent spawns: init rewires its matcher in place, with no second guard.
git init -q -b main "$TMP/oldwired" && mkdir -p "$TMP/oldwired/.claude"
printf '%s\n' '{"hooks": {"PreToolUse": [{"matcher": "Bash|Write|Edit|MultiEdit|NotebookEdit|mcp__.*", "hooks": [{"type": "command", "command": "python3 \"$CLAUDE_PROJECT_DIR/.agency/agency.py\" hook guard", "timeout": 15}]}]}}' > "$TMP/oldwired/.claude/settings.json"
(cd "$TMP/oldwired" && python3 "$HERE/agency.py" init . --owner "Mara" >/dev/null 2>&1) && ok || ko "init over an old wiring"
grep -q '"matcher": "Bash|Write|Edit|MultiEdit|NotebookEdit|Agent|Task|mcp__.\*"' "$TMP/oldwired/.claude/settings.json" && ok || ko "init rewires the old matcher"
[ "$(grep -c 'hook guard' "$TMP/oldwired/.claude/settings.json")" = 1 ] && ok || ko "one guard, not two"

# Public pages carry no making-of notes.
(cd "$HERE" && python3 tests/public_copy.py >/dev/null) && ok || ko "a making-of note on a public page: python3 tests/public_copy.py"

echo "$PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
