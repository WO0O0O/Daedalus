#!/bin/bash
# Mac: double-click this file to open Daedalus. You can close the window that appears.
cd "$(dirname "$0")" || exit 1
new='import sys; sys.exit(sys.version_info < (3, 8))'
for py in python3 /opt/homebrew/bin/python3 /usr/local/bin/python3; do
  # On a new Mac, /usr/bin/python3 is only a stand-in until Apple's tools are installed.
  if [ "$(command -v "$py")" = /usr/bin/python3 ] && ! xcode-select -p >/dev/null 2>&1; then continue; fi
  if "$py" -c "$new" 2>/dev/null; then
    if "$py" app --background; then echo; echo "Daedalus is open in your browser. You can close this window."; exit 0; fi
    echo; echo "Daedalus did not start. Type this to see why:  $py app"; exit 1
  fi
done
echo; echo "Daedalus needs Python, which is free."
echo "If your Mac offers to install developer tools, choose Install, wait until it has finished, and double-click this file again."
echo "Or get Python from https://www.python.org/downloads/"
xcode-select --install 2>/dev/null
exit 1
