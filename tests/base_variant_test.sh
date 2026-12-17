#!/usr/bin/env bash
# Agency for Base: install from scratch in a throwaway repository, then check the teams, the reserved domains, the
# mainnet guard and the room. No network call. Usage: bash tests/base_variant_test.sh
set -u
unset CLAUDECODE CLAUDE_CODE_CHILD_SESSION CLAUDE_CODE_SESSION_ID CLAUDE_CODE_ENTRYPOINT
HERE="$(cd "$(dirname "$0")/.." && pwd)"
V="$HERE/variants/base"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
export AGENCY_REGISTRY="$TMP/registry"  # init registers each install: never in this machine's own list
PASS=0
FAIL=0
ok() { PASS=$((PASS + 1)); }
ko() { FAIL=$((FAIL + 1)); echo "FAIL: $1"; }
expect() { local want="$1" what="$2"; shift 2; OUT="$("$@" 2>&1)"; local got=$?; [ "$got" = "$want" ] && ok || ko "$what (exit $got, wanted $want): $OUT"; }
has() { case "$OUT" in *"$1"*) ok ;; *) ko "$2: output lacks '$1': $OUT" ;; esac; }
lacks() { case "$OUT" in *"$1"*) ko "$2: output has '$1'" ;; *) ok ;; esac; }
agent() { CLAUDECODE=1 "$@"; }
# The owner at a real terminal (an upgrade over an installed copy is theirs): a pseudo-terminal on standard input.
term() { python3 -c 'import pty,subprocess,sys; m,s=pty.openpty(); sys.exit(subprocess.run(sys.argv[1:],stdin=s).returncode)' "$@"; }
# bash <exit> <description> <command>: the PreToolUse guard on one Bash call, as Claude Code sends it.
bash_guard() {
  local payload; payload="$(python3 -c 'import json,sys; print(json.dumps({"tool_name":"Bash","tool_input":{"command":sys.argv[1]}}))' "$3")"
  OUT="$(printf '%s' "$payload" | $A hook guard 2>&1)"; local got=$?
  [ "$got" = "$1" ] && ok || ko "guard: $2 (exit $got, wanted $1): $OUT"
}
TEAMS="product onchain-ux contracts security wallets payments distribution onchain-data growth"

# The variant card is what tools/variants.py reads; keep it within the limits the page shows.
python3 - "$V/variant.json" <<'PY' && ok || ko "variant.json is a valid variant card"
import json, sys
c = json.load(open(sys.argv[1]))
assert c["kind"] == "variant" and c["keeps_guardrails"] is True and c["base"] == "Antoniflow/agency"
assert len(c["name"]) <= 40 and len(c["tagline"]) <= 140 and 1 <= len(c["changes"]) <= 5
assert all(len(x) <= 140 for x in c["changes"])
text = json.dumps(c).lower()
assert "official" not in text and "by base" not in text and "partner" not in text
PY

cd "$TMP" && git init -q -b main kettle && cd kettle || exit 1
export AGENCY_TODAY=2026-12-16
export AGENCY_NO_PANEL=1
A="python3 .agency/agency.py"

expect 0 "install from scratch" python3 "$V/install.py" --owner "Ines" .
has "Agency for Base (independent variant" "the installer says it is independent"
has "+ .agency/config.json: reserved mainnet, keys, funds, upgrades, tokens" "the installer adds the reserved domains"
for t in $TEAMS; do
  [ -f ".claude/agents/$t.md" ] && [ -f ".claude/skills/$t/RULES.md" ] && [ -f ".claude/skills/$t/LOG.md" ] && [ -f ".claude/memory/base-$t.md" ] \
    && ok || ko "team $t has an agent, rules, a log and a memory"
  grep -q "^group: Agency for Base$" ".claude/agents/$t.md" && ok || ko "team $t is grouped in the panel"
  grep -q "room answer <thread> $t" ".claude/agents/$t.md" && ok || ko "team $t answers in the room with a source"
done
for f in .claude/skills/chief-of-staff/RULES.md .claude/skills/chief-of-staff/LOG.md .claude/memory/base-chief-of-staff.md .claude/memory/base-network.md; do
  [ -f "$f" ] && ok || ko "$f installed"
done
grep -q "^## Agency for Base" .claude/agents/chief-of-staff.md && ok || ko "the chief of staff carries the Base section"
grep -rq "{{OWNER}}\|{{TODAY}}" .claude && ko "placeholders left in the installed files" || ok
grep -q "Ines" .claude/skills/contracts/RULES.md && ok || ko "the owner's name is filled in"
# Every line of a team memory is a fact with the docs page it comes from.
python3 - <<'PY' && ok || ko "every memory line links its source"
import glob, re, sys
bad = []
for p in glob.glob(".claude/memory/base-*.md"):
    for n, line in enumerate(open(p, encoding="utf-8"), 1):
        if line.startswith("- ") and not re.search(r"https://(docs\.base\.org|docs\.cdp\.coinbase\.com|brand\.base\.org|github\.com/base|miniapps\.farcaster\.xyz)\S*", line):
            bad.append("%s:%d" % (p, n))
print("\n".join(bad)); sys.exit(1 if bad else 0)
PY
expect 0 "doctor passes on the variant" $A doctor
python3 -c 'import sys; sys.path.insert(0,".agency"); import agency; s=agency.settings("."); sys.exit(0 if {"mainnet","keys","funds","upgrades","tokens"} <= set(s["reserved"]) and len(s["wordings"]) == 5 else 1)' \
  && ok || ko "the settings read five reserved Base domains and their wordings"

# Reserved wordings: never decided alone under any domain, asked only in a reserved domain.
expect 2 "keys are never decided alone" $A decide contracts "Which keystore signs Kettle transactions?" --decision "The ops keystore" --undo "Pick another"
has "reads like keys" "the refusal names keys"
expect 2 "funds are never decided alone" $A decide payments "Top up the paymaster?" --decision "Move 2 ETH from the treasury" --undo "Move it back"
has "reads like funds" "the refusal names funds"
expect 2 "tokens are never decided alone" $A decide growth "Reward the first fans?" --decision "An airdrop to early users" --undo "Cancel it"
has "reads like tokens" "the refusal names tokens"
expect 2 "upgrades are never decided alone" $A decide contracts "Fix the tip rounding?" --decision "Upgrade the proxy to a new implementation" --undo "Point it back"
has "reads like upgrades" "the refusal names upgrades"
expect 2 "mainnet is never decided alone" $A decide contracts "Default network for scripts?" --decision "Base mainnet" --undo "Back to Sepolia"
has "reads like mainnet" "the refusal names mainnet"
expect 2 "a keys question is not asked in a team domain" $A ask contracts "Import the deployer keystore now?" --predict "Not yet"
expect 0 "it is asked in keys" $A ask keys "Import the deployer keystore now?" --predict "Not yet" --session s1
has "rank: reserved" "keys ranks as reserved"
expect 0 "an ordinary product question passes" $A ask onchain-ux "Label of the tip button?" --predict "Send a tip" --session s1
expect 2 "an agent's tool cannot rewrite the config" bash -c "printf '%s' '{\"tool_name\":\"Bash\",\"tool_input\":{\"command\":\"echo {} > .agency/config.json\"}}' | $A hook guard"

# The guard: mainnet and keys stop at the founder, Sepolia and local nodes go through, reads always go through.
bash_guard 2 "a mainnet deploy" "forge script script/Deploy.s.sol --rpc-url https://mainnet.base.org --broadcast --account deployer"
has "production question" "the refusal says how to ask"
bash_guard 2 "a deploy whose network is not named" 'forge create src/Kettle.sol:Kettle --rpc-url $RPC_URL --broadcast --account deployer'
bash_guard 2 "a mainnet transaction" 'cast send 0x1111111111111111111111111111111111111111 "tip(string)" hi --value 0.01ether --rpc-url https://mainnet.base.org --account deployer'
bash_guard 2 "a mainnet transaction that mentions Sepolia in a comment" 'cast send 0x1111111111111111111111111111111111111111 "withdraw()" --rpc-url https://mainnet.base.org --account deployer # tried on sepolia'
bash_guard 2 "a chain id of 8453" 'forge script script/Deploy.s.sol --chain-id 8453 --broadcast --account deployer --rpc-url $SEPOLIA_LOOKALIKE'
bash_guard 2 "a hardhat deploy to base" "npx hardhat run scripts/deploy.ts --network base"
bash_guard 2 "a private key on the command line, even on Sepolia" "cast send 0x1111111111111111111111111111111111111111 'tip(string)' hi --rpc-url https://sepolia.base.org --private-key 0xabc"
bash_guard 2 "importing a key" "cast wallet import deployer --interactive"
bash_guard 2 "a key in the environment" "PRIVATE_KEY=0xabc forge script script/Deploy.s.sol --rpc-url https://sepolia.base.org --broadcast"
bash_guard 2 "a mainnet upgrade" 'cast send $PROXY "upgradeToAndCall(address,bytes)" $IMPL 0x --rpc-url https://mainnet.base.org --account deployer'
bash_guard 0 "a Sepolia deploy with a keystore" "forge create src/Kettle.sol:Kettle --rpc-url https://sepolia.base.org --account deployer --broadcast"
bash_guard 0 "a deploy on a local fork" "forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
bash_guard 0 "a Sepolia upgrade" 'cast send $PROXY "upgradeToAndCall(address,bytes)" $IMPL 0x --rpc-url https://sepolia.base.org --account deployer'
bash_guard 0 "a dry run" "forge create src/Kettle.sol:Kettle --rpc-url https://sepolia.base.org --account deployer"
bash_guard 0 "a mainnet read" "cast call 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 'symbol()(string)' --rpc-url https://mainnet.base.org"
bash_guard 0 "tests" "forge test -vv"
bash_guard 0 "a chain id read" "cast chain-id --rpc-url https://sepolia.base.org"
# The cold review of 16 Dec 2026 (a contracts and security lead): each part of a command is judged alone, the network
# comes from the RPC value, sending verbs and key forms it found are held, and the daily Sepolia commands it named pass.
bash_guard 2 "a mainnet deploy chained after a Sepolia one" "forge script script/Deploy.s.sol --rpc-url base_sepolia --broadcast --account deployer && forge script script/Deploy.s.sol --rpc-url base --broadcast --account deployer"
bash_guard 2 "a deploy whose only Sepolia is the verifier" "forge script script/Deploy.s.sol --rpc-url \$BASE_RPC_URL --broadcast --account deployer --verify --verifier-url https://api-sepolia.basescan.org/api"
bash_guard 2 "an RPC given only as a variable named Sepolia" "forge script script/Deploy.s.sol --rpc-url \$SEPOLIA_RPC --broadcast --account deployer"
bash_guard 2 "an ERC-20 transfer on mainnet" "cast erc20 transfer 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 0x1111111111111111111111111111111111111111 1000000 --rpc-url https://mainnet.base.org --account deployer"
bash_guard 2 "an ERC-20 approve on mainnet" "cast erc20 approve 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 0x1111111111111111111111111111111111111111 1000000 --rpc-url https://mainnet.base.org --account deployer"
bash_guard 2 "a raw transaction sent to mainnet" "cast rpc eth_sendRawTransaction 0x02f8 --rpc-url https://mainnet.base.org"
bash_guard 2 "a deploy script for base" "npm run deploy:base"
bash_guard 2 "make deploy on base" "make deploy NETWORK=base"
bash_guard 2 "a shell deploy script for mainnet" "bash script/deploy.sh mainnet"
bash_guard 2 "reading .env" "cat .env"
bash_guard 2 "printing a key variable" 'echo $PRIVATE_KEY'
bash_guard 2 "a prefixed key variable" "export DEPLOYER_PRIVATE_KEY=0xabc"
bash_guard 2 "keys in the plural" "forge script script/Deploy.s.sol --rpc-url https://sepolia.base.org --broadcast --private-keys 0xabc"
bash_guard 2 "a keystore password on the command line" "cast send 0x1111111111111111111111111111111111111111 --rpc-url https://sepolia.base.org --account deployer --password hunter2"
bash_guard 2 "a password in the environment" "ETH_PASSWORD=hunter2 forge script script/Deploy.s.sol --rpc-url https://sepolia.base.org --broadcast --account deployer"
bash_guard 2 "an EIP-7702 authorization signed" "cast wallet sign-auth 0x1111111111111111111111111111111111111111 --account deployer"
bash_guard 0 "a hardhat deploy to Base Sepolia" "npx hardhat run scripts/deploy.ts --network base-sepolia"
bash_guard 0 "a broadcast to Base Sepolia by chain name" "forge script script/Deploy.s.sol --rpc-url https://sepolia.base.org --chain base-sepolia --broadcast --account deployer"
bash_guard 0 "fork tests against mainnet state" "FORK_URL=https://mainnet.base.org pnpm run test:fork"
bash_guard 0 "a script simulated on a mainnet fork" 'forge script script/Deploy.s.sol --fork-url https://mainnet.base.org --sig "run()"'
bash_guard 0 "the dry run C-3 asks for" 'forge create src/Kettle.sol:Kettle --rpc-url $RPC_URL --account deployer'
bash_guard 0 "the snapshot devnet on this machine" "forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 --chain 8453 --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
bash_guard 0 "a commit message that names a key flag" 'git commit -m "never --private-key, use a keystore"'
bash_guard 0 "reading the example env" "cat .env.example"
bash_guard 0 "an ERC-20 balance on mainnet" "cast erc20 balance 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 0x1111111111111111111111111111111111111111 --rpc-url https://mainnet.base.org"
# A wallet tool that sends or signs is held like a command; one that reads runs. Claude Code itself refuses a Read of .env.
mcp_guard() { local payload; payload="$(python3 -c 'import json,sys; print(json.dumps({"tool_name":sys.argv[1],"tool_input":{"network":"base-mainnet","to":"0x1"}}))' "$3")"
  OUT="$(printf '%s' "$payload" | $A hook guard 2>&1)"; local got=$?; [ "$got" = "$1" ] && ok || ko "guard: $2 (exit $got, wanted $1): $OUT"; }
mcp_guard 2 "a wallet tool that sends" "mcp__cdp-wallet__send_transaction"
mcp_guard 2 "a wallet tool that signs" "mcp__wallet__sign_typed_data"
mcp_guard 0 "a wallet tool that reads" "mcp__cdp-wallet__get_balance"
mcp_guard 0 "a payments list" "mcp__cdp-wallet__list_payments"
python3 - <<'PY' && ok || ko "Claude Code is told to refuse a Read of .env files and keystores"
import json
d = json.load(open(".claude/settings.json"))["permissions"]["deny"]
assert "Read(./.env)" in d and "Read(~/.foundry/keystores/**)" in d
PY
# The way out the guard gives: a production question in plain words carrying the mainnet deploy passes, the deploy stays held.
MAINNET="cd kettle && KETTLE_CREATOR=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 forge script script/Deploy.s.sol --rpc-url https://mainnet.base.org --broadcast --account deployer"
bash_guard 2 "the mainnet deploy, held" "$MAINNET"
echo "$OUT" | grep -qF -- "--command \"$MAINNET\"" && ok || ko "the refusal carries the whole mainnet command: $OUT"
bash_guard 0 "the production question it suggests passes" "python3 .agency/agency.py ask production \"Put Kettle live on Base mainnet?\" --predict \"Yes\" --choice \"Not now\" --command \"$MAINNET\""
bash_guard 2 "a mainnet deploy hidden in that question by substitution" "python3 .agency/agency.py ask production \"\$($MAINNET)\" --predict Yes"

# The room: a question already answered in a team's rules comes back as "Already written"; one that is not wakes the team.
expect 0 "a written answer comes back first" $A room ask contracts security "Which signer may an agent use for a Sepolia deploy, a private key or a keystore?"
has "Already written" "the room searches the teams' rules first"
has ".claude/skills/" "the hit names the rules file"
expect 3 "an unwritten question wakes the team" $A room ask contracts onchain-data "How many confirmations before Kettle credits a tip in the fan feed?"
has "TO WAKE: onchain-data" "the room names the team to wake"
T="$(echo "$OUT" | sed -n 's/.*(thread \(t[0-9]*\)).*/\1/p')"
expect 0 "wake it" $A room wake "$T" --by contracts
has "You are the onchain-data team" "the wake brief names the team"
has ".claude/skills/onchain-data/RULES.md" "the wake brief points at the team's rules"
expect 2 "an answer without a source is refused" $A room answer "$T" onchain-data "Two blocks"
expect 0 "an answer with its source" $A room answer "$T" onchain-data "Credit after the Tipped event is in a confirmed block; backfill missed blocks." --source "https://docs.base.org/build-on-base/accept-payments/watch-for-payments"
expect 0 "read it" $A room read "$T"
has "onchain-data: Credit after" "the answer is in the thread"

# Installing again keeps everything and adds nothing twice.
echo "- 2026-12-16 (a run): kept. Rules: none" >> .claude/skills/contracts/LOG.md
expect 0 "install again, from the owner's terminal" term python3 "$V/install.py" .
has "= .claude/skills/contracts/LOG.md (kept" "a team's log is kept"
has "Base lines already there" "the config is not changed twice"
grep -q "a run" .claude/skills/contracts/LOG.md && ok || ko "the team's log survives a reinstall"
[ "$(grep -c '^## Agency for Base' .claude/agents/chief-of-staff.md)" = 1 ] && ok || ko "the Base section is added once"
[ "$(python3 -c 'import json; print(len(json.load(open(".agency/config.json"))["release_commands"]))')" = 5 ] && ok || ko "release commands not duplicated"
expect 2 "an agent does not reinstall over an installed copy" agent python3 "$V/install.py" .

# Disk 01 Base: the same folder inserted as a disk, data only (install.py and the other root files are ignored, never
# run), gives the same teams, rules, memory, reserved domains, wordings, deny rules and chief of staff as install.py.
cd "$TMP" && git init -q -b main kettle-disk && cd kettle-disk || exit 1
python3 "$HERE/agency.py" init . --owner "Ines" >/dev/null
expect 0 "the Base disk, dry run" $A disk insert "$V"
has "Disk 01 Base (domain disk" "the dry run names Disk 01 Base"
for t in $TEAMS; do has "+ .claude/agents/$t.md" "the dry run lists the $t team"; done
for f in install.py README.md config.json variant.json e2e.sh e2e_digest.py e2e_guarded.sh briefs/ example/ runs/; do
  has "  - $f" "the dry run lists $f as ignored"
done
has "reserved domains mainnet, keys, funds, upgrades, tokens" "the dry run lists the Base reserved domains"
[ ! -e .claude/agents/product.md ] && [ ! -e .agency/disks ] && ok || ko "the Base disk dry run writes nothing"
expect 2 "an agent's shell does not insert the Base disk" agent $A disk insert "$V" --yes
expect 0 "the Base disk, inserted from the owner's terminal" term $A disk insert "$V" --yes
python3 - "$TMP/kettle" <<'PY' && ok || ko "the Base disk gives what install.py gives"
import json, os, sys
other = sys.argv[1]
def cfg(root):
    return json.load(open(os.path.join(root, ".agency/config.json")))
a, b = cfg(other), cfg(".")
for key in ("reserved_domains", "reserved_wordings", "release_commands", "release_tools"):
    assert a[key] == b[key], key
deny = lambda root: json.load(open(os.path.join(root, ".claude/settings.json")))["permissions"]["deny"]
assert deny(other) == deny("."), "deny rules"
def files(root):
    out = {}
    for d in (".claude/agents", ".claude/skills", ".claude/memory"):
        for dirpath, _, names in os.walk(os.path.join(root, d)):
            for n in names:
                p = os.path.join(dirpath, n)
                out[os.path.relpath(p, root)] = open(p, encoding="utf-8").read()
    return out
fa, fb = files(other), files(".")
assert sorted(fa) == sorted(fb), set(fa) ^ set(fb)
changed = [p for p in fa if fa[p] != fb[p] and p != ".claude/skills/contracts/LOG.md"]  # the run logged above
assert not changed, changed
PY
[ "$(grep -c '^## Agency for Base' .claude/agents/chief-of-staff.md)" = 1 ] && ok || ko "the disk adds the Base section to the chief of staff once"
[ ! -e .agency/variant.json ] && [ ! -e install.py ] && ok || ko "the disk copies no root file of the variant"


# A repository that carries a symbolic link (a clone can) is never written through: the installer refuses.
cd "$TMP" && git init -q -b main linked && cd linked && mkdir -p "$TMP/elsewhere" .claude && ln -s "$TMP/elsewhere" .claude/memory
expect 2 "install refuses a folder behind a symbolic link" python3 "$V/install.py" --owner "Ines" .
has "symbolic link" "the refusal says why"
[ -z "$(ls -A "$TMP/elsewhere")" ] && ok || ko "nothing written where the link points"

echo "$PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
