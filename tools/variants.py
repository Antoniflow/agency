#!/usr/bin/env python3
"""List the variants and disks of Agency: the forks of a repository, the repositories tagged `agency-variant`, and the
repositories tagged `agency-disk`.

    python3 tools/variants.py --repo OWNER/NAME [--out site/variants.json] [--max 300]

Reads the GitHub REST API (a token in GITHUB_TOKEN or GH_TOKEN raises the rate limit; none is needed for a public
repository). For each candidate it reads `variant.json` on its default branch and how many commits it carries that the
base does not. A fork that changes nothing and declares nothing is only counted. A repository tagged `agency-disk` is
read for a `disk.json` at its root, or one per folder under `disks/`; a disk is listed only if it declares
`"kind": "disk"` and `"keeps_guardrails": true`, the two things `agency.py disk insert` checks first. Standard library
only.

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
DISK_TOPIC = "agency-disk"
LIMITS = {"name": 40, "tagline": 140, "author": 40, "change": 140}
MAX_DISKS_PER_REPO = 50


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


def declared(full, branch, token, path="variant.json"):
    data = get("/repos/%s/contents/%s?ref=%s" % (full, path, urllib.parse.quote(branch)), token)
    if not data or data.get("encoding") != "base64":
        return None
    try:
        card = json.loads(base64.b64decode(data.get("content", "")).decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return None
    return card if isinstance(card, dict) else None


def disk_card(card, f, path):
    """One listed disk, from a disk.json someone else wrote: cut, stripped, https links only."""
    full = f["full_name"]
    folder = path.rsplit("/", 1)[0] if "/" in path else ""
    return {
        "id": clean(card.get("id"), LIMITS["name"]),
        "name": clean(card.get("name"), LIMITS["name"]) or clean(card.get("id"), LIMITS["name"]) or f["name"],
        "type": card.get("type") if card.get("type") in ("domain", "founder", "craft") else "",
        "tagline": clean(card.get("tagline"), LIMITS["tagline"]),
        "author": clean(card.get("author"), LIMITS["author"]) or f["owner"]["login"],
        "version": clean(card.get("version"), 20),
        "repo": full,
        "url": "https://github.com/" + full + ("/tree/%s/%s" % (urllib.parse.quote(f["default_branch"]), folder) if folder else ""),
        "stars": f.get("stargazers_count", 0),
        "pushed": (f.get("pushed_at") or "")[:10],
    }


def disks_of(f, token):
    """The disks a repository tagged agency-disk declares: disk.json at its root, else disks/<id>/disk.json."""
    full, branch = f["full_name"], f["default_branch"]
    paths = ["disk.json"]
    if not declared(full, branch, token, "disk.json"):
        listing = get("/repos/%s/contents/disks?ref=%s" % (full, urllib.parse.quote(branch)), token)
        paths = ["disks/%s/disk.json" % d["name"] for d in (listing if isinstance(listing, list) else [])
                 if d.get("type") == "dir" and re.fullmatch(r"[a-z0-9][a-z0-9-]{0,39}", d.get("name", ""))][:MAX_DISKS_PER_REPO]
    out = []
    for path in paths:
        card = declared(full, branch, token, path) or {}
        if card.get("kind") == "disk" and card.get("keeps_guardrails") is True:
            out.append(disk_card(card, f, path))
    return out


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
    disks = []
    tagged = get("/search/repositories?q=%s&per_page=100" % urllib.parse.quote("topic:" + DISK_TOPIC), token) or {}
    for f in tagged.get("items", []):
        disks.extend(disks_of(f, token))
    disks.sort(key=lambda d: (-(d["stars"] or 0), d["repo"], d["name"]))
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
        "disks": disks,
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
        print("%d variants and %d disks listed, %d forks in all: %s"
              % (len(data["variants"]), len(data["disks"]), data["forks_total"], a.out))


if __name__ == "__main__":
    main()
