#!/usr/bin/env python3
"""List the variants of Agency: the forks of a repository and the repositories tagged `agency-variant`.

    python3 tools/variants.py --repo OWNER/NAME [--out site/variants.json] [--max 300]

Reads the GitHub REST API (a token in GITHUB_TOKEN or GH_TOKEN raises the rate limit; none is needed for a public
repository). For each candidate it reads `variant.json` on its default branch and how many commits it carries that the
base does not. A fork that changes nothing and declares nothing is only counted. Standard library only.

Everything read from another repository is data written by someone else: it is cut to length, stripped of control
characters, and its links are kept only when they are https. The page shows it as text, never as HTML.
"""
import argparse
import base64
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

API = "https://api.github.com"
TOPIC = "agency-variant"
LIMITS = {"name": 40, "tagline": 140, "author": 40, "change": 140}


def get(path, token):
    req = urllib.request.Request(API + path, headers={"Accept": "application/vnd.github+json", "User-Agent": "agency-variants"})
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        if e.code in (404, 409, 422, 451):
            return None
        raise


def clean(value, limit):
    if not isinstance(value, str):
        return ""
    value = re.sub(r"[\x00-\x1f\x7f]+", " ", value).strip()
    return value[:limit].rstrip()


def https(url):
    url = clean(url, 200)
    return url if url.startswith("https://") and " " not in url else ""


def declared(full, branch, token):
    data = get("/repos/%s/contents/variant.json?ref=%s" % (full, urllib.parse.quote(branch)), token)
    if not data or data.get("encoding") != "base64":
        return None
    try:
        card = json.loads(base64.b64decode(data.get("content", "")).decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return None
    return card if isinstance(card, dict) else None


def scan(repo, token, max_forks):
    base = get("/repos/" + repo, token)
    if not base:
        sys.exit("Repository not found or not readable: " + repo)
    branch = base["default_branch"]
    candidates, page = {}, 1
    while len(candidates) < max_forks:
        forks = get("/repos/%s/forks?per_page=100&sort=newest&page=%d" % (repo, page), token) or []
        for f in forks:
            candidates[f["full_name"]] = (f, True)
        if len(forks) < 100:
            break
        page += 1
    found = get("/search/repositories?q=%s&per_page=100" % urllib.parse.quote("topic:" + TOPIC), token) or {}
    for f in found.get("items", []):
        if f["full_name"] != repo:
            candidates.setdefault(f["full_name"], (f, False))

    variants, forks_total = [], sum(1 for _, fork in candidates.values() if fork)
    for full, (f, is_fork) in list(candidates.items())[:max_forks]:
        owner = f["owner"]["login"]
        ahead = behind = None
        cmp = get("/repos/%s/compare/%s...%s:%s" % (repo, branch, owner, urllib.parse.quote(f["default_branch"])), token)
        if cmp:
            ahead, behind = cmp.get("ahead_by"), cmp.get("behind_by")
        card = declared(full, f["default_branch"], token) or {}
        own_card = card.get("kind") == "variant"
        topics = f.get("topics") or []
        if not own_card and not (ahead and TOPIC in topics) and not (not is_fork and TOPIC in topics):
            continue
        variants.append({
            "name": clean(card.get("name"), LIMITS["name"]) or f["name"],
            "tagline": clean(card.get("tagline"), LIMITS["tagline"]) or clean(f.get("description"), LIMITS["tagline"]),
            "author": clean(card.get("author"), LIMITS["author"]) or owner,
            "repo": full,
            "url": "https://github.com/" + full,
            "homepage": https(card.get("homepage") or f.get("homepage") or ""),
            "changes": [clean(c, LIMITS["change"]) for c in (card.get("changes") or [])[:5] if clean(c, LIMITS["change"])],
            "keeps_guardrails": card.get("keeps_guardrails") is True,
            "declared": own_card,
            "fork": is_fork,
            "stars": f.get("stargazers_count", 0),
            "ahead": ahead,
            "behind": behind,
            "pushed": (f.get("pushed_at") or "")[:10],
        })
    variants.sort(key=lambda v: (-(v["stars"] or 0), -(v["ahead"] or 0), v["pushed"]), reverse=False)
    own = declared(repo, branch, token) or {}
    return {
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "base": {
            "name": clean(own.get("name"), LIMITS["name"]) or base["name"],
            "tagline": clean(own.get("tagline"), LIMITS["tagline"]),
            "repo": repo,
            "url": base["html_url"],
            "stars": base.get("stargazers_count", 0),
            "version": clean(own.get("base_version"), 20),
        },
        "forks_total": forks_total,
        "variants": variants,
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--repo", required=True)
    ap.add_argument("--out", default="site/variants.json")
    ap.add_argument("--max", type=int, default=300)
    a = ap.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9-]+/[A-Za-z0-9._-]+", a.repo):
        sys.exit("--repo must be OWNER/NAME")
    data = scan(a.repo, os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN"), max(1, a.max))
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if a.out == "-":
        sys.stdout.write(text)
    else:
        with open(a.out, "w", encoding="utf-8") as fh:
            fh.write(text)
        print("%d variants listed, %d forks in all: %s" % (len(data["variants"]), data["forks_total"], a.out))


if __name__ == "__main__":
    main()
