"""Start the Daedalus app:  python3 app

Options:  --port N      use this port (default: 8750, or any free one)
          --model NAME  model for the chat (default: the one you last chose in the page)
          --no-open     print the link and do not open the browser
          --background  start it and give this window back. It ends by itself some time after you close the page
"""
import argparse
import os
import signal
import subprocess
import sys
import tempfile
import threading
import time
import webbrowser
from html import escape
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import update  # noqa: E402

if __name__ == "__main__" and not {"--check", "--resume"} & set(sys.argv):
    # A swap that was cut off is put back before anything else of the app is loaded: the other files may not fit together.
    # Then this starts afresh, because this file may be from the other version too.
    HOME = Path(__file__).resolve().parent.parent
    try:
        mended = update.cut_off(HOME) and update.recover(HOME) and not update.cut_off(HOME)
        update.let_go()
    except Exception:       # the normal way below tries again, or says what is wrong
        mended = False
    if mended:
        fresh = subprocess.Popen([sys.executable, str(HOME / "app")] + sys.argv[1:])
        signal.signal(signal.SIGINT, signal.SIG_IGN)        # Ctrl+C is for the fresh one, which needs a few seconds to clean up
        sys.exit(fresh.wait())

import launch  # noqa: E402

if __name__ == "__main__" and "--background" in sys.argv:       # a double-click. Nothing else is loaded here: the program that it starts looks after a cut-off update
    if launch.background(busy=lambda: update.updating(launch.ROOT)):
        sys.exit(0)
    if update.updating(launch.ROOT):
        launch.trouble("Daedalus is being updated", "This takes a minute or two. Its page comes back by itself. If you have closed the page, open Daedalus again in a moment.")
        sys.exit(0)
    launch.trouble("Daedalus could not start", "Open a terminal in the Daedalus folder and type: python3 app. It then says what is wrong.")
    sys.exit(1)
if __name__ == "__main__" and not {"--check", "--resume"} & set(sys.argv) and not launch.running():       # before the rest is loaded, in case the last update was cut off
    try:
        free = update.recover(launch.ROOT)
    except Exception:       # never a reason not to start
        free = True
    if not free:
        sys.exit("Daedalus is being updated right now. Try again in a minute.")
import server  # noqa: E402

IDLE = 600      # seconds without a page before the one in the background ends itself


def open_page(link):
    """Open the browser through a private file, so the key never shows in the computer's list of running programs."""
    fd, name = tempfile.mkstemp(prefix="daedalus-", suffix=".html")     # only this user can read it
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write('<!doctype html><meta name="referrer" content="no-referrer"><meta http-equiv="refresh" content="0;url=%s"><title>Daedalus</title>' % escape(link))
    webbrowser.open(Path(name).as_uri())
    return name


def again(app, port):
    """Start the version that is in the folder now, on the same port and with the same key, so that the open page can carry on. The key goes through a pipe that nobody else can read."""
    apart = {"creationflags": 0x08000000} if os.name == "nt" else {"start_new_session": True}
    child = subprocess.Popen([sys.executable, str(app.root / "app"), "--quiet", "--resume", str(port)], cwd=str(app.root), stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **apart)
    try:
        child.stdin.write(app.key.encode() + b"\n")
        child.stdin.close()
    except OSError:
        pass        # it has ended already, which the caller sees
    return child


def back_on(app, port):
    """The same port as before. It can take a moment until it is free."""
    end = time.monotonic() + 8
    while time.monotonic() < end:
        try:
            return server.Server(app, port)
        except OSError:
            time.sleep(0.2)
    return None


def bind(app, port, ask, found=False):
    """(server, None), or (None, port) if this folder's Daedalus already runs there."""
    if port is not None:
        try:
            return server.Server(app, port), None
        except OSError:
            sys.exit("Port %d is in use. Choose another, or leave --port out." % port)
    there = launch.running(app.root) if ask else None       # it may be on a later port than the first free one
    if there:
        return None, there
    for p in launch.PORTS:
        try:
            return server.Server(app, p), None
        except OSError:
            if ask and launch.running(app.root, [p]):
                return None, p
    if found:       # it must be on a port where the next start can find it
        sys.exit("Every port that Daedalus uses is taken.")
    return server.Server(app), None


def main():
    ap = argparse.ArgumentParser(prog="python3 app", description="Daedalus in your browser. Runs on this computer only.")
    ap.add_argument("--port", type=int)
    ap.add_argument("--model")
    ap.add_argument("--no-open", action="store_true")
    ap.add_argument("--background", action="store_true", help="start it without keeping this window")
    ap.add_argument("--quiet", action="store_true", help=argparse.SUPPRESS)       # the one that runs in the background
    ap.add_argument("--resume", type=int, help=argparse.SUPPRESS)      # after an update: the port to use. The key comes in on stdin
    ap.add_argument("--check", action="store_true", help=argparse.SUPPRESS)       # does this version load on this computer?
    a = ap.parse_args()
    if a.check:
        return print(update.version(launch.ROOT))
    if a.quiet:
        os.environ["PATH"] = launch.full_path()
    key = sys.stdin.readline().strip() if a.resume else ""
    app = server.App(model=a.model, key=key)
    web, there = back_on(app, a.resume) if key else None, None
    resumed = bool(web)
    if not web:
        web, there = bind(app, a.port, not a.no_open, found=a.quiet)
    if there:
        app.shelf.shut()
        launch.reopen(there)
        return print("Daedalus is already running. It is open in your browser.")
    pages = []

    def opener():
        name = open_page(web.link)
        pages.append(name)
        t = threading.Timer(60, forget, [name])        # the browser has read it by then
        t.daemon = True
        t.start()

    def forget(name):
        try:
            os.unlink(name)
        except OSError:
            pass

    def quit_(*_):
        raise KeyboardInterrupt
    for name in ("SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"):      # SIGHUP: the terminal window was closed
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), quit_)
    if not a.quiet:
        print("Daedalus is running. Keep this window open.\n\n  %s\n\nThis link is private: it can use your AI tools as you. Press Ctrl+C to stop." % web.link, flush=True)
    if not a.no_open:
        web.opener = opener
        if not resumed:
            web.show()       # on its own, so that a slow browser cannot keep a second start waiting

    def watch():
        while not web.closing:
            time.sleep(15)
            if web.alone(IDLE):
                return web.leave()
    if a.quiet:
        threading.Thread(target=watch, daemon=True).start()

    def tell():     # only when it really gives its page and its data, not when it has just started
        end = time.monotonic() + 40
        while not web.closing and time.monotonic() < end:
            if launch.works(web.server_address[1], app.key, app.version):
                try:
                    update.up(app.root)
                    update.serve(app.root, 120)     # the program that did the update lets go when it ends
                except (OSError, update.Problem):
                    pass
                return
            time.sleep(0.2)
    if resumed:
        threading.Thread(target=tell, daemon=True).start()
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
        for name in pages:
            forget(name)
        if web.job:
            port = web.server_address[1]
            update.finish(app.root, web.job, lambda: again(app, port), lambda v: launch.works(launch.running(app.root, [port], v) or launch.running(app.root, version=v), app.key, v), app.updates.held)


if __name__ == "__main__":
    main()
