"""The local web server for the Daedalus app. It listens on this computer only.

Every request must name this address in its Host header, and every /api request must carry the random key made at
start-up. The key travels in the part of the link after #, which browsers do not send, and then in a header.
Standard library only (Python 3.8+).
"""
import hmac
import json
import re
import secrets
import shutil
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import chat as shared
import engines

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
# The only files that can be served. Nothing from a request is ever used as a path.
FILES = {"/": ("index.html", "text/html"), "/app.css": ("app.css", "text/css"), "/app.js": ("app.js", "text/javascript"),
         "/markdown.js": ("markdown.js", "text/javascript"), "/icon.svg": ("icon.svg", "image/svg+xml"), "/icons.js": ("icons.js", "text/javascript")}
HEADERS = {
    "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; "
                               "base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Cache-Control": "no-store",
    "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Resource-Policy": "same-origin"}
BODY_MAX, TEXT_MAX, BEAT = 400000, 100000, 15


class App:
    def __init__(self, root=ROOT, commands=None, model=None):
        shared.sweep()
        self.root, self.key = Path(root), secrets.token_urlsafe(32)
        self.engines, self.lock = engines.Engines(root, commands, model), threading.Lock()
        self.chat = self.engines.chat()

    def new_chat(self):
        with self.lock:
            old, self.chat = self.chat, self.engines.chat()
        old.close()

    def choose(self, engine, model):
        """Another model carries on in this chat. Another AI starts a new one, because they cannot share a chat."""
        same = engine == self.engines.current
        if self.chat.busy or not self.engines.choose(engine, model):
            return False
        if same and self.chat.used:
            return self.chat.set_model(model)
        self.new_chat()
        return True

    def set_key(self, engine, key):
        if not self.engines.set_key(engine, key):
            return False
        if engine == self.engines.current and not self.chat.used:
            self.new_chat()
        return True

    def status(self):
        if not self.chat.command:
            self.chat.command = self.engines.command(self.engines.current)     # installed after we started
        try:
            text = (self.root / "me" / "AGENTS.md").read_text(encoding="utf-8")
        except OSError:
            text = ""
        return dict(self.engines.status(), setup_done=bool(re.search(r"^\W*setup:\W*done\b", text, re.M | re.I)))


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
        if url.path in FILES:
            name, kind = FILES[url.path]
            return self._reply(200, (HERE / "static" / name).read_bytes(), kind)
        if url.path == "/api/status":
            return self._reply(200, self.server.app.status())
        if url.path == "/api/models":
            return self._reply(200, self.server.app.engines.models())
        if url.path == "/api/events":
            q = parse_qs(url.query)
            after = q.get("after", ["0"])[0]
            return self._stream(q.get("chat", [""])[0], int(after) if re.fullmatch(r"\d{1,9}", after) else 0)
        return self._reply(404, {"error": "not found"})

    def _stream(self, chat_id, after):
        """One JSON event a line, for as long as the page is open. Blank lines keep it alive."""
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self._common()
        try:
            while not self.server.closing:
                chat = self.server.app.chat
                if chat.id != chat_id:
                    chat_id, after = chat.id, 0
                    self._line({"type": "chat", "chat": chat.id})
                events = chat.after(after, BEAT)
                for e in events:
                    self._line(e)
                    after = e["n"]
                if not events:
                    self.wfile.write(b"\n")
                self.wfile.flush()
        except OSError:
            pass

    def _line(self, e):
        self.wfile.write(json.dumps(e).encode() + b"\n")

    def do_POST(self):
        if not self._allowed(True, post=True):
            return self._reply(403, {"error": "not allowed"})
        size = self.headers.get("Content-Length") or ""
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
            app.new_chat()
            return self._reply(200, {"ok": True, "chat": app.chat.id})
        if path in ("/api/choose", "/api/key"):
            engine, model = body.get("engine"), body.get("model")
            ok = isinstance(engine, str) and (app.set_key(engine, body.get("key")) if path == "/api/key" else (model is None or isinstance(model, str)) and app.choose(engine, model))
            return self._reply(200 if ok else 409, {"ok": bool(ok), "chat": app.chat.id})
        chat = app.chat
        if body.get("chat") != chat.id:
            return self._reply(409, {"error": "that chat has ended"})
        if path == "/api/send":
            text = body.get("text")
            if not isinstance(text, str) or not text.strip() or len(text) > TEXT_MAX:
                return self._reply(400, {"error": "bad request"})
            ok = bool(chat.command) and chat.send(text)
        elif path == "/api/setup":
            ok = bool(chat.command) and chat.send(engines.ABOUT[app.engines.current]["setup"], shown="Set up my team")
        elif path == "/api/answer":
            ok = isinstance(body.get("id"), str) and chat.answer(body["id"], body.get("choice"), body.get("answers"))
        elif path == "/api/stop":
            ok = chat.stop()
        else:
            return self._reply(404, {"error": "not found"})
        return self._reply(200 if ok else 409, {"ok": bool(ok)})


class Server(ThreadingHTTPServer):
    daemon_threads, allow_reuse_address, closing = True, False, False

    def __init__(self, app, port=0):
        self.app = app
        super().__init__(("127.0.0.1", port), Handler)

    def handle_error(self, request, client_address):
        pass        # a browser that went away

    @property
    def link(self):
        return "http://127.0.0.1:%d/#%s" % (self.server_address[1], self.app.key)

    def shut(self):
        self.closing = True
        old = self.app.chat
        old.close()
        if old.proc:
            try:
                old.proc.wait(6)
            except Exception:
                pass
        if old.private:
            shutil.rmtree(old.private, ignore_errors=True)
        self.server_close()
