"""Start the Daedalus app:  python3 app

Options:  --port N      use this port (default: 8750, or any free one)
          --model NAME  model for the chat (default: the one you last chose in the page)
          --no-open     print the link and do not open the browser
"""
import argparse
import os
import signal
import sys
import tempfile
import webbrowser
from html import escape
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import server  # noqa: E402


def open_page(link):
    """Open the browser through a private file, so the key never shows in the computer's list of running programs."""
    fd, name = tempfile.mkstemp(prefix="daedalus-", suffix=".html")     # only this user can read it
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write('<!doctype html><meta name="referrer" content="no-referrer"><meta http-equiv="refresh" content="0;url=%s"><title>Daedalus</title>' % escape(link))
    webbrowser.open(Path(name).as_uri())
    return name


def main():
    ap = argparse.ArgumentParser(prog="python3 app", description="Daedalus in your browser. Runs on this computer only.")
    ap.add_argument("--port", type=int)
    ap.add_argument("--model")
    ap.add_argument("--no-open", action="store_true")
    a = ap.parse_args()
    app = server.App(model=a.model)
    try:
        web = server.Server(app, a.port if a.port is not None else 8750)
    except OSError:
        if a.port is not None:
            sys.exit("Port %d is in use. Choose another, or leave --port out." % a.port)
        web = server.Server(app)

    def quit_(*_):
        raise KeyboardInterrupt
    for name in ("SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"):      # SIGHUP: the terminal window was closed
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), quit_)
    print("Daedalus is running. Keep this window open.\n\n  %s\n\nThis link is private: it can use your AI tools as you. Press Ctrl+C to stop." % web.link, flush=True)
    page = None if a.no_open else open_page(web.link)
    try:
        web.serve_forever()
    except KeyboardInterrupt:
        try:
            print("\nStopping.", flush=True)
        except OSError:
            pass        # the window has gone
    finally:
        for name in ("SIGTERM", "SIGHUP", "SIGBREAK", "SIGINT"):     # finish cleaning up, even if asked again
            if hasattr(signal, name):
                signal.signal(getattr(signal, name), signal.SIG_IGN)
        web.shut()
        if page and os.path.exists(page):
            os.unlink(page)


if __name__ == "__main__":
    main()
