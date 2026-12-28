"""Starting without a terminal: find a Daedalus that already runs, start one in the background, and make the Mac app icon."""
import hashlib
import http.client
import json
import os
import plistlib
import shlex
import shutil
import struct
import subprocess
import sys
import tempfile
import time
import zlib
from html import escape
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PORTS = range(8750, 8770)       # always tried in this order, so a second start can find the first one
BUNDLE = "local.daedalus.app"


def name(root=ROOT):
    """Says which folder a running Daedalus belongs to, without saying where it is."""
    return hashlib.sha256(os.path.realpath(str(root)).encode("utf-8", "surrogateescape")).hexdigest()[:16]


def _ask(port, method, path):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=1.5)
    try:
        c.request(method, path, headers={"Origin": "http://127.0.0.1:%d" % port} if method == "POST" else {})
        r = c.getresponse()
        return r.status, r.read(2000)
    except (OSError, http.client.HTTPException):
        return 0, b""
    finally:
        c.close()


def running(root=ROOT, ports=PORTS, version=None):
    """The port of the Daedalus that already runs for this folder, or None. version: only if it is this one."""
    for port in ports:
        code, body = _ask(port, "GET", "/hello")
        try:
            got = json.loads(body.decode("utf-8")) if code == 200 else {}
            if got.get("daedalus") == name(root) and version in (None, got.get("version")):
                return port
        except (ValueError, AttributeError):
            pass
    return None


PROMISE = ("/", "/app.js", "/api/team", "/api/update")      # docs/releasing.md: every later version must answer these, or an update to it is taken back


def works(port, key, version):
    """Does this version give its page and its data, as a browser would ask for them?"""
    if not port:
        return False
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=20)
    try:
        for path in PROMISE:
            c.request("GET", path, headers={"X-Daedalus-Key": key, "Connection": "close"})
            r = c.getresponse()
            body = r.read()
            c.close()
            if r.status != 200 or not body or path == "/api/update" and json.loads(body.decode("utf-8")).get("version") != version:
                return False
        return True
    except (OSError, ValueError, AttributeError, http.client.HTTPException):
        return False
    finally:
        c.close()


def reopen(port):
    """Ask it to open its own page. The key never leaves it, so nothing secret has to be kept in a file."""
    return _ask(port, "POST", "/open")[0] == 200


def trouble(title, text):
    """There is no window to write in, so say it in the browser."""
    import webbrowser
    fd, page = tempfile.mkstemp(prefix="daedalus-", suffix=".html")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write('<!doctype html><meta charset="utf-8"><title>Daedalus</title><body style="font:18px/1.6 system-ui;max-width:34em;margin:15vh auto;padding:0 24px"><h1 style="font-weight:500">%s</h1><p>%s</p>' % (escape(title), escape(text)))
    webbrowser.open(Path(page).as_uri())


def background(root=ROOT, wait=20, ports=PORTS, more=(), busy=None):
    """Start Daedalus on its own and come back when it answers. True if it runs. busy() says that it will have to wait, so there is no use in waiting here."""
    port = running(root, ports)
    if port:
        return reopen(port)
    apart = {"creationflags": 0x08000000} if os.name == "nt" else {"start_new_session": True}      # Windows: no console window
    child = subprocess.Popen([sys.executable, str(Path(root) / "app"), "--quiet", *more], cwd=str(root), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **apart)
    began = time.time()
    while time.time() < began + wait and child.poll() is None:
        if running(root, ports):
            return True
        if busy and time.time() > began + 4 and busy():
            return False
        time.sleep(0.2)
    return bool(running(root, ports))


def full_path():
    """An app icon starts with a short PATH, so ask the user's own shell where their tools are."""
    parts = os.environ.get("PATH", "").split(os.pathsep)
    if os.name != "nt":
        out = b""
        try:
            out = subprocess.run([os.environ.get("SHELL") or "/bin/sh", "-ilc", "printf '<<%s>>' \"$PATH\""], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=6, start_new_session=True).stdout
        except subprocess.TimeoutExpired as e:
            out = e.stdout or b""       # something in the settings hangs on, but the answer may be there
        except (OSError, subprocess.SubprocessError):
            pass
        out = out.decode("utf-8", "replace")
        if "<<" in out and ">>" in out:
            parts += out.rsplit("<<", 1)[1].split(">>", 1)[0].split(os.pathsep)
        parts += [os.path.expanduser("~/.local/bin"), "/opt/homebrew/bin", "/usr/local/bin"]
    return os.pathsep.join(dict.fromkeys(p for p in parts if os.path.isabs(p)))


# ---- the icon: a temple at sunset, 32 by 32, drawn here so that no picture has to be shipped
def _pixels():
    sky = ["1b1838", "2a2150", "472a63", "74386d", "a84a6c", "d56a5f", "ef9458", "f9bf6b", "fde2a0"]
    p = [[sky[min(8, y * 9 // 22)] if y < 23 else ["b9626a", "74406f", "46305f"][min(2, (y - 23) // 3)] for _ in range(32)] for y in range(32)]

    def box(x, y, w, h, c):
        for j in range(max(0, y), min(32, y + h)):
            for i in range(max(0, x), min(32, x + w)):
                p[j][i] = c
    for y in range(-5, 6):
        for x in range(-5, 6):
            if x * x + y * y < 29 and 18 + y < 23:
                p[18 + y][24 + x] = "fff3c4"
    for i in range(6):
        box(4 + i * 2, 11 - i, 20 - i * 4, 1, "f2bf8a")
    box(4, 12, 20, 2, "ffe6b0")
    box(5, 14, 18, 9, "4d3760")
    for x in (5, 9, 13, 17, 21):
        box(x, 14, 2, 9, "f2bf8a")
        box(x + 1, 14, 1, 9, "ffe6b0")
    box(3, 23, 22, 1, "ffe6b0")
    box(2, 24, 24, 1, "c98a78")
    box(0, 25, 28, 7, "2c2047")
    return [[tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) for c in row] for row in p]


def png(size=1024):
    """The icon as a PNG with round corners and a clear edge, as Mac icons have."""
    art, edge, inner = _pixels(), size * 100 // 1024, size - 2 * (size * 100 // 1024)
    r, rows = inner * 0.225, []
    for y in range(size):
        line = bytearray(b"\0")
        for x in range(size):
            u, v = x - edge, y - edge
            if not (0 <= u < inner and 0 <= v < inner):
                line += b"\0\0\0\0"
                continue
            dx, dy = max(r - u, u - (inner - 1 - r), 0), max(r - v, v - (inner - 1 - r), 0)
            a = max(0.0, min(1.0, r - (dx * dx + dy * dy) ** 0.5 + 0.5)) if dx and dy else 1.0
            line += bytes(art[v * 32 // inner][u * 32 // inner]) + bytes([int(a * 255)])
        rows.append(bytes(line))

    def part(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + part(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)) + part(b"IDAT", zlib.compress(b"".join(rows), 9)) + part(b"IEND", b"")


def place():
    shared = Path("/Applications")
    return shared if os.access(str(shared), os.W_OK) else Path.home() / "Applications"


def _ours(app):
    try:
        with (app / "Contents" / "Info.plist").open("rb") as f:
            return plistlib.load(f).get("CFBundleIdentifier") == BUNDLE
    except Exception:       # not an app of ours, whatever it is
        return False


def has_icon(root=ROOT, where=None):
    """None: this computer has no such icon. True or False: is there one for this folder?"""
    if sys.platform != "darwin":
        return None
    app = (where or place()) / "Daedalus.app"
    try:
        return _ours(app) and (app / "Contents" / "Resources" / "folder").read_text(encoding="utf-8") == name(root)
    except OSError:
        return False


def add_icon(root=ROOT, where=None, show=True):
    """Make Daedalus.app on this Mac. It only starts the copy in this folder. Returns "" or what went wrong."""
    if sys.platform != "darwin":
        return "This only works on a Mac."
    where = where or place()
    app, root = where / "Daedalus.app", os.path.realpath(str(root))
    if app.is_symlink() or (app.exists() and not _ours(app)):
        return "There is another app called Daedalus in your Applications folder, so nothing was changed."
    try:
        where.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=str(where), prefix=".daedalus-") as tmp:
            new = Path(tmp) / "Daedalus.app"
            res, run = new / "Contents" / "Resources", new / "Contents" / "MacOS" / "Daedalus"
            res.mkdir(parents=True)
            run.parent.mkdir()
            (res / "folder").write_text(name(root), encoding="utf-8")
            (res / "moved.html").write_text('<!doctype html><meta charset="utf-8"><title>Daedalus</title><body style="font:18px/1.6 system-ui;max-width:34em;margin:15vh auto;padding:0 24px"><h1 style="font-weight:500">Daedalus could not start</h1><p>Its folder has moved, or Python is no longer on this Mac. Open the Daedalus folder and double-click <b>Start Daedalus</b>. Then add the icon again from the page.</p>', encoding="utf-8")
            run.write_text('#!/bin/bash\n# Made by Daedalus. It starts the copy in the folder below.\nroot=%s\npy=%s\n[ -x "$py" ] || py="$(command -v python3)"\n'
                           'if cd "$root" 2>/dev/null && [ -f app/__main__.py ] && [ -n "$py" ]; then exec "$py" app --background; fi\nopen "$(dirname "$0")/../Resources/moved.html"\n' % (shlex.quote(root), shlex.quote(sys.executable)), encoding="utf-8")
            run.chmod(0o755)
            info = {"CFBundleIdentifier": BUNDLE, "CFBundleName": "Daedalus", "CFBundleExecutable": "Daedalus", "CFBundlePackageType": "APPL", "CFBundleShortVersionString": "1.0", "CFBundleVersion": "1", "LSUIElement": True}
            art = Path(tmp) / "icon.png"
            art.write_bytes(png(512))
            if subprocess.run(["/usr/bin/sips", "-s", "format", "icns", str(art), "--out", str(res / "icon.icns")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=30).returncode == 0:
                info["CFBundleIconFile"] = "icon"
            with (new / "Contents" / "Info.plist").open("wb") as f:
                plistlib.dump(info, f)
            if app.exists():
                shutil.move(str(app), str(Path(tmp) / "old.app"))
            try:
                os.rename(str(new), str(app))
            except OSError:
                if (Path(tmp) / "old.app").exists():
                    os.rename(str(Path(tmp) / "old.app"), str(app))
                raise
    except (OSError, shutil.Error, subprocess.SubprocessError):
        return "The icon could not be added. Daedalus works as before."
    if show:
        subprocess.Popen(["/usr/bin/open", "-R", str(app)], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return ""
