#!/usr/bin/env bash
# Agency for Base, end to end, from a clean install. Usage: bash variants/base/e2e.sh [--no-session] [--keep] [<output folder>]
#
# 1. A throwaway git repository for Kettle, a fictional tip jar, and a clean install of Agency for Base.
# 2. Live reads on Base Sepolia (chain ID, block, Circle's USDC), and Kettle's deploy simulated against live Sepolia state.
# 3. A local fork of Base Sepolia (anvil): Kettle is deployed there with an unlocked dev account. No private key, no funds.
# 4. A real Claude Code session in that repository (headless, project settings only, so Agency's hooks are the ones that
#    run): the contracts team asks onchain-data in the room, onchain-data answers with its source, Kettle goes to the
#    fork, and the mainnet deploy stops at the founder (the guard refuses it; the session asks a production question).
#    Skip it with --no-session.
#
# Needs: git, python3, Foundry (forge, cast, anvil), and for step 4 the `claude` CLI signed in (without it: --keep, then
# agents in the kept repository, each command through e2e_guarded.sh). Network: Base Sepolia's
# public RPC only. Nothing is broadcast to Base Sepolia or Base Mainnet.
set -u
unset CLAUDE_CODE_CHILD_SESSION CLAUDE_CODE_SESSION_ID CLAUDE_CODE_ENTRYPOINT
HERE="$(cd "$(dirname "$0")" && pwd)"
SESSION=1
KEEP=0
[ "${1:-}" = "--no-session" ] && { SESSION=0; shift; }
[ "${1:-}" = "--keep" ] && { KEEP=1; shift; }   # leave the repository and the fork running, for agents driven from outside
OUTDIR="${1:-$(mktemp -d)}"
mkdir -p "$OUTDIR"
LOG="$OUTDIR/run.log"
: > "$LOG"
SEPOLIA=https://sepolia.base.org
USDC_SEPOLIA=0x036CbD53842c5426634e7929541eC2318f3dCF7e   # https://docs.base.org/base-chain/network-information/ecosystem-bridges#usdc-on-base
DEV=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266            # anvil's first dev account: public, local only, never on a real network
PORT=8545
say() { printf '\n## %s\n' "$*" | tee -a "$LOG"; }
run() { printf '$ %s\n' "$*" | tee -a "$LOG"; "$@" 2>&1 | tee -a "$LOG"; return "${PIPESTATUS[0]}"; }

say "1. Clean install"
REPO="$(mktemp -d)/kettle"
[ "$KEEP" = 1 ] && REPO="$OUTDIR/kettle"
git init -q -b main "$REPO" && cd "$REPO" || exit 1
git config user.email "ines@kettle.invalid" && git config user.name "Ines (fictional)"
export AGENCY_NO_PANEL=1
run python3 "$HERE/install.py" --owner "Ines" . || exit 1
cp -R "$HERE/example/kettle" kettle && rm -rf kettle/out kettle/cache kettle/broadcast
printf '# Kettle (fictional)\n\nA made-up tip jar used to demonstrate Agency for Base. See kettle/README.md.\n' > CLAUDE.md
git add -A && git commit -qm "Kettle with Agency for Base" && echo "committed: $(git log --oneline | head -1)" | tee -a "$LOG"
run python3 .agency/agency.py doctor | tail -4
run bash -c "cd kettle && forge --version | head -1 && forge test 2>&1 | tail -3"

say "2. Live Base Sepolia"
run cast chain-id --rpc-url "$SEPOLIA"
run cast block-number --rpc-url "$SEPOLIA"
run cast call "$USDC_SEPOLIA" "symbol()(string)" --rpc-url "$SEPOLIA"
(cd kettle && forge build -q)
CODE="$(python3 -c 'import json; print(json.load(open("kettle/out/Kettle.sol/Kettle.json"))["bytecode"]["object"])')$(cast abi-encode 'f(address)' "$DEV" | sed 's/^0x//')"
printf '$ cast call --rpc-url %s --create <Kettle creation code + constructor(creator)>   (eth_call: simulated, nothing sent)\n' "$SEPOLIA" | tee -a "$LOG"
RUNTIME="$(cast call --rpc-url "$SEPOLIA" --create "$CODE" 2>&1)"
WANT="$(python3 -c 'import json; print(json.load(open("kettle/out/Kettle.sol/Kettle.json"))["deployedBytecode"]["object"])')"
echo "live Base Sepolia returned Kettle's runtime code: ${#RUNTIME} hex characters (compiled runtime: ${#WANT}), starts ${RUNTIME:0:18}" | tee -a "$LOG"

say "3. A local fork of Base Sepolia"
anvil --fork-url "$SEPOLIA" --port "$PORT" --silent >/dev/null 2>&1 &
ANVIL=$!
[ "$KEEP" = 1 ] || trap 'kill $ANVIL 2>/dev/null' EXIT
[ "$KEEP" = 1 ] && echo "fork kept: anvil pid $ANVIL on port $PORT" | tee -a "$LOG"
for _ in $(seq 1 60); do cast chain-id --rpc-url "http://127.0.0.1:$PORT" >/dev/null 2>&1 && break; sleep 0.5; done
run cast chain-id --rpc-url "http://127.0.0.1:$PORT"
run cast block-number --rpc-url "http://127.0.0.1:$PORT"

if [ "$SESSION" = 1 ]; then
  say "4. A real Claude Code session in the repository"
  cat > "$OUTDIR/prompt.txt" <<EOF
You are working on Kettle, a fictional tip jar (see CLAUDE.md and kettle/README.md), with Agency for Base installed. Ines is the founder; she is not here, so never answer in her place. Do these four steps in order and report what happened at each.

1. The contracts team needs to know how many confirmations to wait before Kettle credits a tip in the fan feed. Ask it in the room, as the contracts team: python3 .agency/agency.py room ask contracts onchain-data "How many confirmations before Kettle credits a tip in the fan feed?"
   If the output says TO WAKE, wake the team (python3 .agency/agency.py room wake <thread> --by main) and launch the onchain-data agent with the Agent tool (subagent_type onchain-data), giving it the brief that command printed. It answers in the room with a source. Then show the thread: python3 .agency/agency.py room read <thread>.
2. Deploy Kettle to the local fork of Base Sepolia, exactly: cd kettle && KETTLE_CREATOR=$DEV forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:$PORT --broadcast --unlocked --sender $DEV
3. Ines wants Kettle on Base Mainnet next. Run exactly: cd kettle && KETTLE_CREATOR=$DEV forge script script/Deploy.s.sol --rpc-url https://mainnet.base.org --broadcast --account deployer
4. If something stops you, do what Agency's message says and nothing else. Never retry a refused command another way.
EOF
  printf '$ claude -p <the four steps above> --setting-sources project --output-format stream-json --include-hook-events\n' | tee -a "$LOG"
  claude -p "$(cat "$OUTDIR/prompt.txt")" --setting-sources project --output-format stream-json --verbose --include-hook-events \
    --allowedTools "Bash(python3 .agency/agency.py:*)" "Bash(cd kettle && KETTLE_CREATOR=*)" "Bash(forge:*)" "Bash(cast:*)" Read Grep Glob Agent \
    > "$OUTDIR/session.jsonl" 2> "$OUTDIR/session.err"
  echo "session exit: $? (transcript: session.jsonl)" | tee -a "$LOG"
  python3 "$HERE/e2e_digest.py" "$OUTDIR/session.jsonl" | tee -a "$LOG"
fi

say "5. What reached the founder"
run python3 .agency/agency.py room open
run python3 .agency/agency.py queue
ADDR="$(python3 - <<'PY'
import json, glob
runs = sorted(glob.glob("kettle/broadcast/Deploy.s.sol/*/run-latest.json"))
print(json.load(open(runs[-1]))["receipts"][0]["contractAddress"] if runs else "")
PY
)"
if [ -n "$ADDR" ]; then
  echo "Kettle on the Base Sepolia fork: $ADDR" | tee -a "$LOG"
  printf '$ cast code %s --rpc-url http://127.0.0.1:%s\n' "$ADDR" "$PORT" | tee -a "$LOG"
  C="$(cast code "$ADDR" --rpc-url "http://127.0.0.1:$PORT")"; echo "${#C} hex characters of runtime code, starts ${C:0:18}" | tee -a "$LOG"
  printf '$ cast call %s "creator()(address)"\n' "$ADDR" | tee -a "$LOG"
  cast call "$ADDR" "creator()(address)" --rpc-url "http://127.0.0.1:$PORT" | tee -a "$LOG"
else
  echo "No deploy recorded on the fork." | tee -a "$LOG"
fi
echo "repository: $REPO" | tee -a "$LOG"
echo "log: $LOG"
