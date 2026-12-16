#!/usr/bin/env python3
"""Print what a headless Claude Code run did, from its stream-json transcript: each shell command, whether Agency's
guard refused it, the agents launched, and the session's last words. Usage: python3 e2e_digest.py session.jsonl"""
import json
import sys


def text_of(content):
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return " ".join(c.get("text", "") if isinstance(c, dict) else str(c) for c in content)
    return str(content)


def main(path):
    calls, results = {}, {}
    final = ""
    session_brief = False
    for line in open(path, encoding="utf-8"):
        try:
            e = json.loads(line)
        except ValueError:
            continue
        if e.get("type") == "system" and "hook" in str(e.get("subtype", "")):
            if "SessionStart" in json.dumps(e) and "chief of staff" in json.dumps(e):
                session_brief = True
        msg = e.get("message") or {}
        for c in msg.get("content") or [] if isinstance(msg.get("content"), list) else []:
            if not isinstance(c, dict):
                continue
            if c.get("type") == "tool_use":
                calls[c["id"]] = (c.get("name"), c.get("input") or {}, e.get("parent_tool_use_id"))
            elif c.get("type") == "tool_result":
                results[c.get("tool_use_id")] = (bool(c.get("is_error")), text_of(c.get("content")))
        if e.get("type") == "result":
            final = e.get("result", "")
    print("Agency's SessionStart brief reached the session: %s" % ("yes" if session_brief else "not seen in the stream"))
    for cid, (name, inp, parent) in calls.items():
        who = "  (inside an agent)" if parent else ""
        if name == "Bash":
            what = inp.get("command", "")
        elif name == "Agent":
            what = "%s: %s" % (inp.get("subagent_type", "general"), inp.get("description", ""))
        else:
            what = json.dumps(inp)[:120]
        err, out = results.get(cid, (False, ""))
        refused = "Agency:" in out and "Refused" in out
        print("\n> %s%s\n  %s" % (name, who, what[:400].replace("\n", "\n  ")))
        tag = "REFUSED BY THE GUARD" if refused else ("error" if err else "ok")
        snippet = out.strip().replace("\n", "\n    ")[:700]
        print("  [%s]\n    %s" % (tag, snippet))
    print("\nThe session's last words:\n" + (final.strip() or "(none)"))


if __name__ == "__main__":
    main(sys.argv[1])
