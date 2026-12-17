#!/usr/bin/env bash
# The only way the launch page goes online: the Vercel project agency-framework, public at https://agency-framework.vercel.app.
#   bash tools/ship.sh            a preview of this tree, after the checks
#   bash tools/ship.sh --prod     production, from the pushed main only, after the checks
# site/ must be linked once: (cd site && vercel link --project agency-framework). The link (site/.vercel/project.json)
# names the team and the project, so no deploy names them again; it stays out of git.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
PROD=0
case "${1:-}" in
  --prod) PROD=1 ;;
  "") ;;
  *) echo "ship: usage: bash tools/ship.sh [--prod]" >&2; exit 2 ;;
esac
stop() { echo "ship: $*" >&2; exit 1; }

[ -f site/.vercel/project.json ] || stop "site/ is not linked: (cd site && vercel link --project agency-framework)"
if [ "$PROD" = 1 ]; then
  [ "$(git rev-parse --abbrev-ref HEAD)" = main ] || stop "production ships from main only"
  [ -z "$(git status --porcelain)" ] || stop "the tree has changes that are not committed"
  git fetch -q origin main
  [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || stop "main here is not the pushed main"
fi

echo "ship: checks"
bash tests/test.sh > /dev/null || stop "bash tests/test.sh failed"
bash tests/update_test.sh > /dev/null || stop "bash tests/update_test.sh failed"
bash tests/base_variant_test.sh > /dev/null || stop "bash tests/base_variant_test.sh failed"
python3 tests/variants_test.py > /dev/null || stop "python3 tests/variants_test.py failed"
python3 tests/public_copy.py || stop "a making-of note on a public page"
for f in site/*.html; do
  grep -q $'\xe2\x80\x94\|\xe2\x80\x93' "$f" && stop "a long dash in $f"
done

cd site
if [ "$PROD" = 1 ]; then
  vercel deploy --prod --yes
else
  vercel deploy --yes
fi
