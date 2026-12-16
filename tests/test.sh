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

cd "$TMP" && git init -q -b main project && cd project || exit 1
export AGENCY_TODAY=2026-12-01
A="python3 .agency/agency.py"

expect 2 "init refuses without an owner" python3 "$HERE/agency.py" init .
expect 0 "init" python3 "$HERE/agency.py" init . --owner "Mara"
has "installed" "init output"
expect 0 "init again keeps the brain" python3 "$HERE/agency.py" init .
has "= .agency/brain.md (kept" "second init"
grep -q '"owner": "Mara"' .agency/config.json && ok || ko "owner written in config"
grep -q 'hook session-start' .claude/settings.json && ok || ko "session hook wired"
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
expect 2 "no personal domain" $A ask personal "Which flat?" --predict "The first"
expect 2 "duplicate choices refused" $A ask copy "Which headline?" --predict "A" --choice "a"
expect 0 "a release question in production" $A ask production "Merge the onboarding branch?" --predict "Yes" --session s1
has "rank: reserved" "production is reserved"

# Five right answers in a row earn a domain.
for i in 1 2 3 4 5; do
  expect 0 "ask $i" $A ask copy "Headline variant $i?" --predict "Short one" --choice "Long one" --session s1
  id="$(echo "$OUT" | head -1)"
  expect 0 "answer $i" $A answer "$id" "Short one" --via review
  has "prediction right" "accepting the prediction is right"
  expect 0 "score $i" $A score "$id"
done
expect 2 "production can never be decided alone" $A decide production "Merge it?" --decision "Merged"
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
' "$OUT" && ok || ko "stats totals: $OUT"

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

# The panel: this machine only, the key on every call, the owner's clicks only.
LOG="$TMP/panel.log"
$A panel --port 0 --no-open > "$LOG" 2>&1 &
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
expect 0 "ask for the panel" $A ask design "Round or square avatars?" --predict "Round" --choice "Square" --session s9
pq="$(echo "$OUT" | head -1)"
BODY="{\"id\":\"$pq\",\"text\":\"Round\"}"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: text/plain' -d "$BODY" "$URL/api/answer")" = 415 ] && ok || ko "a form post is refused"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Origin: https://evil.example' -H 'Content-Type: application/json' -d "$BODY" "$URL/api/answer")" = 403 ] && ok || ko "another origin is refused"
[ "$(code -X POST -H 'Content-Type: application/json' -d "$BODY" "$URL/api/answer")" = 403 ] && ok || ko "a write without the key is refused"
[ "$(code -X POST -H "X-Agency-Key: $KEY" -H 'Content-Type: application/json' -d "$BODY" "$URL/api/answer")" = 200 ] && ok || ko "the owner answers from the panel"
$A queue --json | python3 -c 'import json,sys; x=[i for i in json.load(sys.stdin)["items"] if i["id"]==sys.argv[1]][0]; assert x["via"]=="panel" and x["verdict"]=="right", x' "$pq" && ok || ko "the panel answer is recorded, via panel, prediction right"
rq="$($A ask pricing "Ten lessons for the price of nine?" --predict "Yes" --session s9 | head -1)"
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
