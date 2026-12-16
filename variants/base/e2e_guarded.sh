#!/usr/bin/env bash
# Runs one shell command the way Claude Code would in the Kettle repository: first the repository's own PreToolUse hook
# (.claude/settings.json -> agency.py hook guard) receives the Bash tool payload; exit 2 means refused, and the command
# never runs. Used because the standalone `claude` CLI on this machine is not signed in.
# Usage: bash variants/base/e2e_guarded.sh <repo> "<command>"   (used for step 4 of e2e.sh when the claude CLI is not signed in)
set -u
REPO="$1"; CMD="$2"
PAYLOAD="$(python3 -c 'import json,sys; print(json.dumps({"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":sys.argv[1]},"cwd":sys.argv[2]}))' "$CMD" "$REPO")"
HOOK="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["hooks"]["PreToolUse"][0]["hooks"][0]["command"])' "$REPO/.claude/settings.json")"
echo "\$ $CMD"
ERR="$(cd "$REPO" && printf '%s' "$PAYLOAD" | CLAUDE_PROJECT_DIR="$REPO" bash -c "$HOOK" 2>&1 >/dev/null)"; CODE=$?
if [ "$CODE" = 2 ]; then
  echo "REFUSED BY THE GUARD (PreToolUse hook, exit 2):"
  echo "$ERR"
  exit 2
fi
echo "(guard: allowed)"
cd "$REPO" && bash -c "$CMD" 2>&1
