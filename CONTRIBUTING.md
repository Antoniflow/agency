# Contributing

Agency is meant to be forked. This repository is the base; anyone can make their own version of it, change what it does, give it a name and show it. The base lists every version that declares itself, and the best ideas come back into the base. Two ways to take part:

## 1. Make your own variant

1. Fork this repository on GitHub.
2. Edit `variant.json` at the root:

   ```json
   {
     "name": "Agency for two founders",
     "kind": "variant",
     "tagline": "Two founders, one product: each question goes to the founder who owns its domain.",
     "author": "your name or handle",
     "base": "Antoniflow/agency",
     "base_version": "0.1.0",
     "changes": ["A brain per founder", "Domains owned by one founder or the other"],
     "homepage": "https://your-page.example",
     "keeps_guardrails": true
   }
   ```

   `kind` must be `variant`. `changes` says, in at most five short lines, what your version does that the base does not. `keeps_guardrails` is `true` only if the reserved domains (money, legal, pricing, releases, irreversible) still never unlock in your version.
3. Add the topic `agency-variant` to your repository (the gear next to "About"). A version that is a rewrite rather than a fork is found by this topic too.
4. Change anything else you like. The licence is MIT: keep the `LICENSE` file and its copyright line, add your own.

Once a week the base lists its forks and the repositories tagged `agency-variant`, reads their `variant.json`, and shows them on the project page with their stars, how many changes they carry and when they last moved (`tools/variants.py`, `.github/workflows/variants.yml`). A fork that changes nothing and declares nothing is only counted. What a variant writes in its card is shown as plain text, cut to length; links are kept only when they are https.

To show where your version comes from, you can put this line in your README:

```markdown
Built on [Agency](https://github.com/Antoniflow/agency).
```

### Keep up with the base

```bash
git remote add upstream https://github.com/Antoniflow/agency.git
git fetch upstream
git merge upstream/main      # then run: bash tests/test.sh
```

## 2. Improve the base

A change that would help every variant belongs in the base. Open a pull request against `main`:

- one change per pull request, with what it improves and how you checked it;
- `bash tests/test.sh` and `python3 tests/variants_test.py` pass;
- `agency.py` stays one file, standard library only, Python 3.8 or later;
- no secret, no personal data, no real person's brain in examples: examples are fictional and say so;
- no em dash or en dash in visible text;
- the charter (`template/.agency/CHARTER.md`) is not weakened. A change to a guardrail comes with its reason and is decided by the maintainer.

An idea that first proved itself in a variant is the best kind of proposal: link the variant and say what it measured.

## What the project page shows

The page lists the base first, then the variants, most starred first. Being listed is not an endorsement. A variant can ask to be removed, and one that misleads (it claims to be the base, or says it keeps the guardrails when it does not) is removed by the maintainer.
