"""The local web server for the Daedalus app. It listens on this computer only.

Every request must name this address in its Host header, and every /api request must carry the random key made at
start-up. The key travels in the part of the link after #, which browsers do not send, and then in a header.
Standard library only (Python 3.8+).
"""
import hmac
import json
import os
import re
import secrets
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

import chat as shared
import engines
import files
import launch
import shelf
import team
import update

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
# The only files that can be served. Nothing from a request is ever used as a path.
FILES = {"/": ("index.html", "text/html"), "/app.css": ("app.css", "text/css"), "/app.js": ("app.js", "text/javascript"),
         "/markdown.js": ("markdown.js", "text/javascript"), "/icon.svg": ("icon.svg", "image/svg+xml"), "/icons.js": ("icons.js", "text/javascript"),
         "/world.js": ("world.js", "text/javascript"), "/figures.js": ("figures.js", "text/javascript"), "/gods.js": ("gods.js", "text/javascript"), "/powers.js": ("powers.js", "text/javascript"),
         "/welcome.js": ("welcome.js", "text/javascript"), "/voice.js": ("voice.js", "text/javascript"),
         "/pixel.js": ("pixel.js", "text/javascript"), "/scene.js": ("scene.js", "text/javascript"),
         "/guide.js": ("guide.js", "text/javascript"), "/files.js": ("files.js", "text/javascript")}
HEADERS = {
    "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; "
                               "base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Cache-Control": "no-store",
    "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Resource-Policy": "same-origin"}
FILES_MAX = 6       # files with one message
BODY_MAX, TEXT_MAX, BEAT = 400000, 100000, 15       # BEAT: seconds between signs of life
LOOK = 0.7          # how often an open page hears about the other chats


class App:
    def __init__(self, root=ROOT, commands=None, model=None, key="", get=update.fetch):
        shared.sweep()
        self.root, self.key = Path(root), key if re.fullmatch(r"[\w-]{43}", key) else secrets.token_urlsafe(32)      # key: from before an update
        self.updates, self.version = update.Updates(root, get), update.version(root)
        self.engines = engines.Engines(root, commands, model)
        self.shelf = shelf.Shelf(root, self.engines)
        self.building = threading.Lock()
        self.fresh = set()      # files added in the page and not sent yet: only these can be taken off again

    def choose(self, chat, engine, model):
        """The chat to show next, or None. Another model carries on in this chat. Another AI needs a new one, because they cannot share a chat."""
        if chat.used and engine == chat.engine:
            return chat if not chat.busy and self.engines.choose(engine, model) and chat.set_model(model) else None
        return self.shelf.draft() if self.engines.choose(engine, model) else None

    def set_key(self, chat, engine, key):
        if not self.engines.set_key(engine, key):
            return None
        return chat if chat.used else self.shelf.draft()

    def status(self, chat=None):
        if chat and not chat.command:
            chat.command = self.engines.command(chat.engine)     # installed after we started
        try:
            text = (self.root / "me" / "AGENTS.md").read_text(encoding="utf-8")
        except OSError:
            text = ""
        done = bool(re.search(r"^\W*setup:\W*done\b", text, re.M | re.I))
        return dict(self.engines.status((chat.engine, chat.model) if chat else None), setup_done=done, new_here=not done and not self.shelf.list())


class Handler(BaseHTTPRequestHandler):
    server_version, sys_version, timeout = "Daedalus", "", 60

    def log_message(self, *args):
        pass

    def _reply(self, code, body=b"", kind="application/json"):
        body = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self._common()
        self.wfile.write(body)

    def _common(self):
        for k, v in HEADERS.items():
            self.send_header(k, v)
        self.send_header("Connection", "close")
        self.close_connection = True
        self.end_headers()

    def _allowed(self, api, post=False):
        """Host first (stops other sites that point a name at this computer), then Origin, then the key."""
        port = self.server.server_address[1]
        hosts = ["127.0.0.1:%d" % port, "localhost:%d" % port]
        if self.headers.get_all("Host") not in [[h] for h in hosts]:
            return False
        origin = self.headers.get("Origin")
        if (post or origin is not None) and origin != "http://" + self.headers["Host"]:
            return False
        given = self.headers.get("X-Daedalus-Key") or ""
        return not api or hmac.compare_digest(given.encode("utf-8", "replace"), self.server.app.key.encode())

    def do_GET(self):
        url = urlsplit(self.path)
        api = url.path.startswith("/api/")
        if not self._allowed(api):
            return self._reply(403, {"error": "not allowed"})
        if url.path == "/hello":        # lets a second start find this one. It says nothing that is private
            return self._reply(200, {"daedalus": launch.name(self.server.app.root), "version": self.server.app.version})
        if url.path in FILES:
            name, kind = FILES[url.path]
            return self._reply(200, (HERE / "static" / name).read_bytes(), kind)
        app, q = self.server.app, parse_qs(url.query)
        if url.path in ("/api/status", "/api/models"):
            chat = app.shelf.get(q.get("chat", [""])[0])
            return self._reply(200, dict(app.status(chat), icon=launch.has_icon(app.root)) if url.path == "/api/status" else app.engines.models((chat.engine, chat.model) if chat else None))
        if url.path == "/api/welcome":
            return self._reply(200, dict(app.engines.status(every=True), **team.choices(app.root)))
        if url.path == "/api/files":
            files.tidy(app.root)
            return self._reply(200, {"files": files.listed(app.root)})
        if url.path == "/api/file":
            try:
                got = files.read(app.root, q.get("path", [""])[0])
            except OSError:
                got = None
            return self._reply(404, {"error": "not found"}) if got is None else self._reply(200, got, "application/octet-stream")
        if url.path == "/api/team":
            return self._reply(200, dict(team.load(app.root), agents=team.agents(app.root)))
        if url.path == "/api/update":
            if q.get("page"):       # sent by the page itself when it has loaded, so this version works from end to end
                update.settled(app.root)
            return self._reply(200, app.updates.look() if q.get("look") else app.updates.state())
        if url.path == "/api/events":
            after = q.get("after", ["0"])[0]
            return self._stream(q.get("chat", [""])[0], int(after) if re.fullmatch(r"\d{1,9}", after) else 0)
        return self._reply(404, {"error": "not found"})

    def _stream(self, chat_id, after):
        """One JSON event a line, for as long as the page is open. Blank lines keep it alive."""
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self._common()
        try:
            self.server.page(1)
            box, shown, beat = self.server.app.shelf, None, time.time()
            while not self.server.closing:
                chat = box.get(chat_id)
                if not chat:        # a new page, or a chat that has been deleted
                    chat, after = box.draft(), 0
                    chat_id = chat.id
                    self._line({"type": "chat", "chat": chat.id})
                now = box.list()
                if now != shown:
                    shown = now
                    self._line({"type": "list", "chats": now})
                    self.wfile.flush()
                events = chat.after(after, LOOK)
                for e in events:
                    self._line(e)
                    after = e["n"]
                if time.time() - beat > BEAT:
                    beat = time.time()
                    self.wfile.write(b"\n")
                self.wfile.flush()
        except OSError:
            pass
        finally:
            self.server.page(-1)

    def _line(self, e):
        self.wfile.write(json.dumps(e).encode() + b"\n")

    def do_POST(self):
        if self.path == "/open":        # a second start: show the page again. The key stays here, and other sites are refused
            ok = self._allowed(False, post=True) and self.server.show()
            return self._reply(200 if ok else 403, {"ok": bool(ok)})
        if not self._allowed(True, post=True):
            return self._reply(403, {"error": "not allowed"})
        size = self.headers.get("Content-Length") or ""
        if self.path == "/api/add":
            return self._add(size)
        if (self.headers.get("Content-Type") or "").split(";")[0].strip() != "application/json" or not re.fullmatch(r"\d{1,9}", size):
            return self._reply(400, {"error": "bad request"})
        if int(size) > BODY_MAX:
            return self._reply(413, {"error": "too long"})
        try:
            body = json.loads(self.rfile.read(int(size)).decode("utf-8"))
        except (ValueError, RecursionError):
            body = None
        if not isinstance(body, dict):
            return self._reply(400, {"error": "bad request"})
        app, path = self.server.app, self.path
        if path == "/api/new":
            return self._reply(200, {"ok": True, "chat": app.shelf.draft().id})
        if path == "/api/build":
            with app.building:
                try:
                    b = team.builder(app.root)
                    try:
                        got = b.build(app.root, body.get("answers"))
                    except b.Problem as e:
                        return self._reply(409, {"error": str(e)[:600]})
                except Exception:       # whatever it is, the person gets an answer
                    return self._reply(500, {"error": "That did not work. Check that there is space on the disk, then try again."})
            app.shelf.renew()
            return self._reply(200, {"ok": True, "agents": got["agents"], "kept": got["kept"]})
        if path == "/api/drop":         # taken off again before it was sent
            f = body.get("path")
            ok = isinstance(f, str) and f in app.fresh and files.find(app.root, f)
            if ok:
                app.fresh.discard(f)
                (app.root / f).unlink()
            return self._reply(200 if ok else 409, {"ok": bool(ok)})
        if path in ("/api/open", "/api/reveal"):
            ok = files.show(app.root, body.get("path"), folder=path == "/api/reveal")
            return self._reply(200 if ok else 409, {"ok": ok})
        if path == "/api/quit":
            self._reply(200, {"ok": True})
            return self.server.leave()
        if path == "/api/update":
            do = body.get("do")
            if do == "look":
                return self._reply(200, app.updates.look(asked=True))
            if do == "set":
                return self._reply(200, app.updates.set(body))
            if do == "start":
                ok = isinstance(body.get("version"), str) and app.updates.begin(body["version"], lambda: self.server.leave("install"))
                return self._reply(200 if ok else 409, {"ok": bool(ok)})
            if do == "undo" and app.updates.state()["undo"]:
                self._reply(200, {"ok": True})
                return self.server.leave("undo")
            if do in ("copy", "changed"):
                return self._reply(200, {"ok": files.reveal(update.box(app.root, do))})
            return self._reply(409, {"ok": False})
        if path == "/api/icon":
            wrong = launch.add_icon(app.root)
            return self._reply(409 if wrong else 200, {"error": wrong} if wrong else {"ok": True})
        if path == "/api/look":
            ok = team.save(app.root, body)
            return self._reply(200 if ok else 409, {"ok": ok})
        if path == "/api/delete":       # by its name, so a chat that cannot be opened can still be deleted
            ok = isinstance(body.get("chat"), str) and app.shelf.delete(body["chat"])
            return self._reply(200 if ok else 409, {"ok": bool(ok)})
        chat = app.shelf.get(body["chat"]) if isinstance(body.get("chat"), str) else None
        if not chat:
            return self._reply(409, {"error": "that chat has ended"})
        if path in ("/api/choose", "/api/key"):
            engine, model = body.get("engine"), body.get("model")
            to = isinstance(engine, str) and (app.set_key(chat, engine, body.get("key")) if path == "/api/key" else (model is None or isinstance(model, str)) and app.choose(chat, engine, model))
            return self._reply(200 if to else 409, {"ok": bool(to), "chat": (to or chat).id})
        if path in ("/api/send", "/api/setup") and not app.shelf.may_start(chat):
            return self._reply(429, {"error": "%d chats are working. Wait until one has finished." % shelf.BUSY_MAX})
        if path == "/api/send":
            text = body.get("text")
            if not isinstance(text, str) or not text.strip() or len(text) > TEXT_MAX:
                return self._reply(400, {"error": "bad request"})
            given = body.get("files") or []
            if not isinstance(given, list) or len(given) > FILES_MAX or not all(files.find(app.root, f) for f in given):
                return self._reply(400, {"error": "One of those files is no longer there. Take it off and try again."})
            names = body.get("names") or []
            known = {a["id"] for a in team.agents(app.root)} | {"_guide"}
            if not isinstance(names, list) or len(names) > team.MOST or not all(isinstance(n, dict) and isinstance(n.get("id"), str) and n["id"] in known and re.fullmatch(r"[A-Za-z ]{1,40}", str(n.get("name"))) for n in names):
                return self._reply(400, {"error": "bad request"})
            ok = bool(chat.command) and chat.send(text, files=list(dict.fromkeys(given)), names=names)
            if ok:
                app.fresh -= set(given)
        elif path == "/api/setup":
            ok = bool(chat.command) and (chat.send(engines.HELLO, shown="Get to know me") if app.status(chat)["setup_done"] else chat.send(engines.ABOUT[chat.engine]["setup"], shown="Set up my team"))
        elif path == "/api/answer":
            ok = isinstance(body.get("id"), str) and chat.answer(body["id"], body.get("choice"), body.get("answers"))
        elif path == "/api/stop":
            ok = chat.stop()
        else:
            return self._reply(404, {"error": "not found"})
        return self._reply(200 if ok else 409, {"ok": bool(ok)})


    def _add(self, size):
        """One file, as it is. Its name is in a header."""
        if (self.headers.get("Content-Type") or "") != "application/octet-stream" or not re.fullmatch(r"\d{1,9}", size):
            return self._reply(400, {"error": "bad request"})
        name = unquote(self.headers.get("X-Name") or "")[:300] or "file"
        if int(size) > files.SIZE_MAX:
            return self._reply(413, {"error": "%s is too big. The most is %d MB." % (files.plain_name(name), files.SIZE_MAX // 1_000_000)})
        data = self.rfile.read(int(size))
        if len(data) != int(size):
            return self._reply(400, {"error": "bad request"})
        try:
            path = files.add(self.server.app.root, name, data)
        except files.Problem as e:
            return self._reply(409, {"error": str(e)})
        self.server.app.fresh.add(path)
        return self._reply(200, {"ok": True, "path": path, "name": path.rsplit("/", 1)[-1]})


class Server(ThreadingHTTPServer):
    daemon_threads, closing = True, False
    allow_reuse_address = os.name != "nt"       # take a port again right after a stop. On Windows this would let two programs share one
    request_queue_size = 128        # the usual 5 is too few: a browser asks for every file of the page at once, and one refused file is a blank page

    def __init__(self, app, port=0):
        self.app, self.opener, self.shown, self.job = app, None, None, None       # opener: shows the page in the browser
        self.pages, self.empty, self.count = 0, time.monotonic(), threading.Lock()
        super().__init__(("127.0.0.1", port), Handler)

    def page(self, n):
        """A page has come (1) or gone (-1)."""
        with self.count:
            self.pages += n
            self.empty = time.monotonic()

    def show(self):
        with self.count:
            if not self.opener or self.shown is not None and time.monotonic() - self.shown < 2:        # two quick double-clicks open one page
                return bool(self.opener)
            self.shown = time.monotonic()
        threading.Thread(target=self.opener, daemon=True).start()
        return True

    def leave(self, job=None):
        """Stop. job: "install" or "undo" is then done by whoever started this server."""
        self.job = job
        threading.Thread(target=self.shutdown, daemon=True).start()

    def alone(self, idle):
        """Nobody has had a page open for this many seconds, and no chat is working or waiting for an answer."""
        with self.count:
            gone = not self.pages and time.monotonic() - self.empty > idle
        return gone and not any(c["state"] for c in self.app.shelf.list())

    def handle_error(self, request, client_address):
        pass        # a browser that went away

    @property
    def link(self):
        return "http://127.0.0.1:%d/#%s" % (self.server_address[1], self.app.key)

    def shut(self):
        self.closing = True
        self.app.shelf.shut()
        self.server_close()
