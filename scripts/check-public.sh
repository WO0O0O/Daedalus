#!/usr/bin/env bash
# Owner leak guard: run before every push of the public template.
#
#   DAEDALUS_MARKERS_FILE=/path/outside/repo/markers.txt bash scripts/check-public.sh
#
# The marker list is the owner's private list of personal strings. It must live OUTSIDE this
# repository so the markers are never published. One marker per line. Blank lines and lines
# starting with # are ignored. A line starting with "w:" matches whole words only.
# Matching is case-insensitive.
#
# Also runs built-in checks that need no marker list: emails, money amounts in Markdown,
# URLs outside an allow-list, absolute home paths, secret-like text, tracked me/ content,
# adapters generated from me/, tracked .env files, tracked file NAMES (markers and emails), and git history.
#
# History is scanned through log metadata only, not by diffing every old blob: author and committer
# names and emails (all refs) must be WO0O0O or a users.noreply.github.com address, and commit
# messages are checked against the markers. A secret that was committed and later deleted is NOT found
# here; start the public repo from a clean history if that could have happened.
#
# Files that are not text (binary) cannot be scanned. Each one is counted (binaries-skipped) and listed as a WARN.
# A file with a text extension (.md, .sh, .py ...) that grep treats as binary is always a finding. With
# DAEDALUS_STRICT=1 a binary file is a finding, so a release cannot ship an unscanned file.
# Messages and annotated-tag text are also checked for emails (Co-authored-by trailers); only
# users.noreply.github.com and noreply@anthropic.com are allowed.
#
# Tracked files that .gitignore excludes, and listed paths that cannot be opened, are findings.
#
# Exit codes: 0 pass, 1 findings, 2 setup error (no markers file, markers file inside the repo,
# or zero files scanned).
# Works with bash 3.2 (macOS) and grep/sed from the base system.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
cd "$ROOT" || exit 2

command -v python3 >/dev/null 2>&1 || { echo "check-public: python3 not found; the secret scan cannot run." >&2; exit 2; }

markers="${DAEDALUS_MARKERS_FILE:-}"
if [ -z "$markers" ]; then
  echo "check-public: DAEDALUS_MARKERS_FILE is not set. Point it at your private marker list (outside this repo)." >&2
  exit 2
fi
if [ ! -r "$markers" ]; then
  echo "check-public: cannot read markers file: $markers" >&2
  exit 2
fi
mdir="$(cd "$(dirname "$markers")" && pwd -P)"
case "$mdir/" in
  "$ROOT"/*)
    echo "check-public: the markers file is inside the repo. Move it outside so it is never published." >&2
    exit 2 ;;
esac

tmp="$(mktemp -d "${TMPDIR:-/tmp}/daedalus-check.XXXXXX")" || exit 2
trap 'rm -rf "$tmp"' EXIT
findings="$tmp/findings"
: > "$findings"
fixed="$tmp/fixed"; words="$tmp/words"; : > "$fixed"; : > "$words"

# Split the marker list.
while IFS= read -r line || [ -n "$line" ]; do
  line="${line%$'\r'}"
  case "$line" in
    ''|'#'*) continue ;;
    w:*) printf '%s\n' "${line#w:}" >> "$words" ;;
    *)   printf '%s\n' "$line" >> "$fixed" ;;
  esac
done < "$markers"
nmarkers=$(( $(wc -l < "$fixed") + $(wc -l < "$words") ))

# File list: tracked plus untracked-not-ignored; else everything but .git.
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  # quotePath=false: by default git prints me/cafe-with-an-accent.md as an escaped, quoted name that no check matches.
  git -c core.quotePath=false ls-files -co --exclude-standard > "$tmp/files" || exit 2
  git -c core.quotePath=false ls-files -d > "$tmp/deleted" || exit 2
  git -c core.quotePath=false ls-files -ci --exclude-standard > "$tmp/tracked-ignored" || exit 2
else
  find . -type f -not -path './.git/*' | sed 's#^\./##' > "$tmp/files"
  : > "$tmp/deleted"; : > "$tmp/tracked-ignored"
fi
# Generated adapter files are checked too (they are copies of core/me).
sort -u "$tmp/files" -o "$tmp/files"

if [ ! -s "$tmp/files" ]; then
  echo "check-public: the file list is empty; nothing to scan. Refusing to pass." >&2
  exit 2
fi
binaries="$tmp/binaries"; : > "$binaries"

ALLOWED_HOSTS='img\.shields\.io|www\.w3\.org|quipu\.wo0\.dev|github\.com|code\.claude\.com|docs\.claude\.com|docs\.anthropic\.com|developers\.openai\.com|opencode\.ai|ollama\.com|antigravity\.google|help\.openai\.com|mermaid\.js\.org|example\.com|localhost|127\.0\.0\.1|python\.org'
nfiles=0

while IFS= read -r f; do
  if [ ! -f "$f" ]; then
    # A tracked file deleted in the working tree is known. Any other listed path we cannot open was not scanned.
    if grep -qxF -- "$f" "$tmp/deleted"; then
      echo "check-public: WARN deleted in the working tree, so not scanned (commit the deletion): $f" >&2
    else
      echo "unscannable-path  $f"
    fi
    continue
  fi
  [ -s "$f" ] || continue                    # empty file: nothing to leak
  if ! grep -qI '' "$f" 2>/dev/null; then    # binary: cannot be scanned, so say so
    echo "$f" >> "$binaries"
    continue
  fi
  nfiles=$((nfiles + 1))
  # Remove the one allowed live URL before matching, so a marker like the owner's domain still works.
  sed -e 's#https://quipu\.wo0\.dev##g' -e 's#quipu\.wo0\.dev##g' "$f" > "$tmp/body"

  # Markers
  if [ -s "$fixed" ]; then
    grep -inoF -f "$fixed" "$tmp/body" 2>/dev/null | sed "s#^#marker  $f:#"
  fi
  if [ -s "$words" ]; then
    grep -inowF -f "$words" "$tmp/body" 2>/dev/null | sed "s#^#marker  $f:#"
  fi
  # Emails (allow noreply and example addresses, and the git SSH remote form)
  grep -inoE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' "$tmp/body" 2>/dev/null \
    | grep -viE '(noreply@|@example\.|git@github\.com)' | sed "s#^#email   $f:#"
  # Money amounts in Markdown
  case "$f" in
    *.md) grep -inoE '(£|\$|€)[0-9][0-9,.]*' "$tmp/body" 2>/dev/null | sed "s#^#money   $f:#" ;;
  esac
  # URLs outside the allow-list (this script holds the allow-list patterns itself)
  if [ "$f" != "scripts/check-public.sh" ]; then
    # The install line is allowed as this one whole address, not as a host.
    sed 's#https://raw\.githubusercontent\.com/WO0O0O/Daedalus/main/install\.sh##g' "$tmp/body" | grep -inoE 'https?://[A-Za-z0-9._-]+' 2>/dev/null \
      | grep -vE "https?://([A-Za-z0-9-]+\.)*(${ALLOWED_HOSTS})\$" | sed "s#^#url     $f:#"
  fi
  # Absolute home paths
  grep -inoE '(/Users|/home)/[A-Za-z0-9._-]+' "$tmp/body" 2>/dev/null | sed "s#^#path    $f:#"
done < "$tmp/files" >> "$findings"

if [ "$nfiles" -eq 0 ]; then
  echo "check-public: zero text files were scanned. Refusing to pass." >&2
  exit 2
fi

# Tracked or unignored me/ content other than the template note
grep -E '^me/' "$tmp/files" | grep -vE '^me/(README\.md|\.gitkeep)$' | sed 's#^#me-file  #' >> "$findings"
# Tracked although .gitignore excludes it: it was forced in, for example a pin made from a personal agent
sed 's#^#tracked-ignored  #' "$tmp/tracked-ignored" >> "$findings"
# Generated adapters made from me/ (a personal override of a template name lands in a tracked file)
grep -E '^\.(claude|agents|codex|opencode)/' "$tmp/files" | while IFS= read -r f; do
  [ -f "$f" ] && grep -qE '^(<!-- |# )GENERATED by scripts/sync-adapters\.py from me/' "$f" && echo "me-adapter  $f"
done >> "$findings"
# .env files
grep -E '(^|/)\.env(\.|$)' "$tmp/files" | grep -vE '\.env\.(example|sample|template)$' | sed 's#^#env-file #' >> "$findings"
# Tracked file names (the path itself can leak a name or an email)
if [ -s "$fixed" ]; then
  grep -inoF -f "$fixed" "$tmp/files" 2>/dev/null | sed 's#^#name-marker  #' >> "$findings"
fi
if [ -s "$words" ]; then
  grep -inowF -f "$words" "$tmp/files" 2>/dev/null | sed 's#^#name-marker  #' >> "$findings"
fi
grep -inoE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' "$tmp/files" 2>/dev/null | sed 's#^#name-email  #' >> "$findings"

# Git history through log metadata (no commits yet is fine)
if git rev-parse --is-inside-work-tree >/dev/null 2>&1 && git rev-parse --verify -q HEAD >/dev/null 2>&1; then
  if ! git log --all --format='%an%x09%ae%n%cn%x09%ce' > "$tmp/idents" 2> "$tmp/log.err"; then
    echo "check-public: git log failed: $(head -n 3 "$tmp/log.err")" >&2
    exit 2
  fi
  sort -u "$tmp/idents" | while IFS="$(printf '\t')" read -r gname gemail; do
    [ -n "$gname$gemail" ] || continue
    [ "$gname" = "WO0O0O" ] || echo "history-name  $gname"
    case "$gemail" in
      *@users.noreply.github.com) ;;
      *) echo "history-email  $gemail" ;;
    esac
  done >> "$findings"
  if ! git log --all --format='%B' > "$tmp/messages" 2> "$tmp/log.err"; then
    echo "check-public: git log failed: $(head -n 3 "$tmp/log.err")" >&2
    exit 2
  fi
  if [ -s "$fixed" ]; then
    grep -inoF -f "$fixed" "$tmp/messages" 2>/dev/null | sed 's#^#history-message-marker  #' >> "$findings"
  fi
  if [ -s "$words" ]; then
    grep -inowF -f "$words" "$tmp/messages" 2>/dev/null | sed 's#^#history-message-marker  #' >> "$findings"
  fi
  # Emails in commit messages (Co-authored-by trailers, sign-offs). Only noreply addresses may appear.
  grep -ioE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' "$tmp/messages" 2>/dev/null \
    | grep -viE '(@users\.noreply\.github\.com$|^noreply@anthropic\.com$)' | sort -u \
    | sed 's#^#history-message-email  #' >> "$findings"
  # Annotated tag taggers and tag messages (lightweight tags have no tagger)
  if ! git for-each-ref --format='%(taggername)%09%(taggeremail)' refs/tags > "$tmp/taggers" 2> "$tmp/log.err"; then
    echo "check-public: git for-each-ref failed: $(head -n 3 "$tmp/log.err")" >&2
    exit 2
  fi
  while IFS="$(printf '\t')" read -r tname temail; do
    [ -n "$tname$temail" ] || continue
    temail="${temail#<}"; temail="${temail%>}"
    [ "$tname" = "WO0O0O" ] || echo "history-tagger-name  $tname"
    case "$temail" in
      *@users.noreply.github.com) ;;
      *) echo "history-tagger-email  $temail" ;;
    esac
  done < "$tmp/taggers" >> "$findings"
  if ! git for-each-ref --format='%(contents)' refs/tags > "$tmp/tagmsgs" 2> "$tmp/log.err"; then
    echo "check-public: git for-each-ref failed: $(head -n 3 "$tmp/log.err")" >&2
    exit 2
  fi
  grep -ioE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' "$tmp/tagmsgs" 2>/dev/null \
    | grep -viE '(@users\.noreply\.github\.com$|^noreply@anthropic\.com$)' | sort -u \
    | sed 's#^#history-tag-message-email  #' >> "$findings"
fi

# Secret-like text. Exit 0 = clean, 1 = findings; anything else (missing file, crash) is a setup error,
# so a broken scan can never be read as a pass.
python3 core/hooks/secrets-guard.py --scan . > "$tmp/scan.out" 2> "$tmp/scan.err"
scan_rc=$?
case "$scan_rc" in
  0|1)
    grep '^secret-like' "$tmp/scan.out" | sed 's#^#secret  #' >> "$findings"
    # exit 1 must always surface as a finding, even if the output format ever changes
    if [ "$scan_rc" -eq 1 ] && ! grep -q '^secret-like' "$tmp/scan.out"; then
      echo "secret  scan exited 1 without detail" >> "$findings"
    fi ;;
  *)
    echo "check-public: the secret scan failed to run (exit $scan_rc):" >&2
    head -n 5 "$tmp/scan.err" >&2
    exit 2 ;;
esac

if [ "$nfiles" -eq 0 ]; then
  echo "check-public: zero text files were scanned. Refusing to pass." >&2
  exit 2
fi
nbin=0
if [ -s "$binaries" ]; then
  while IFS= read -r b; do
    nbin=$((nbin + 1))
    # A file with a text extension that grep treats as binary (NUL bytes, bad encoding) can hide
    # content from the scan. It is always a finding, in every mode.
    case "$b" in
      *.md|*.txt|*.sh|*.py|*.json|*.yml|*.yaml|*.toml|*.js|*.ts|*.html|*.css|*.svg|*.cfg|*.ini|*.csv|*.mdc|.gitignore|*/.gitignore)
        echo "binary-text-file  $b (text extension but not scannable)" >> "$findings" ;;
      *)
        if [ "${DAEDALUS_STRICT:-0}" = "1" ]; then
          echo "binary-file  $b (cannot be scanned)" >> "$findings"
        else
          echo "check-public: WARN binary file not scanned: $b (strict mode fails on it)"
        fi ;;
    esac
  done < "$binaries"
fi
echo "check-public: markers=$nmarkers files-scanned=$nfiles binaries-skipped=$nbin"
count=$(wc -l < "$findings" | tr -d ' ')
if [ "$count" -gt 0 ]; then
  head -n 50 "$findings"
  [ "$count" -gt 50 ] && echo "... $((count - 50)) more"
  echo "check-public: FAIL ($count findings)"
  exit 1
fi
echo "check-public: PASS"
exit 0
