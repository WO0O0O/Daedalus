#!/usr/bin/env bash
# Secrets check for git and for runtimes without tool hooks.
#
#   bash core/hooks/git-secrets-check.sh me         scan me/ (used before the first push of a private backup)
#   bash core/hooks/git-secrets-check.sh staged     scan files staged for commit (use as a pre-commit hook)
#   bash core/hooks/git-secrets-check.sh pre-push   warn about secrets in me/ and in tracked files; blocks the push
#   bash core/hooks/git-secrets-check.sh all        scan the whole working tree
#
# Exit 0 clean, 1 findings, 2 setup or usage error. Uses core/hooks/secrets-guard.py for the patterns.
# Call it with `bash` (not through the exec bit) so it also works after a copy that drops file modes.
set -u
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
GUARD="$ROOT/core/hooks/secrets-guard.py"
mode="${1:-me}"
cd "$ROOT" || exit 2
command -v python3 >/dev/null 2>&1 || { echo "git-secrets-check: python3 not found" >&2; exit 2; }

# Scan the files named in a NUL-separated list file. An empty list is clean: never fall back to scanning ".".
scan_list() {
  [ -s "$1" ] || { echo "no files to scan"; return 0; }
  local rc=0
  xargs -0 python3 "$GUARD" --scan < "$1" || rc=1
  return "$rc"
}

list="$(mktemp "${TMPDIR:-/tmp}/daedalus-files.XXXXXX")" || exit 2
trap 'rm -f "$list"' EXIT

case "$mode" in
  me)
    [ -d me ] || { echo "no me/ folder; nothing to scan"; exit 0; }
    python3 "$GUARD" --scan me ;;
  staged)
    # Scan the staged blobs (what will be committed), not the working-tree files.
    stage_dir="$(mktemp -d "${TMPDIR:-/tmp}/daedalus-staged.XXXXXX")" || exit 2
    trap 'rm -f "$list"; rm -rf "$stage_dir"' EXIT
    git diff --cached --name-only --diff-filter=ACM -z | while IFS= read -r -d '' f; do
      mkdir -p "$stage_dir/$(dirname "$f")" && git show ":$f" > "$stage_dir/$f" && printf '%s\0' "$stage_dir/$f"
    done > "$list"
    [ -s "$list" ] || { echo "nothing staged"; exit 0; }
    scan_list "$list" ;;
  pre-push)
    status=0
    if [ -d me ]; then python3 "$GUARD" --scan me || status=1; fi
    git ls-files -z > "$list"
    scan_list "$list" || status=1
    if [ "$status" -ne 0 ]; then
      echo "pre-push: BLOCKED. Secret-like text found. Remove it, or push with --no-verify only if you checked it is a false positive." >&2
    fi
    exit "$status" ;;
  all)
    python3 "$GUARD" --scan . ;;
  *)
    echo "usage: bash core/hooks/git-secrets-check.sh me|staged|pre-push|all" >&2; exit 2 ;;
esac
