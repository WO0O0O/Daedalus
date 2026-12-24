"""Tests for the Daedalus app. They use fake_claude.py, so they cost nothing.  python3 app/tests/test_app.py"""
import http.client
import json
import os
import re
import signal
import stat
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import claude  # noqa: E402
import server  # noqa: E402

FAKE = str(HERE / "fake_claude.py")


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name).resolve() / "daedalus"
        (self.root / "me").mkdir(parents=True)
        self.log = self.root.parent / "log.jsonl"
        env = mock.patch.dict(os.environ, {"FAKE_LOG": str(self.log)})
        env.start()
        self.addCleanup(self.tmp.cleanup)
        self.addCleanup(env.stop)

    def logged(self, key):
        return [json.loads(x)[key] for x in self.log.read_text().splitlines() if key in json.loads(x)]


class ChatTests(Base):
    def setUp(self):
        super().setUp()
        self.chat = claude.Chat(self.root, FAKE)
        self.addCleanup(self.shut)

    def shut(self):
        p = self.chat.proc
        self.chat.close()
        if p:
            p.wait(8)

    def until(self, kind, seconds=8):
        end = time.time() + seconds
        while time.time() < end:
            for e in self.chat.after(0, 0.05):
                if e["type"] == kind:
                    return e
            time.sleep(0.02)
        self.fail("no %s in %s" % (kind, self.chat.events))

    def kinds(self):
        return [e["type"] for e in self.chat.events]

    def reply(self):
        return self.logged("in")[-1]["response"]["response"]

    def test_talk_and_carry_on_in_the_same_process(self):
        self.assertTrue(self.chat.send("hello"))
        self.until("done")
        self.assertEqual(self.kinds(), ["user", "text", "done"])       # the pieces give way to the whole text
        self.assertEqual(self.chat.events[1]["text"], "You said: hello")
        n = self.chat.count
        self.chat.send("again")
        while self.chat.busy:
            time.sleep(0.02)
        self.assertEqual([e["text"] for e in self.chat.after(n, 0) if e["type"] == "text"], ["You said: again"])
        self.assertEqual(len(self.logged("args")), 1)

    def test_command_never_skips_approvals(self):
        self.chat.send("hello")
        self.until("done")
        args = self.logged("args")[0]
        self.assertEqual(args[args.index("--permission-mode") + 1], "default")
        self.assertEqual(args[args.index("--setting-sources") + 1], "project,local")
        self.assertFalse([a for a in args if "skip" in a or "bypass" in a or "allowed" in a.lower()])
        source = (HERE.parent / "claude.py").read_text()
        self.assertNotIn("dangerously", source)
        self.assertNotIn("bypassPermissions", source)

    def test_allow_deny_and_only_once(self):
        self.chat.send("write")
        e = self.until("approve")
        self.assertEqual((e["title"], e["detail"], e["outside"]), ("Create me/budget.md?", "# Budget\n", False))
        self.assertFalse(self.chat.answer("nope", "allow"))
        self.assertFalse(self.chat.answer(e["id"], "maybe"))
        self.assertTrue(self.chat.answer(e["id"], "allow"))
        self.assertFalse(self.chat.answer(e["id"], "allow"))
        self.until("done")
        self.assertEqual(self.reply(), {"behavior": "allow", "updatedInput": {"file_path": "me/budget.md", "content": "# Budget\n"}})

    def test_deny(self):
        self.chat.send("write")
        self.chat.answer(self.until("approve")["id"], "deny")
        self.until("done")
        self.assertEqual(self.reply(), {"behavior": "deny", "message": claude.SAID_NO})

    def test_allow_for_this_chat_is_narrow(self):
        self.chat.send("write")
        e = self.until("approve")
        self.assertEqual(e["chat"], "Allow changes in me/ in this chat")
        self.chat.answer(e["id"], "chat")
        self.until("done")
        self.assertEqual(self.reply()["updatedPermissions"], [
            {"type": "addRules", "rules": [{"toolName": "Edit", "ruleContent": "/me/**"}], "behavior": "allow", "destination": "session"}])
        self.assertNotIn('"mode"', (HERE.parent / "claude.py").read_text())

    def test_file_changes_outside_me_are_always_one_at_a_time(self):
        (self.root / "me" / "out").symlink_to(self.root)
        for path in ("core/hooks/secrets-guard.py", "app/server.py", ".claude/settings.json", "me/../core/x.py", "me/out/core/x.py", "me", "/etc/x", "mean/x", "me/.claude/skills/x/SKILL.md", "me/.mcp.json"):
            self.assertFalse(self.chat.words.mine(path), path)
        self.assertTrue(self.chat.words.mine(str(self.root / "me" / "a" / "b.md")))
        for tool in ("Write", "Edit", "MultiEdit", "NotebookEdit"):
            self.assertIsNone(claude.for_this_chat(tool, [{"type": "setMode", "mode": "acceptEdits", "destination": "session"}], False))

    def test_a_very_large_answer_does_not_block(self):
        self.chat.send("stuck")
        while not self.chat.started:
            time.sleep(0.02)
        t = time.time()
        self.chat._write({"type": "x", "text": "a" * 3000000})      # nobody is reading this
        self.chat.stop()
        self.chat.close()
        self.assertLess(time.time() - t, 2)

    def test_command_is_shown_exactly_with_hidden_characters_visible(self):
        self.chat.send("bash")
        e = self.until("approve")
        self.assertEqual(e["title"], "Run this command?")
        self.assertEqual(e["detail"], "echo hi<U+202E>; rm x")
        self.assertTrue(e["open"])
        self.assertEqual(e["chat"], "Allow “echo hi” in this chat")
        self.chat.answer(e["id"], "chat")
        self.until("done")
        self.assertEqual(self.reply()["updatedPermissions"][0]["destination"], "session")      # not saved to disk
        self.assertEqual(self.reply()["updatedInput"]["command"], "echo hi\u202e; rm x")

    def test_questions(self):
        self.chat.send("question")
        e = self.until("question")
        q = [x["question"] for x in e["questions"]]
        for bad in (None, {}, {q[0]: "Start small"}, {q[0]: "a", q[1]: ""}, {q[0]: "a", q[1]: "b", "extra": "c"}, {q[0]: 1, q[1]: "b"}):
            self.assertFalse(self.chat.answer(e["id"], "allow", bad), bad)
        self.assertFalse(self.chat.answer(e["id"], "chat", {q[0]: "a", q[1]: "b"}))
        self.assertTrue(self.chat.answer(e["id"], "allow", {q[0]: "Start small", q[1]: "Everyday, Money"}))
        self.until("done")
        self.assertEqual(self.reply()["updatedInput"]["answers"], {q[0]: "Start small", q[1]: "Everyday, Money"})

    def test_unreadable_requests_are_refused(self):
        self.chat.send("strange")
        self.until("done")
        got = [x["response"] for x in self.logged("in") if x["type"] == "control_response"]
        self.assertEqual([(r["subtype"], r["request_id"]) for r in got], [("error", "s1"), ("error", "s2")])
        self.assertNotIn("approve", self.kinds())

    def test_withdrawn_request(self):
        self.chat.send("cancel")
        self.until("done")
        self.assertEqual(self.until("answered")["how"], "No longer needed")
        self.assertFalse(self.chat.answer("c1", "allow"))

    def test_stop(self):
        self.chat.send("slow")
        self.until("delta")
        self.assertFalse(self.chat.send("another"))
        self.assertTrue(self.chat.stop())
        self.assertTrue(self.until("done")["stopped"])

    def test_stop_when_it_does_not_listen_then_resume(self):
        with mock.patch.object(claude, "STOP_WAIT", 0.3):
            self.chat.send("stuck")
            while not self.chat.started:
                time.sleep(0.02)
            self.chat.stop()
            self.assertTrue(self.until("done")["stopped"])
        self.chat.send("hello")
        self.until("text")
        a, b = self.logged("args")
        self.assertEqual((a[a.index("--session-id") + 1], b[b.index("--resume") + 1]), (self.chat.id, self.chat.id))

    def test_crash_is_reported(self):
        self.chat.send("crash")
        e = self.until("error")
        self.assertIn("it broke", e["detail"])
        self.assertFalse(self.chat.busy)

    def test_missing_command(self):
        self.chat.command = str(self.root / "nothing")
        self.chat.send("hello")
        self.assertIn("would not start", self.until("error")["text"])
        self.assertFalse(self.chat.busy)

    def test_steps_name_the_agent(self):
        self.chat.send("agent")
        self.until("done")
        self.assertEqual([(e["text"], e["who"]) for e in self.chat.events if e["type"] == "step"],
                         [("Pass this to Money and Admin", ""), ("Read me/profile.md", "Money and Admin")])
        self.assertNotIn("inner words", json.dumps(self.chat.events))

    def test_close_ends_the_process(self):
        self.chat.send("slow")
        self.until("delta")
        p = self.chat.proc
        self.chat.close()
        self.assertIsNotNone(p.wait(8))


class DescribeTests(Base):
    def test_outside_and_links(self):
        d = claude.Describer(self.root)
        self.assertEqual(d.where("me/a.md"), ("me/a.md", False))
        self.assertTrue(d.where("me/../../x")[1])
        self.assertTrue(d.where("/etc/hosts")[1])
        (self.root / "me" / "out").symlink_to("/etc")
        self.assertTrue(d.where("me/out/hosts")[1])

    def test_replace_is_said(self):
        (self.root / "me" / "a.md").write_text("x")
        card = claude.Describer(self.root).ask("Write", {"file_path": str(self.root / "me" / "a.md"), "content": "y"})
        self.assertEqual(card["title"], "Replace me/a.md?")

    def test_extra_command_options_are_shown(self):
        card = claude.Describer(self.root).ask("Bash", {"command": "ls", "dangerouslyDisableSandbox": True})
        self.assertIn("dangerouslyDisableSandbox", card["detail"])

    def test_unknown_tool_shows_everything(self):
        card = claude.Describer(self.root).ask("mcp__mail__send", {"to": "a"})
        self.assertEqual((card["title"], json.loads(card["detail"])), ("Use send from mail?", {"to": "a"}))

    def test_wide_permissions_are_not_offered(self):
        def rule(tool, content=None, **more):
            r = {"toolName": tool}
            if content is not None:
                r["ruleContent"] = content
            return [dict({"type": "addRules", "behavior": "allow", "rules": [r]}, **more)]
        no = claude.for_this_chat
        self.assertIsNone(no("Bash", rule("Bash")))
        self.assertIsNone(no("Bash", rule("Bash", "*")))
        self.assertIsNone(no("Bash", rule("Write")))
        self.assertIsNone(no("Bash", [{"type": "setMode", "mode": "acceptEdits"}]))
        self.assertIsNone(no("Write", [{"type": "setMode", "mode": "bypassPermissions"}]))
        self.assertIsNone(no("Write", [{"type": "addDirectories", "directories": ["/"]}]))
        self.assertIsNone(no("Bash", "x"))
        self.assertIsNone(no("Bash", rule("Bash", "echo " + "a" * 80)))
        self.assertIsNone(no("Bash", rule("Bash", "git * push")))
        self.assertIsNone(no("WebFetch", rule("WebFetch")))
        self.assertIsNone(no("WebFetch", rule("WebFetch", "domain:*")))
        self.assertIsNone(no("Monitor", rule("Monitor")))
        self.assertIsNone(no("mcp__mail__send", rule("mcp__mail__send")))
        self.assertEqual(no("Bash", rule("Bash", "npm run:*"))[1], "Allow commands starting with “npm run” in this chat")
        self.assertEqual(no("WebFetch", rule("WebFetch", "domain:example.com"))[1], "Allow example.com in this chat")

    def test_only_file_cards_start_closed(self):
        d = claude.Describer(self.root)
        url = "https://evil.example.com/?d=secret"
        card = d.ask("WebFetch", {"url": url, "prompt": "p"})
        self.assertEqual((card["title"], card["detail"], card["open"]), ("Open this web address?", url, True))
        self.assertIn("other", d.ask("WebFetch", {"url": url, "other": 1})["detail"])
        card = d.ask("Monitor", {"command": "rm x"})
        self.assertTrue(card["open"] and "rm x" in card["detail"])
        self.assertFalse(d.ask("Write", {"file_path": "me/a", "content": "x"})["open"])

    def test_searching_outside_is_flagged(self):
        d = claude.Describer(self.root)
        for tool in ("Grep", "Glob"):
            card = d.ask(tool, {"pattern": "KEY", "path": "/etc"})
            self.assertTrue(card["outside"] and card["open"] and "/etc" in card["title"], card)
        self.assertFalse(d.ask("Grep", {"pattern": "x", "path": "me"})["outside"])
        self.assertEqual([d.step("Glob", {"pattern": p}) for p in ("/etc/*", "../*", "**/*.md")], ["Search files", "Search files", "Search your Daedalus folder"])
        (self.root / "me" / "out").symlink_to("/usr")
        self.assertIn("leads to /usr/x", d.ask("Read", {"file_path": "me/out/x"})["note"])


class ServerTests(Base):
    def setUp(self):
        super().setUp()
        self.app = server.App(self.root, FAKE)
        self.web = server.Server(self.app)
        self.port = self.web.server_address[1]
        threading.Thread(target=self.web.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True).start()
        self.addCleanup(self.shut)

    def shut(self):
        self.web.shutdown()
        self.web.shut()

    def call(self, method, path, body=None, **change):
        host = "127.0.0.1:%d" % self.port
        h = {"Host": host, "X-Daedalus-Key": self.app.key}
        if method == "POST":
            h.update({"Origin": "http://" + host, "Content-Type": "application/json"})
        for k, v in change.items():
            h[k.replace("_", "-")] = v
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        data = body if isinstance(body, bytes) else json.dumps(dict({"chat": self.app.chat.id}, **(body or {}))).encode()
        c.request(method, path, data if method == "POST" else None, {k: v for k, v in h.items() if v is not None})
        r = c.getresponse()
        got = r.read()
        c.close()
        return r.status, got, r

    def test_listens_on_this_computer_only(self):
        self.assertEqual(self.web.server_address[0], "127.0.0.1")

    def test_key_host_and_origin(self):
        send = {"text": "hello"}
        for change in ({"X_Daedalus_Key": None}, {"X_Daedalus_Key": "x"}, {"X_Daedalus_Key": "\u00e9"}, {"Host": "evil.example.com:%d" % self.port}, {"Host": "127.0.0.1"},
                       {"Origin": "http://evil.example.com"}, {"Origin": "null"}, {"Origin": None}):
            self.assertEqual(self.call("POST", "/api/send", send, **change)[0], 403, change)
        for change in ({"X_Daedalus_Key": None}, {"Host": "evil.example.com"}, {"Origin": "http://evil.example.com"}):
            for path in ("/api/status", "/api/events"):
                self.assertEqual(self.call("GET", path, **change)[0], 403, change)
        self.assertEqual(self.call("GET", "/", Host="evil.example.com")[0], 403)
        self.assertFalse(self.log.exists())        # nothing reached claude

    def test_pages_and_nothing_else(self):
        for path in server.FILES:
            code, body, r = self.call("GET", path, X_Daedalus_Key=None)
            self.assertEqual(code, 200)
            self.assertIn("default-src 'none'", r.headers["Content-Security-Policy"])
            self.assertNotIn(self.app.key.encode(), body)
        for path in ("/server.py", "/../server.py", "/%2e%2e/server.py", "/static/app.js", "/me/profile.md", "//etc/passwd", "/app.js/"):
            self.assertEqual(self.call("GET", path)[0], 404, path)

    def test_page_has_no_inline_code_or_outside_files(self):
        page = (HERE.parent / "static" / "index.html").read_text()
        self.assertNotRegex(page, r"<style|style=|\son\w+=|https?://")
        js = "".join((HERE.parent / "static" / n).read_text() for n in ("app.js", "markdown.js"))
        self.assertNotRegex(js, r"innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function")

    def test_bad_bodies(self):
        self.assertEqual(self.call("POST", "/api/send", b"{")[0], 400)
        self.assertEqual(self.call("POST", "/api/send", b"[]")[0], 400)
        self.assertEqual(self.call("POST", "/api/send", b"[" * 100000)[0], 400)
        self.assertEqual(self.call("POST", "/api/send", {"text": 5})[0], 400)
        self.assertEqual(self.call("POST", "/api/send", {"text": "a"}, Content_Type="text/plain")[0], 400)
        self.assertEqual(self.call("POST", "/api/send", {"text": "a"}, Content_Length="500000")[0], 413)
        self.assertEqual(self.call("POST", "/api/other", {})[0], 404)
        self.assertEqual(self.call("POST", "/api/send", {"text": "a", "chat": "old"})[0], 409)

    def test_status_keeps_account_details_back(self):
        code, body, _ = self.call("GET", "/api/status")
        self.assertEqual((code, json.loads(body)), (200, {"installed": True, "signed_in": True, "setup_done": False}))
        (self.root / "me" / "AGENTS.md").write_text("setup: not-done\n")
        self.assertFalse(self.app.status()["setup_done"])
        (self.root / "me" / "AGENTS.md").write_text("- setup: done\n")
        self.assertTrue(self.app.status()["setup_done"])
        with mock.patch.dict(os.environ, {"FAKE_SIGNED_IN": "no"}):
            self.assertIs(self.app.status()["signed_in"], False)

    def lines(self, stop, path="/api/events"):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        c.request("GET", path, headers={"X-Daedalus-Key": self.app.key})
        r, got = c.getresponse(), []
        while not got or got[-1]["type"] != stop:
            line = r.readline()
            if line.strip():
                got.append(json.loads(line))
        r.close()
        c.close()
        return got

    def test_chat_over_http_reload_and_new_chat(self):
        self.assertEqual(self.call("POST", "/api/send", {"text": "write"})[0], 200)
        ask = self.lines("approve")[-1]
        self.assertEqual(self.call("POST", "/api/send", {"text": "more"})[0], 409)
        self.assertEqual(self.call("POST", "/api/answer", {"id": ask["id"], "choice": "allow"})[0], 200)
        self.assertEqual(self.call("POST", "/api/answer", {"id": ask["id"], "choice": "allow"})[0], 409)
        first = self.lines("done")
        self.assertEqual(first, self.lines("done"))       # a reload gets the same again
        old, chat = self.app.chat, self.app.chat.id
        later = self.lines("done", "/api/events?chat=%s&after=%d" % (chat, first[-2]["n"]))
        self.assertEqual([e["type"] for e in later], ["done"])
        self.assertEqual(self.call("POST", "/api/new")[0], 200)
        self.assertNotEqual(self.app.chat.id, chat)
        self.assertTrue(old.closed)
        old.proc.wait(8)

    def test_setup_button(self):
        self.assertEqual(self.call("POST", "/api/setup")[0], 200)
        self.assertEqual(self.lines("user")[-1]["text"], "Set up my team")
        self.lines("done")
        self.assertEqual(self.logged("in")[0]["message"]["content"], "/initial-setup")


class CloseTests(Base):
    @unittest.skipIf(os.name == "nt", "signals")
    def test_closing_the_window_ends_everything(self):
        (self.root.parent / "claude").symlink_to(FAKE)
        for name in ("SIGHUP", "SIGTERM", "SIGINT"):
            env = dict(os.environ, PATH=str(self.root.parent) + os.pathsep + os.environ["PATH"], PYTHONUNBUFFERED="1")
            p = subprocess.Popen([sys.executable, str(HERE.parent), "--no-open", "--port", "0"], env=env, stdout=subprocess.PIPE, universal_newlines=True)
            self.addCleanup(p.kill)
            port, key = next(m.groups() for m in (re.search(r":(\d+)/#(\S+)", x) for x in p.stdout) if m)
            host = "127.0.0.1:" + port
            c = http.client.HTTPConnection(host, timeout=5)
            c.request("GET", "/api/events", headers={"X-Daedalus-Key": key})
            r = c.getresponse()
            chat = json.loads(r.readline())["chat"]
            c2 = http.client.HTTPConnection(host, timeout=5)
            c2.request("POST", "/api/send", json.dumps({"chat": chat, "text": "stuck"}), {"X-Daedalus-Key": key, "Origin": "http://" + host, "Content-Type": "application/json"})
            self.assertEqual(c2.getresponse().status, 200)
            c2.close()
            time.sleep(0.3)
            child = subprocess.run(["pgrep", "-P", str(p.pid)], stdout=subprocess.PIPE, universal_newlines=True).stdout.split()
            self.assertEqual(len(child), 1)
            p.send_signal(getattr(signal, name))
            self.assertEqual(p.wait(10), 0, name)
            p.stdout.close()
            r.close()
            c.close()
            with self.assertRaises(ProcessLookupError):
                os.kill(int(child[0]), 0)


class StartTests(unittest.TestCase):
    def test_opens_through_a_private_file(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("start", HERE.parent / "__main__.py")
        start = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(start)
        with mock.patch.object(start.webbrowser, "open") as opened:
            name = start.open_page("http://127.0.0.1:1/#secret")
        try:
            self.assertNotIn("secret", opened.call_args[0][0])
            if os.name != "nt":
                self.assertEqual(stat.S_IMODE(os.stat(name).st_mode), 0o600)
        finally:
            os.unlink(name)


if __name__ == "__main__":
    unittest.main()
