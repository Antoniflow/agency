"""Offline test of tools/variants.py: GitHub's answers are faked, nothing goes on the network."""
import base64, json, os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))
import variants  # noqa: E402

def card(d):
    return {"encoding": "base64", "content": base64.b64encode(json.dumps(d).encode()).decode()}

def fork(name, owner, stars=0, topics=None, is_fork=True):
    return {"full_name": owner + "/" + name, "name": name, "owner": {"login": owner}, "default_branch": "main",
            "stargazers_count": stars, "topics": topics or [], "pushed_at": "2026-12-10T00:00:00Z", "description": "", "homepage": ""}

ANSWERS = {
    "/repos/me/agency": {"name": "agency", "default_branch": "main", "html_url": "https://github.com/me/agency", "stargazers_count": 9},
    "/repos/me/agency/forks?per_page=100&sort=newest&page=1": [fork("agency", "ana", 4), fork("agency", "bo"), fork("agency", "cy", 1, ["agency-variant"])],
    "/search/repositories?q=topic%3Aagency-variant&per_page=100": {"items": [fork("agency", "cy", 1, ["agency-variant"]), fork("solo-ops", "dee", 2, ["agency-variant"], False)]},
    "/repos/me/agency/compare/main...ana:main": {"ahead_by": 12, "behind_by": 3},
    "/repos/me/agency/compare/main...bo:main": {"ahead_by": 0, "behind_by": 5},
    "/repos/me/agency/compare/main...cy:main": {"ahead_by": 2, "behind_by": 0},
    "/repos/ana/agency/contents/variant.json?ref=main": card({"kind": "variant", "name": "Agency for agencies\x07", "tagline": "x" * 300,
        "author": "Ana", "changes": ["Client approvals", "", "<b>bold</b>"], "homepage": "javascript:alert(1)", "keeps_guardrails": True}),
    "/repos/me/agency/contents/variant.json?ref=main": card({"kind": "base", "name": "Agency", "base_version": "0.1.0"}),
}

class Scan(unittest.TestCase):
    def test_lists_declared_and_tagged_forks_only(self):
        variants.get = lambda path, token: ANSWERS.get(path)
        data = variants.scan("me/agency", None, 300)
        by = {v["repo"]: v for v in data["variants"]}
        self.assertEqual(data["forks_total"], 3)
        self.assertEqual(sorted(by), ["ana/agency", "cy/agency", "dee/solo-ops"])  # bo changed nothing, declared nothing
        a = by["ana/agency"]
        self.assertEqual(a["name"], "Agency for agencies")          # control character stripped
        self.assertEqual(len(a["tagline"]), 140)                     # cut to length
        self.assertEqual(a["homepage"], "")                          # only https links survive
        self.assertEqual(a["changes"], ["Client approvals", "<b>bold</b>"])  # kept as text, shown as text
        self.assertEqual((a["ahead"], a["behind"], a["declared"]), (12, 3, True))
        self.assertFalse(by["dee/solo-ops"]["fork"])
        self.assertEqual(data["variants"][0]["repo"], "ana/agency")  # most stars first
        self.assertEqual(data["base"]["version"], "0.1.0")

if __name__ == "__main__":
    unittest.main()
