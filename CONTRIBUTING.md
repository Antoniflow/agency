# Contributing

Agency is meant to be forked. This repository is the base. You can fork it, change what it does and give your version a name; the base lists every version that declares itself, and changes that help every version can come back to the base. There are three ways to contribute:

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

### Build your own pane on the base's mod

A mod of your own, with its own screens and data, can still stand on the base's mod: copy `mod/hooks/base/` whole into it and import from the copy. That folder knows where the session is now, which project a folder belongs to (the main checkout, the same from every work folder), the pane's title for it, and how a pane follows a session that moves; it imports nothing but the engine. Never edit the copy: a fix to it is made here, with its test in `mod/tests/`, then copied again, so it is written once for every pane.

## 2. Write a diskette

A diskette is borrowed taste: it gives a fresh Agency an angle from its first session. It holds know-how for one field (a domain diskette, like Diskette 01 Base in `variants/base/`), the way one founder works (a founder diskette), or one person's taste in a craft, such as a product manager's, a product designer's or an art director's (a craft diskette). It is data, never code: markdown and JSON only, so inserting someone else's diskette runs nothing.

```
my-disk/
  disk.json                      the manifest
  brain.md                       borrowed brain lines, dated, in the author's words
  chief-of-staff.addendum.md     optional, added once to the chief of staff
  README.md                      for people; never copied
  template/.claude/agents/<team>.md
  template/.claude/skills/<team>/RULES.md and LOG.md
  template/.claude/memory/<name>.md
```

`disk.json`:

```json
{
  "kind": "disk",
  "id": "ops",
  "name": "Ops",
  "type": "domain",
  "tagline": "Three teams for running a small SaaS: support, billing questions, incidents.",
  "author": "your name or handle",
  "version": "0.1.0",
  "base_version": "0.1.0",
  "keeps_guardrails": true,
  "reserved_domains": ["refunds"]
}
```

`keeps_guardrails` must be `true`. A diskette can only make a project refuse more: it may add reserved domains, reserved wordings, release commands the guard holds and files Claude Code may not read, never remove one. Anything in `template/` other than the files above (a script, a `SKILL.md`, a settings file, a hook in an agent's front matter) refuses the whole disk.

To start from your own project: `python3 .agency/agency.py disk export ../my-disk --id my-disk --name "My Disk" --type founder` (or `--type craft`, or `--type domain`). It prints the whole diskette first and writes nothing until you add `--yes`. It drops lines with a secret, a token, personal data or a personal tag, and replaces e-mail addresses and home folders. Read every line before you share it.

To try it: `python3 .agency/agency.py disk insert ../my-disk` shows what it would add; `--yes`, typed in your own terminal, adds it. `disk list` and `disk eject <id>` complete the set. Its brain lines stay apart, in `.agency/disks/<id>/brain.md`: they rank after the project owner's own lines and never count as their answers.

To share it: put the folder in a git repository of yours and add the topic `agency-disk`. A repository can hold one diskette at its root or several under `disks/<id>/`. `tools/variants.py` finds the ones that declare `"kind": "disk"` and `"keeps_guardrails": true`. There is no upload: whoever wants your diskette clones it with git and inserts it from their own folder.

## 3. Improve the base

A change that would help every variant belongs in the base. Not sure yet? Ask, request or share in [the forum on the Improve page](https://agency-framework.vercel.app/improve#community) first. The whole path is on [the Improve page](https://agency-framework.vercel.app/improve):

1. **Propose.** Open a [Proposal issue](https://github.com/Antoniflow/agency/issues/new?template=proposal.yml): what goes wrong, who it hurts, the steps that make it happen on a sample project, and the branch or diskette to try. Issues are public: never paste your brain, your queue or details of your product.
2. **Try.** Anyone tries a proposal in a copy of their project, never in the real one: `git clone your-product ~/trial`, read the branch's change against `main`, then run its `agency.py init` in the copy, in your own terminal. To step back, delete the copy.
3. **Prove.** A trial report on the issue names the commit, how many days, kept or removed, and why. A report that something broke counts when it names the commit and the steps to see it.
4. **Default.** The maintainer sorts each proposal into one of two tracks:
   - **a fix** (a bug, or a guard that lets through what it should stop) comes with a test that fails before and passes after;
   - **a change of behaviour**, and anything that touches the guard, the hooks, the install or the brain's format, also needs three people other than its author to have tried it for at least a week and kept it, with no breakage someone can reproduce. Until enough people try proposals, the maintainer can merge one with the reason written in its pull request.

Then open a pull request against `main`:

- one change per pull request, with what it improves and how you checked it;
- `bash tests/test.sh` and `python3 tests/variants_test.py` pass;
- `agency.py` stays one file, standard library only, Python 3.8 or later;
- no secret, no personal data, no real person's brain in examples: examples are fictional and say so;
- no em dash or en dash in visible text;
- the charter (`template/.agency/CHARTER.md`) is not weakened. A change to a guardrail comes with its reason and is decided by the maintainer.

If the idea was first tried in a variant, link that variant and say what it measured.

## What the project page shows

The page lists the base first, then the variants, most starred first. Being listed is not an endorsement. A variant can ask to be removed, and one that misleads (it claims to be the base, or says it keeps the guardrails when it does not) is removed by the maintainer.
