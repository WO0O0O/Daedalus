#!/bin/bash
# Installs Daedalus on a Mac. Paste this line into Terminal:
#
#   curl -fsSL https://raw.githubusercontent.com/WO0O0O/Daedalus/main/install.sh | bash
#
# What it does: downloads the newest release from GitHub into a folder called Daedalus in your home folder,
# adds an icon to Applications and to your Desktop, and opens Daedalus.
# What it does not do: ask for your password, change settings, or touch a Daedalus that is already there.
# To remove it all: put that folder and the two icons in the Bin. Your own work is in the folder's me/ part.

stop() { echo; echo "$1"; [ -z "${2:-}" ] || echo "$2"; exit 1; }

find_python() {
  local new='import sys; sys.exit(sys.version_info < (3, 8))' p
  for p in python3 /opt/homebrew/bin/python3 /usr/local/bin/python3; do
    # On a new Mac, /usr/bin/python3 is only a stand-in until Apple's tools are installed.
    if [ "$(command -v "$p")" = /usr/bin/python3 ] && ! xcode-select -p >/dev/null 2>&1; then continue; fi
    if "$p" -c "$new" 2>/dev/null; then py="$p"; return 0; fi
  done
  return 1
}

download() {
  local site="https://github.com/WO0O0O/Daedalus" tag
  # This address leads to the newest release, so its last part is the version.
  tag="$(curl -fsSL --proto '=https' --max-time 30 -o /dev/null -w '%{url_effective}' "$site/releases/latest")" || stop "GitHub could not be reached, so nothing was installed." "Check your internet connection and paste the line again."
  tag="${tag##*/}"
  [[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || stop "The newest version could not be found, so nothing was installed." "Try again later."
  echo "Downloading Daedalus ${tag#v} ..."
  tmp="$(mktemp -d "$HOME/.daedalus-install-XXXXXX")" || stop "Your home folder cannot be written to, so nothing was installed."
  trap 'rm -rf "${tmp:?}"' EXIT
  mkdir "$tmp/new"
  curl -fsSL --proto '=https' --max-time 300 -o "$tmp/pack.tar.gz" "$site/archive/refs/tags/$tag.tar.gz" \
    && tar -xzf "$tmp/pack.tar.gz" -C "$tmp/new" --strip-components 1 2>/dev/null \
    || stop "The download did not arrive in one piece, so nothing was installed." "Paste the line again."
  [ "$("$py" "$tmp/new/app" --check 2>/dev/null)" = "${tag#v}" ] \
    || stop "Daedalus was downloaded but does not run with the Python on this Mac, so nothing was installed." "Get a new Python from https://www.python.org/downloads/ and paste the line again. If that does not help, tell us: https://github.com/WO0O0O/Daedalus/issues"
  # Only a complete copy gets its real name.
  [ ! -e "$home" ] && mv "$tmp/new" "$home" || stop "The folder $home could not be made, so nothing was installed."
}

icons() {
  local apps app desk="$HOME/Desktop/Daedalus" wrong
  # DAEDALUS_APPS is only for the tests.
  apps="${DAEDALUS_APPS:-$("$py" -c 'import sys; sys.path.insert(0, "app"); import launch; print(launch.place())')}"
  app="$apps/Daedalus.app"
  wrong="$("$py" -c '
import sys
from pathlib import Path
sys.path.insert(0, "app")
import launch
where = Path(sys.argv[1])
app = where / "Daedalus.app"
if (app / "Contents/Resources/folder").exists() and not launch.has_icon(where=where):
    print("Your Applications folder has an icon for another copy of Daedalus. It was left as it is.")
else:
    print(launch.add_icon(where=where, show=False))' "$apps" 2>/dev/null)" || wrong="The icon could not be added. Daedalus works as before."
  if [ -n "$wrong" ]; then
    echo "$wrong"
    echo "To open this copy later, double-click Start Daedalus.command in $home"
    return
  fi
  if [ "$(readlink "$desk" 2>/dev/null)" = "$app" ]; then :
  elif [ -e "$desk" ] || [ -L "$desk" ] || ! ln -s "$app" "$desk" 2>/dev/null; then
    echo "The Desktop icon could not be added. Daedalus is in $apps"
    return
  fi
  echo "Daedalus is on your Desktop and in $apps"
}

main() {
  py="" tmp="" home="$HOME/Daedalus"
  [ "$(uname)" = Darwin ] || stop "This installer is for a Mac." "For Windows and Linux, see https://github.com/WO0O0O/Daedalus#start-the-app"
  [ "$(id -u)" != 0 ] || stop "Please run this without sudo. It needs no password."
  if ! find_python; then
    xcode-select --install 2>/dev/null
    stop "Daedalus needs Python, which is free. Nothing was installed yet." "If your Mac offers to install developer tools, choose Install and wait until it has finished. Then paste the same line again. Or get Python from https://www.python.org/downloads/"
  fi
  if [ -f "$home/app/launch.py" ] && [ -f "$home/core/files.txt" ]; then
    echo "Daedalus is already in $home. Nothing in it was changed."
  elif [ -f "$home/AGENTS.md" ] && [ -f "$home/core/agents/architect.md" ]; then
    stop "There is an older Daedalus in $home, from before the app. It was left as it is." "To keep your team, update that copy: open your AI tool in that folder and ask the Architect to update."
  elif [ -e "$home" ] || [ -L "$home" ]; then
    stop "There is already something else called Daedalus in your home folder, so nothing was installed." "Rename it and paste the line again: $home"
  else
    download
  fi
  cd "$home" || stop "The folder $home could not be opened."
  echo "Adding the icons. If your Mac asks to let Terminal use your Desktop, choose Allow."
  icons
  "$py" app --background </dev/null || stop "Daedalus is installed but did not start. Type this to see why:" "cd \"$home\" && $py app"
  echo; echo "Daedalus is open in your browser. You can close this window."
}

main "$@"      # on the last line, so that half a download does nothing
