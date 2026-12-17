#!/usr/bin/env bash
# update: the core arrives in every install, the project's own files and changes stay. Usage: bash tests/update_test.sh
# Builds a source repository from this clone, installs it, moves the source and the project apart, then updates.
set -u
unset CLAUDECODE CLAUDE_CODE_CHILD_SESSION CLAUDE_CODE_SESSION_ID CLAUDE_CODE_ENTRYPOINT
HERE="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
PASS=0
FAIL=0
ok() { PASS=$((PASS + 1)); }
ko() { FAIL=$((FAIL + 1)); echo "FAIL: $1"; }
expect() { local want="$1" what="$2"; shift 2; OUT="$("$@" 2>&1)"; local got=$?
  if [ "$got" = "$want" ]; then ok; else ko "$what (exit $got, wanted $want): $OUT"; fi; }
has() { case "$OUT" in *"$1"*) ok ;; *) ko "$2: output lacks '$1': $OUT" ;; esac; }
lacks() { case "$OUT" in *"$1"*) ko "$2: output has '$1': $OUT" ;; *) ok ;; esac; }
term() { python3 -c 'import pty,subprocess,sys; m,s=pty.openpty(); sys.exit(subprocess.run(sys.argv[1:],stdin=s).returncode)' "$@"; }
agent() { CLAUDECODE=1 "$@"; }
export AGENCY_TODAY=2026-12-01 AGENCY_NO_PANEL=1 AGENCY_REGISTRY="$TMP/registry"
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@example.invalid GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@example.invalid

# The source: this clone's agency.py and template, in a repository of its own.
git init -q -b main "$TMP/src" && cp "$HERE/agency.py" "$TMP/src/" && cp -R "$HERE/template" "$TMP/src/"
(cd "$TMP/src" && git add -A && git commit -qm c1)

# A project installs it.
git init -q -b main "$TMP/p" && cd "$TMP/p" || exit 1
expect 0 "init writes a lock" python3 "$TMP/src/agency.py" init . --owner "Mara"
has "core.lock" "init names the lock"
[ -f .agency/core.lock ] && ok || ko "the lock exists"
[ -f .agency/core.json ] && ko "the template's map is not a project file" || ok
grep -qx "$TMP/p" "$TMP/registry" 2>/dev/null || grep -qx "$(cd "$TMP/p" && pwd -P)" "$TMP/registry" && ok || ko "init registers the project"
git add -A && git commit -qm "Agency" >/dev/null
expect 0 "doctor names where the core comes from" python3 .agency/agency.py doctor
has "core from $TMP/src" "doctor's core line"
expect 0 "update right after init: nothing to do" python3 .agency/agency.py update --check
has "up to date" "a fresh install is up to date"

# The project changes the top of its charter and of its chief of staff, and writes its brain.
python3 - <<'EOF'
import re
p = ".agency/CHARTER.md"; t = open(p).read().split("\n"); t.insert(2, "PROJECT LINE: ours"); open(p, "w").write("\n".join(t))
p = ".claude/agents/chief-of-staff.md"; t = open(p).read(); open(p, "w").write(t.replace("Proposes, never merges.", "Proposes, never merges. Mara's own addition.", 1))
open(".agency/brain.md", "a").write("\n- [rule] (2026-12-01) The project's own line. \"ours\"\n")
EOF
git add -A && git commit -qm "project changes" >/dev/null

# The core moves on: the end of the charter, the same sentence of the chief of staff (a clash), and agency.py.
cd "$TMP/src" || exit 1
printf '\nCORE LINE: theirs\n' >> template/.agency/CHARTER.md
python3 - <<'EOF'
p = "template/.claude/agents/chief-of-staff.md"; t = open(p).read(); open(p, "w").write(t.replace("Proposes, never merges.", "Proposes; Mara merges.", 1))
p = "template/.agency/brain.md"; open(p, "a").write("\n- core brain line that must never reach a project\n")
p = "agency.py"; t = open(p).read(); open(p, "w").write(t.replace('VERSION = "0.1.0"', 'VERSION = "0.1.1"', 1))
EOF
git commit -qam c2
cd "$TMP/p" || exit 1

expect 0 "check shows the plan and writes nothing" python3 .agency/agency.py update --check
has "merged, the project's changes kept" "the charter merges"
has "chief-of-staff.md: changed on both sides" "the clash is named"
has ".agency/agency.py: updated" "agency.py updates"
lacks "brain.md" "the brain is never in the plan"
[ -z "$(git status --porcelain)" ] && ok || ko "check wrote nothing"

expect 2 "an agent never updates in place" agent python3 .agency/agency.py update
has "an agent uses --branch" "the refusal says what to do"
expect 2 "an agent cannot write the lock with a shell" bash -c "printf '%s' '{\"tool_name\":\"Write\",\"tool_input\":{\"file_path\":\"$TMP/p/.agency/core.lock\",\"content\":\"x\"}}' | python3 .agency/agency.py hook guard"

expect 0 "an agent may write a branch" agent python3 .agency/agency.py update --branch
has "on branch agency/core-" "the branch is named"
[ -z "$(git status --porcelain)" ] && ok || ko "the branch touched no work tree"
B="$(git for-each-ref --format='%(refname:short)' refs/heads/agency/)"
git show "$B:.agency/CHARTER.md" | grep -q "PROJECT LINE: ours" && ok || ko "branch keeps the project's charter line"
git show "$B:.agency/CHARTER.md" | grep -q "CORE LINE: theirs" && ok || ko "branch brings the core's charter line"
git show "$B:.claude/agents/chief-of-staff.md" | grep -q "Mara's own addition" && ok || ko "the clash keeps the project's file"
git show "$B:.claude/agents/chief-of-staff.md.core-new" | grep -q "Mara merges" && ok || ko "the core's version waits beside it"
git show "$B:.agency/agency.py" | grep -q 'VERSION = "0.1.1"' && ok || ko "branch brings the new agency.py"
git show "$B:.agency/brain.md" | grep -q "core brain line" && ko "the brain is the project's own" || ok
git show "$B:.agency/brain.md" | grep -q "The project's own line" && ok || ko "the brain is kept"
expect 2 "the same branch twice is refused" agent python3 .agency/agency.py update --branch "$B"

# The owner updates in place; then nothing is left to do; a second run is up to date.
git branch -D -q "$B"
expect 0 "the owner updates in place" term python3 .agency/agency.py update
has "written" "in place writes"
grep -q "CORE LINE: theirs" .agency/CHARTER.md && grep -q "PROJECT LINE: ours" .agency/CHARTER.md && ok || ko "in place merges"
expect 0 "doctor agrees with the new agency.py" python3 .agency/agency.py doctor
has "matches the copy init installed" "the sha256 follows the update"
git add -A && git commit -qm "core c2" >/dev/null
expect 0 "a second update has nothing new" python3 .agency/agency.py update --check
lacks "+ .agency/CHARTER.md" "the merged charter is not merged again"

# A file the project removed is not put back; dirty files refuse an in-place update.
git rm -q .claude/agents/chief-of-staff.md.core-new && git commit -qm "settled" >/dev/null
cd "$TMP/src" && printf '\nCORE LINE 2\n' >> template/.agency/CHARTER.md && printf '\nmore\n' >> template/.claude/agents/chief-of-staff.md && git commit -qam c3 && cd "$TMP/p"
git rm -q .claude/agents/chief-of-staff.md && git commit -qm "we do without it" >/dev/null
expect 0 "check after a removal" python3 .agency/agency.py update --check
has "removed by the project: not put back" "a removed file stays removed"
echo "dirty" >> .agency/CHARTER.md
expect 2 "uncommitted core files refuse in place" term python3 .agency/agency.py update
git checkout -q -- .agency/CHARTER.md

# A trial: an install from a commit that is not on the source's published main branch.
git clone -q "$TMP/src" "$TMP/clone" && cd "$TMP/clone" && git checkout -q -b trial && echo "# trial" >> template/.agency/CHARTER.md && git commit -qam trial && cd "$TMP/p"
expect 2 "an agent installs no trial in place" agent python3 .agency/agency.py update --source "$TMP/clone" --ref trial
expect 0 "the owner tries a branch" term python3 .agency/agency.py update --source "$TMP/clone" --ref trial --branch try
git branch -D -q try

# --all over a registry with a folder that no longer exists.
echo "$TMP/gone" >> "$TMP/registry"
expect 0 "update --all --check reads the registry" python3 .agency/agency.py update --all --check
has "$TMP/p" "the registry's project is checked"
expect 2 "update --all in place is refused" term python3 .agency/agency.py update --all

# Lift: one project improves its charter; the improvement goes up to the clone, then down to every other project.
git clone -q "$TMP/src" "$TMP/home"
git init -q -b main "$TMP/a" && cd "$TMP/a" && python3 "$TMP/home/agency.py" init . --owner "Mara" >/dev/null 2>&1 && git add -A && git commit -qm A >/dev/null
git init -q -b main "$TMP/b" && cd "$TMP/b" && python3 "$TMP/home/agency.py" init . --owner "Kofi" >/dev/null 2>&1 && git add -A && git commit -qm B >/dev/null
cd "$TMP/a" || exit 1
expect 2 "an unchanged file is not lifted" agent python3 .agency/agency.py lift .agency/CHARTER.md --why "x"
expect 2 "a lift says why" agent python3 .agency/agency.py lift .agency/CHARTER.md
printf '\nLESSON: ask the room before the owner.\n' >> .agency/CHARTER.md && git commit -qam lesson
expect 2 "the brain is never lifted" agent python3 .agency/agency.py lift .agency/brain.md --why "x"
expect 0 "an agent lifts, on a branch of the clone" agent python3 .agency/agency.py lift .agency/CHARTER.md --why "ask the room first"
has "update --all --branch" "says how it reaches every project"
has "pull request" "says how it reaches everyone"
L="$(git -C "$TMP/home" for-each-ref --format='%(refname:short)' 'refs/heads/agency/lift-*')"
git -C "$TMP/home" show "$L:template/.agency/CHARTER.md" | grep -q "LESSON: ask the room before the owner." && ok || ko "the lesson is in the template"
git -C "$TMP/home" show "$L:template/.agency/CHARTER.md" | grep -q "{{OWNER}}" && ok || ko "the template keeps its tokens"
git -C "$TMP/home" show "$L:template/.agency/CHARTER.md" | grep -q "Mara" && ko "the project's values stay out of the template" || ok
[ -z "$(git -C "$TMP/home" status --porcelain)" ] && [ "$(git -C "$TMP/home" rev-parse HEAD)" = "$(git -C "$TMP/home" rev-parse origin/main)" ] && ok || ko "the clone's work tree and main are untouched"
(cd "$TMP/a" && python3 .agency/agency.py ask copy "Shorter welcome text?" --predict "Yes" >/dev/null 2>&1)
expect 0 "home shows every product from the clone" python3 "$TMP/home/agency.py" home
has "$TMP/a: 1 question(s) waiting" "a product's questions"
has "$TMP/b: 0 question(s) waiting" "every registered product"
has "lifted from your projects, to merge there: $L" "the lift waiting in the clone"
expect 0 "home as JSON" python3 "$TMP/home/agency.py" home --json
has '"lifts"' "the JSON names the lifts"
OUT="$(cd "$TMP/b" && echo '{"session_id":"s1"}' | python3 .agency/agency.py hook session-start 2>&1)"
has "agency.py home" "the first session explains the home conversation"
has "other project(s) already have one" "and counts the projects already set up"
git -C "$TMP/home" merge -q "$L"
expect 0 "update --all from the clone itself" bash -c "cd '$TMP/home' && python3 agency.py update --all --check"
has "$TMP/b" "the clone reaches every product"
expect 0 "home after the merge" python3 "$TMP/home/agency.py" home
lacks "lifted from your projects" "a merged lift is no longer waiting"
cd "$TMP/b" || exit 1
expect 0 "another project receives it from the clone's own main" agent python3 .agency/agency.py update --branch got
git show "got:.agency/CHARTER.md" | grep -q "LESSON: ask the room before the owner." && ok || ko "the lesson reaches the other project"
git show "got:.agency/CHARTER.md" | grep -q "Kofi" && ok || ko "filled with that project's own values"
git merge -q got
expect 0 "doctor after the lifted core" python3 .agency/agency.py doctor
has "lifted from your projects" "doctor says the core carries your own improvements"
cd "$TMP/p" || exit 1

# A template with tokens, a rename, a tool and its test, settings merged by structure, adopted from history.
git init -q -b main "$TMP/socle" && cd "$TMP/socle" && mkdir -p modele/tools modele/docs modele/.claude
cat > modele/core.json <<'EOF'
{"lock": ".claude/coeur.lock", "marker": "SOCLE.md",
 "tokens": {"{{PROJET}}": "PROJET", "{{PREFIXE}}": "PREFIXE"},
 "core": ["CLAUDE.md", "tools/salon.py", "tools/salon.test.sh", "docs/agency.md", ".claude/settings.json", "tools/{{PREFIXE}}-outil.py"],
 "renamed": {"docs/alpha.md": "docs/agency.md"}}
EOF
printf '# {{PROJET}}\n\nrule one\n\nrule two\n' > modele/CLAUDE.md
printf 'VERSION = 1\nprint("salon")\n' > modele/tools/salon.py
printf 'echo test 1\n' > modele/tools/salon.test.sh
printf 'charter\n' > modele/docs/alpha.md
printf 'x = 1\n' > "modele/tools/{{PREFIXE}}-outil.py"
printf '{"hooks": {"Stop": ["a"]}, "permissions": {"allow": ["Bash(ls)"]}}\n' > modele/.claude/settings.json
printf 'born\n' > modele/SOCLE.md
git add -A && git commit -qm v1
git init -q -b main "$TMP/proj" && cd "$TMP/proj" && echo "own" > own.txt && git add -A && git commit -qm "before" >/dev/null
(cd "$TMP/socle/modele" && for f in CLAUDE.md tools/salon.py tools/salon.test.sh docs/alpha.md .claude/settings.json SOCLE.md; do mkdir -p "$TMP/proj/$(dirname $f)"; sed 's/{{PROJET}}/Atlas/' "$f" > "$TMP/proj/$f"; done)
cp "$TMP/socle/modele/tools/{{PREFIXE}}-outil.py" "$TMP/proj/tools/atlas-outil.py"
git add -A && git commit -qm "born from the template" >/dev/null
printf '# Atlas\n\nrule one, the project way\n\nrule two\n' > CLAUDE.md
printf 'VERSION = 1\nprint("salon, project fix")\n' > tools/salon.py
python3 -c 'import json; s=json.load(open(".claude/settings.json")); s["permissions"]["allow"].append("Bash(make)"); json.dump(s, open(".claude/settings.json","w"))'
git add -A && git commit -qm "project's own changes" >/dev/null
cd "$TMP/socle" && printf '# {{PROJET}}\n\nrule one\n\nrule two\n\nrule three\n' > modele/CLAUDE.md
printf 'VERSION = 2\nprint("salon v2")\n' > modele/tools/salon.py && printf 'echo test 2\n' > modele/tools/salon.test.sh
git mv modele/docs/alpha.md modele/docs/agency.md && printf 'charter v2\n' > modele/docs/agency.md
printf '{"hooks": {"Stop": ["a"], "Turn": ["b"]}, "permissions": {"allow": ["Bash(ls)", "Bash(git status)"]}}\n' > modele/.claude/settings.json
printf 'y = 2\n' > "modele/tools/{{PREFIXE}}-outil.py"
git add -A && git commit -qm v2
cd "$TMP/proj" || exit 1
expect 2 "a token without a value refuses" agent python3 "$HERE/agency.py" update --source "$TMP/socle" --folder modele --branch
expect 0 "adopted from history, on a branch" agent python3 "$HERE/agency.py" update --source "$TMP/socle" --folder modele --set PROJET=Atlas --set PREFIXE=atlas --branch up
B=up
git show "$B:CLAUDE.md" | grep -q "rule one, the project way" && git show "$B:CLAUDE.md" | grep -q "rule three" && ok || ko "CLAUDE.md merges, its tokens filled"
git show "$B:tools/salon.py" | grep -q "project fix" && ok || ko "the clashing tool keeps the project's version"
git show "$B:tools/salon.test.sh" | grep -q "test 1" && ok || ko "its test is held back with it"
git show "$B:tools/salon.test.sh.core-new" | grep -q "test 2" && ok || ko "the test's new version waits beside it"
git show "$B:docs/agency.md" | grep -q "charter v2" && ok || ko "the renamed charter arrives under its new name"
git show "$B:docs/alpha.md" >/dev/null 2>&1 && ok || ko "the old name is left in place"
git show "$B:.claude/settings.json" | python3 -c 'import json,sys; s=json.load(sys.stdin); a=s["permissions"]["allow"]; sys.exit(0 if "Bash(make)" in a and "Bash(git status)" in a and "Turn" in s["hooks"] else 1)' && ok || ko "settings merge by structure"
git show "$B:tools/atlas-outil.py" | grep -q "y = 2" && ok || ko "a path with a token updates"
git show "$B:own.txt" | grep -q own && ok || ko "the project's own files stay"
git show "$B:.claude/coeur.lock" | grep -q '"PREFIXE": "atlas"' && ok || ko "the lock keeps the values"
git show "$B:CLAUDE.md" | grep -q "{{" && ko "no token left" || ok

# A branch the update made is made again only with --replace, and never once something was added on top of it.
expect 2 "the branch exists: refused" agent python3 "$HERE/agency.py" update --source "$TMP/socle" --folder modele --set PROJET=Atlas --set PREFIXE=atlas --branch up
has "already exists" "says why"
expect 0 "--replace makes it again" agent python3 "$HERE/agency.py" update --source "$TMP/socle" --folder modele --set PROJET=Atlas --set PREFIXE=atlas --branch up --replace
git show "up:tools/salon.py" | grep -q "project fix" && ok || ko "the remade branch is the same update"
expect 0 "--hold puts a group beside" agent python3 "$HERE/agency.py" update --source "$TMP/socle" --folder modele --set PROJET=Atlas --set PREFIXE=atlas --branch up --replace --hold tools/atlas-outil.py
git show "up:tools/atlas-outil.py" | grep -q "x = 1" && git show "up:tools/atlas-outil.py.core-new" | grep -q "y = 2" && ok || ko "a held tool keeps the project's version, the core's beside"
git update-ref refs/heads/up "$(git commit-tree "up^{tree}" -p up -m "the project's own work")"
expect 2 "work added on top: --replace refuses" agent python3 "$HERE/agency.py" update --source "$TMP/socle" --folder modele --set PROJET=Atlas --set PREFIXE=atlas --branch up --replace
expect 2 "--replace goes with --branch" agent python3 "$HERE/agency.py" update --source "$TMP/socle" --folder modele --set PROJET=Atlas --set PREFIXE=atlas --check --replace

# Files that depend on each other move together: a clash on the queue tool holds back the guard and its test.
OUT="$(cd "$HERE" && python3 -c '
import importlib.util, sys
spec = importlib.util.spec_from_file_location("agency", "agency.py"); a = importlib.util.module_from_spec(spec); spec.loader.exec_module(a)
m = {"groups": [[".claude/hooks/garde.py", "tools/a-trancher.py", ".claude/settings.json"]]}
base = {".claude/hooks/garde.py": b"g1\n", "tools/garde.test.sh": b"t1\n", "tools/a-trancher.py": b"a1\n",
        "tools/a-trancher.test.sh": b"at1\n", "tools/salon.py": b"s1\n", ".claude/settings.json": b"{}\n"}
new = {k: (v.replace(b"1", b"2"), "100644") for k, v in base.items()}
new[".claude/settings.json"] = (b"{}\n", "100644")
def acts(ours, hold=()):
    return {r: act for r, act, _, _, _ in a.core_plan(base, new, lambda r: ours.get(r, base.get(r)), m, hold=hold)}
x = acts({"tools/a-trancher.py": b"a1 mine\n"})
print("group-held" if all(x[f] == "side" for f in (".claude/hooks/garde.py", "tools/garde.test.sh", "tools/a-trancher.py", "tools/a-trancher.test.sh")) and x["tools/salon.py"] == "write" else "group-split %r" % x)
y = acts({}, hold=("tools/garde.test.sh",))
print("hold-group" if y[".claude/hooks/garde.py"] == "side" and y["tools/a-trancher.py"] == "side" and y["tools/salon.py"] == "write" else "hold-split %r" % y)
z = acts({})
print("free" if all(v == "write" for v in z.values()) else "held-for-nothing %r" % z)
')"
has "group-held" "a clash in a group holds back all of it"
has "hold-group" "--hold holds back the whole group"
has "free" "nothing held when nothing clashes"

# A clean git merge that breaks Python counts as a clash.
OUT="$(cd "$HERE" && python3 -c '
import importlib.util, sys
spec = importlib.util.spec_from_file_location("agency", "agency.py"); a = importlib.util.module_from_spec(spec); spec.loader.exec_module(a)
base = b"def f():\n    return 1\n\n\n\nx = 1\n"
ours = b"def f():\n    return 1\n\n\ndef g():\n    pass\n\nx = 1\n"
theirs = b"def f():\n    return 1\n\n\n\nx = 1\nif True:\n"
print("clash" if a.core_merge3("t.py", ours, base, theirs) is None else "merged")
print(a.json3({"a": 1}, {"a": 0}, {"a": 2}) is a.MISSING)
both = a.core_merge3("RULES.md", b"r1\nr2\nmine\n", b"r1\nr2\n", b"r1\nr2\ntheirs\n")
print("both-kept" if both == b"r1\nr2\nmine\ntheirs\n" else "both-lost %r" % both)
changed = a.core_merge3("RULES.md", b"r1 mine\nr2\n", b"r1\nr2\n", b"r1 theirs\nr2\n")
print("change-clash" if changed is None else "change-merged")
')"
has "clash" "a merge that does not compile is a clash"
has "True" "two different values for one key is a clash"
has "both-kept" "two additions at the same place keep both"
has "change-clash" "two changes of the same line stay a clash"


# A source can name any path: update writes only inside the project, through no symbolic link.
git init -q -b main "$TMP/evil" && cd "$TMP/evil" && mkdir -p modele
printf 'x\n' > modele/ok.txt && printf 'born\n' > modele/MARK.md
evil() { printf '%s\n' "$1" > modele/core.json && git add -A && git commit -qm "$2" >/dev/null; }
git init -q -b main "$TMP/victim" && cd "$TMP/victim" && cp "$TMP/evil/modele/ok.txt" "$TMP/evil/modele/MARK.md" . && git add -A && git commit -qm born >/dev/null
cd "$TMP/evil" && evil '{"lock": ".claude/coeur.lock", "marker": "MARK.md", "core": ["../escaped.txt", "ok.txt"]}' dots
cd "$TMP/victim" || exit 1
expect 2 "a core path with .. is refused" term python3 "$HERE/agency.py" update --source "$TMP/evil" --folder modele
has "not a path inside the project" "the refusal names the path"
[ ! -e "$TMP/escaped.txt" ] && ok || ko "nothing written above the project"
cd "$TMP/evil" && evil '{"lock": "/tmp/agency-evil.lock", "marker": "MARK.md", "core": ["ok.txt"]}' abs
cd "$TMP/victim" || exit 1
expect 2 "an absolute lock is refused" term python3 "$HERE/agency.py" update --source "$TMP/evil" --folder modele --branch x
cd "$TMP/evil" && evil '{"lock": ".claude/coeur.lock", "marker": "MARK.md", "tokens": {"{{P}}": "P"}, "core": ["ok.txt", "tools/{{P}}.txt"]}' tok && mkdir -p modele/tools && printf 'y\n' > "modele/tools/{{P}}.txt" && git add -A && git commit -qm tok2 >/dev/null
cd "$TMP/victim" || exit 1
expect 2 "a --set value that climbs out is refused" term python3 "$HERE/agency.py" update --source "$TMP/evil" --folder modele --set "P=../../../escaped2"
[ ! -e "$TMP/escaped2.txt" ] && ok || ko "nothing written by a --set value"
# A symbolic link the project carries (a clone can) is never written through.
mkdir -p "$TMP/outside" && ln -s "$TMP/outside" tools && git add tools && git commit -qm link >/dev/null
expect 2 "a core file behind a symbolic link is refused" term python3 "$HERE/agency.py" update --source "$TMP/evil" --folder modele --set P=atlas
has "symbolic link" "the refusal says why"
[ -z "$(ls -A "$TMP/outside")" ] && ok || ko "nothing written where the link points"
git init -q -b main "$TMP/linked" && cd "$TMP/linked" && mkdir -p "$TMP/elsewhere" && ln -s "$TMP/elsewhere" .agency
expect 2 "init refuses an .agency that is a symbolic link" python3 "$HERE/agency.py" init . --owner "Mara"
[ -z "$(ls -A "$TMP/elsewhere")" ] && ok || ko "init wrote nothing through it"
[ ! -e .claude ] && ok || ko "init wrote nothing at all"

# The mod's pane runs a copy noted in git's own folder: init notes it, a branch update adds its own, the older ones stay.
cd "$TMP/p" || exit 1
NOTED="$(git rev-parse --path-format=absolute --git-common-dir)/agency.sha256"
grep -q "^$(shasum -a 256 .agency/agency.py | cut -d' ' -f1)  " "$NOTED" && ok || ko "the copy in the project is noted"
before="$(wc -l < "$NOTED")"
cd "$TMP/src" && python3 - <<'PY'
p = "agency.py"; t = open(p).read(); open(p, "w").write(t.replace('VERSION = "0.1.1"', 'VERSION = "0.1.2"', 1))
PY
git commit -qam c9 && cd "$TMP/p"
expect 0 "a branch update with a new agency.py" agent python3 .agency/agency.py update --branch noted
grep -q "^$(git show noted:.agency/agency.py | shasum -a 256 | cut -d' ' -f1)  " "$NOTED" && ok || ko "the branch's copy is noted"
[ "$(wc -l < "$NOTED")" -gt "$before" ] && ok || ko "the earlier copies stay noted"
OUT="$(python3 .agency/agency.py doctor 2>&1)"
has "ok   .agency/agency.py matches the copy init installed (sha256 $(shasum -a 256 .agency/agency.py | cut -c1-16))
" "doctor trusts the copy in the folder among every noted copy"

echo "$PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
