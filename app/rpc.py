"""What Codex and the Gemini tools share: JSON-RPC over the program's input and output."""
from chat import Chat
from describe import visible

MINE = "Allow changes in me/ in this chat"


class RpcChat(Chat):
    """A chat whose program needs a short greeting before the first message."""
    version = {}        # extra fields on every message

    def __init__(self, *args, **more):
        super().__init__(*args, **more)
        self.calls, self.number, self.ready, self.pending, self.session, self.models = {}, 0, False, None, None, None
        self.trouble, self.first = "", None        # first: the model it started with

    def _call(self, method, params, then=None):
        """`then(result, error)` runs when the reply arrives."""
        self.number += 1
        self.calls[self.number] = then or (lambda result, error: None)
        self._write(dict(self.version, id=self.number, method=method, params=params))

    def _notify(self, method, params):
        self._write(dict(self.version, method=method, params=params))

    def _result(self, rid, result):
        self._write(dict(self.version, id=rid, result=result))

    def _hello(self):
        self.calls, self.ready = {}, False
        self._greet()

    def _greet(self):
        raise NotImplementedError

    def _turn(self, text):
        raise NotImplementedError

    def _begin(self, text):
        self.pending = text
        if self.ready:
            self._go()

    def _go(self):
        """The greeting is over. Send what is waiting."""
        self.ready = True
        self.cond.notify_all()
        if self.pending is not None:
            text, self.pending = self.pending, None
            if self.stopping:
                self._done(stopped=True)
            else:
                self._turn(text)

    def _fail(self, text, detail=""):
        """The greeting failed. End the program, so the next message starts afresh."""
        p, self.proc, self.pending, self.trouble = self.proc, None, None, text
        if self.models is None:
            self.models = []
        if self.busy:
            self._done(error=text, detail=detail)
        self.cond.notify_all()
        self._kill(p, now=True)

    def ask_models(self):
        self._start()

    def _handle(self, m):
        if "method" in m and "id" in m:
            self._request(m["id"], m["method"], m.get("params") or {})
        elif "method" in m:
            self._event(m["method"], m.get("params") or {})
        elif m.get("id") in self.calls:
            error = m.get("error")
            self.calls.pop(m["id"])(m.get("result") if isinstance(m.get("result"), dict) else {}, error if isinstance(error, dict) else {"message": str(error)} if error else None)

    def _refuse(self, m):
        """Something we could not read. Never leave a request hanging, and never say yes."""
        if not m.get("method"):
            if self.busy or not self.ready:     # end the program too, so nothing carries on unseen
                self._fail("%s gave an answer that this app cannot read. An update may help." % self.tool)
            return
        if m.get("method") and "id" in m:
            self._write(dict(self.version, id=m["id"], error={"code": -32601, "message": "This app cannot answer that request."}))

    def _request(self, rid, method, params):
        raise NotImplementedError

    def _event(self, method, params):
        raise NotImplementedError

    # ---- file changes: the same card for every tool
    def _files(self, rid, changes, says="", **more):
        """`changes`: [(verb, path, text)]. After a chat-wide yes, changes inside me/ go through without a card."""
        if not changes:
            raise ValueError("no files named")
        mine = all(self.words.mine(p) for _, p, _ in changes)
        asked = dict(more, rid=rid, questions=None, chat=mine)
        if self._guard(asked, [p for _, p, _ in changes]):
            return
        names = [self.words.where(p) for _, p, _ in changes]
        head = "%s %s?" % (changes[0][0], names[0][0]) if len(changes) == 1 else "Change %d files?" % len(changes)
        if mine and self.free:
            return self._reply(asked, "allow", None)
        leads = [self.words.really(p) for (_, p, _), (_, out) in zip(changes, names) if out and self.words.really(p)]
        detail, cut = self.words.exact("\n\n".join("%s %s\n%s" % (v, n[0], t) for (v, _, t), n in zip(changes, names)))
        if cut:
            asked["chat"] = False
        self._ask("a%s" % self._next(), asked, "approve", title=head, short=head[:-1], note=" ".join("It leads to %s." % x for x in leads), says=visible(says)[:300],
                  outside=any(out for _, out in names), open=len(changes) > 1, detail=detail, chat=MINE if asked["chat"] else "")

    def _next(self):
        self.number += 1
        return self.number
