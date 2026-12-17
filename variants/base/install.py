#!/usr/bin/env python3
"""Install Agency for Base into a product's git repository.

    python3 ~/.agency/variants/base/install.py --owner "<name>" [<folder>]

1. Runs the base installer (`agency.py init`), unchanged: the brain, the ledgers, the charter, the hooks, the guard.
2. Adds the variant's teams: an agent, a RULES.md, a LOG.md and a memory for each, never overwriting a file that exists.
3. Adds to `.agency/config.json` the reserved domains, release commands and reserved wordings of Base work. It only
   adds: nothing the base reserves is removed, and a line already there is kept once.
4. Appends the Base section to the chief of staff, once.

Run it again to upgrade, from your own terminal. Standard library only, no network call.
"""
import datetime
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.normpath(os.path.join(HERE, "..", ".."))
MARK = "<!-- agency-for-base -->"


def read(path):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except OSError:
        return ""


DENY = ["Read(./.env)", "Read(./.env.local)", "Read(./.env.production)", "Read(**/.env)", "Read(~/.foundry/keystores/**)"]


class Refused(Exception):
    pass


def inside(root, path):
    """`path` when it is in the project and reached through no symbolic link (a cloned repository can carry one that
    points anywhere on the computer); otherwise Refused."""
    top = os.path.realpath(root)
    rel = os.path.relpath(os.path.abspath(path), os.path.abspath(root))
    parts = rel.split(os.sep)
    if os.path.isabs(rel) or ".." in parts:
        raise Refused("Refused: %s is outside the project. Nothing more written." % path)
    at = top
    for part in parts:
        at = os.path.join(at, part)
        if os.path.islink(at):
            raise Refused("Refused: %s goes through a symbolic link; Agency writes nothing through one. Nothing more "
                          "written." % rel)
    if os.path.commonpath([os.path.realpath(at), top]) != top:
        raise Refused("Refused: %s resolves outside the project. Nothing more written." % rel)
    return at


def write(root, path, text):
    path = inside(root, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    inside(root, path)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | getattr(os, "O_NOFOLLOW", 0), 0o644)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)


def merged(cfg, extra):
    """The project's config with the variant's lines added, never one removed."""
    out = dict(cfg)
    for key in ("reserved_domains", "release_commands", "release_tools"):
        have = [x for x in out.get(key) or [] if isinstance(x, str)]
        out[key] = have + [x for x in extra.get(key, []) if x not in have]
    have = [w for w in out.get("reserved_wordings") or [] if isinstance(w, dict)]
    seen = {(w.get("domain"), w.get("pattern")) for w in have}
    out["reserved_wordings"] = have + [w for w in extra.get("reserved_wordings", [])
                                       if (w["domain"], w["pattern"]) not in seen]
    return out


def main(argv):
    owner, target, i = "", ".", 0
    while i < len(argv):
        if argv[i] == "--owner" and i + 1 < len(argv):
            owner, i = argv[i + 1], i + 2
        elif argv[i] in ("-h", "--help"):
            print(__doc__.strip())
            return 0
        else:
            target, i = argv[i], i + 1
    init = [sys.executable, os.path.join(BASE, "agency.py"), "init", target] + (["--owner", owner] if owner else [])
    got = subprocess.run(init)
    if got.returncode != 0:
        return got.returncode
    root = subprocess.run(["git", "-C", target, "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip()
    cfg_path = os.path.join(root, ".agency", "config.json")
    cfg = json.loads(read(cfg_path) or "{}")
    owner = owner or cfg.get("owner") or "the owner"
    day = os.environ.get("AGENCY_TODAY") or datetime.date.today().isoformat()

    print("\nAgency for Base (independent variant, not made or endorsed by Base or Coinbase):")
    tpl = os.path.join(HERE, "template")
    try:
        # Every destination is checked before the first is written.
        for dirpath, _, files in os.walk(tpl):
            for name in files:
                inside(root, os.path.join(root, os.path.relpath(os.path.join(dirpath, name), tpl)))
        for rel in (".agency/config.json", ".claude/settings.json", ".claude/agents/chief-of-staff.md",
                    ".agency/variant.json"):
            inside(root, os.path.join(root, rel))
    except Refused as e:
        print(e, file=sys.stderr)
        return 2
    for dirpath, _, files in os.walk(tpl):
        for name in sorted(files):
            src = os.path.join(dirpath, name)
            rel = os.path.relpath(src, tpl)
            dst = os.path.join(root, rel)
            if os.path.exists(dst):
                print("  = %s (kept, already there)" % rel)
                continue
            write(root, dst, read(src).replace("{{OWNER}}", owner).replace("{{TODAY}}", day))
            print("  + %s" % rel)

    extra = json.loads(read(os.path.join(HERE, "config.json")))
    new = merged(cfg, extra)
    if new != cfg:
        write(root, cfg_path, json.dumps(new, indent=2, ensure_ascii=False) + "\n")
        print("  + .agency/config.json: reserved %s; %d release commands; %d wallet tools held; %d reserved wordings"
              % (", ".join(extra["reserved_domains"]), len(extra["release_commands"]), len(extra["release_tools"]),
                 len(extra["reserved_wordings"])))
    else:
        print("  = .agency/config.json (Base lines already there)")

    # Claude Code's own deny rules: no Read tool call on .env files or Foundry keystores (the guard reads shell commands).
    sp = os.path.join(root, ".claude", "settings.json")
    st = json.loads(read(sp) or "{}")
    perms = st.setdefault("permissions", {})
    deny = perms.setdefault("deny", [])
    add = [r for r in DENY if r not in deny]
    if add:
        deny.extend(add)
        write(root, sp, json.dumps(st, indent=2) + "\n")
        print("  + .claude/settings.json: no reading of %s" % ", ".join(add))

    chief = os.path.join(root, ".claude", "agents", "chief-of-staff.md")
    text = read(chief)
    if text and MARK not in text:
        add = read(os.path.join(HERE, "chief-of-staff.addendum.md")).replace("{{OWNER}}", owner)
        write(root, chief, text.rstrip("\n") + "\n\n" + MARK + "\n" + add)
        print("  + .claude/agents/chief-of-staff.md: the Base section")

    card = json.loads(read(os.path.join(HERE, "variant.json")))
    write(root, os.path.join(root, ".agency", "variant.json"),
          json.dumps({"name": card["name"], "version": card["version"], "base_version": card["base_version"],
                      "installed": day}, indent=2) + "\n")
    print("  + .agency/variant.json (which variant, which version)")
    print("\nNext:\n"
          "  1. Three of your rules, in your own words: python3 .agency/agency.py brain add rule \"...\" \"...\"\n"
          "  2. Let the teams read the Base docs live (optional): claude mcp add --transport http base-docs https://docs.base.org/mcp\n"
          "  3. Commit: git add .agency .claude .gitattributes && git commit -m \"Agency for Base\"\n"
          "  4. Check: python3 .agency/agency.py doctor, then open Claude Code in this folder.\n"
          "Sepolia first. Mainnet deploys, transactions, keys, funds, upgrades and tokens stay with %s." % owner)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
