import { icon } from "/icons.js";
import { markdown } from "/markdown.js";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.flat().filter((k) => k != null)); return e; };
const button = (cls, kids, run) => { const b = el("button", cls, kids); b.type = "button"; b.onclick = run; return b; };
const small = () => innerWidth <= 760;
const thread = $("thread");

// ---- the key: comes in after the # in the link, then stays in this tab only
if (location.hash.length > 20) { sessionStorage.setItem("key", location.hash.slice(1)); history.replaceState(null, "", "/"); }
const headers = { "X-Daedalus-Key": sessionStorage.getItem("key") || "" };
async function post(path, body) {
  try { return await fetch("/api/" + path, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ ...body, chat }) }); } catch { return { ok: false, status: 0 }; }
}

// ---- state, rebuilt from the server's events, so a reload loses nothing
let chat = "", last = 0, busy = false, ready = false, setUp = true, steps = null, live = null;
const texts = new Map(), asks = new Map();

const atEnd = () => thread.scrollHeight - thread.scrollTop - thread.clientHeight < 90;
function put(node) { const stick = atEnd(); if (live) live.before(node); else thread.append(node); if (stick) thread.scrollTop = thread.scrollHeight; return node; }
function showCard(card) {       // a card taller than the window opens at its top
  put(card);
  if (card.offsetHeight > thread.clientHeight - 24) thread.scrollTop += card.getBoundingClientRect().top - thread.getBoundingClientRect().top - 12;
  return card;
}
function working(on) {
  if (on && !live) { live = el("div", "a", el("p", "live", "Thinking")); thread.append(live); thread.scrollTop = thread.scrollHeight; }
  if (!on && live) { live.remove(); live = null; }
}
function endSteps() {
  if (!steps) return;
  const n = steps.list.children.length;
  steps.label.textContent = n === 1 ? "1 step" : n + " steps";
  steps = null;
}
function refresh() {
  const started = thread.childElementCount > 0, need = asks.size > 0;
  $("chat").className = started ? "" : "home";
  if (live) live.hidden = need;
  const s = $("send");
  s.replaceChildren(icon(busy ? "stop" : "up"));
  s.setAttribute("aria-label", busy ? "Stop" : "Send");
  s.disabled = !ready || (!busy && !$("msg").value.trim());
  $("group").hidden = $("now").hidden = !started;
  $("state").className = need ? "dot" : busy ? "spin" : "";
  $("group").textContent = need ? "Needs you" : "This chat";
  $("sugg").hidden = started || setUp || !ready;
  document.title = (need ? "(" + asks.size + ") " : "") + "Daedalus";
}
function clear() {
  thread.replaceChildren(); texts.clear(); asks.clear(); steps = null; live = null; busy = false; last = 0;
  $("title").textContent = ""; $("name").textContent = "New chat";
}

const note = (name, text) => el("div", "res", icon(name), text);
const on = {
  user(e) {
    if (!$("title").textContent) $("title").textContent = $("name").textContent = e.text.slice(0, 60);
    endSteps(); put(el("div", "u", el("div", "", e.text))); busy = true; working(true); thread.scrollTop = thread.scrollHeight;
  },
  delta(e) {
    let t = texts.get(e.block);
    if (!t) { endSteps(); t = { raw: "", node: put(el("div", "a")) }; texts.set(e.block, t); }
    t.raw += e.text;
    if (!t.due) t.due = requestAnimationFrame(() => { t.due = 0; const stick = atEnd(); t.node.replaceChildren(...markdown(t.raw)); if (stick) thread.scrollTop = thread.scrollHeight; });
  },
  text(e) {
    let t = texts.get(e.block);
    if (!t) { if (!e.text.trim()) return; endSteps(); t = { node: put(el("div", "a")) }; texts.set(e.block, t); }
    cancelAnimationFrame(t.due); t.raw = e.text;
    t.node.replaceChildren(...markdown(e.text));
  },
  step(e) {
    if (!steps) {
      const label = el("span"), list = el("ul"), box = el("details", "steps", el("summary", "", label, icon("right")), list);
      steps = { label, list }; put(box);
    }
    const line = (e.who ? e.who + ": " : "") + e.text;
    steps.label.textContent = line; steps.list.append(el("li", "", line));
  },
  approve(e) { endSteps(); asks.set(e.id, showCard(approval(e))); tell("Needs you: " + e.title); },
  question(e) { endSteps(); asks.set(e.id, showCard(questions(e))); tell("Needs you: a question"); },
  answered(e) { const card = asks.get(e.id); asks.delete(e.id); if (card) card.replaceWith(note(e.ok ? "ok" : "x", e.how + (card.dataset.short ? ": " + card.dataset.short : ""))); },
  done(e) { endSteps(); busy = false; working(false); if (e.stopped) put(note("stop", "You stopped this")); else tell("Reply finished"); checkSetup(); },
  error(e) { endSteps(); busy = false; working(false); put(el("div", "oops", el("p", "", e.text), e.detail ? el("pre", "", e.detail) : null)); tell(e.text); },
};
const tell = (t) => { $("live").textContent = t; };

// ---- cards
function send(card, body) {
  card.querySelectorAll("button,input").forEach((b) => { b.disabled = true; });
  post("answer", body).then((r) => { if (!r.ok) card.querySelectorAll("button,input").forEach((b) => { b.disabled = false; }); });
}
function approval(e) {
  const pre = el("pre", "", e.detail);
  pre.tabIndex = 0;
  const many = el("p", "many", "This is long. Scroll to read it all.");
  requestAnimationFrame(() => { many.hidden = pre.scrollHeight <= pre.clientHeight + 4; });
  const card = el("div", "ask", el("div", "t", el("h2", "", e.title), e.note ? el("p", "", e.note) : null,
    e.says ? el("p", "", "Claude describes it as: " + e.says) : null,
    e.outside ? el("p", "warn", "This is outside your Daedalus folder.") : null),
  e.open ? many : null,
  e.open ? pre : el("details", "", el("summary", "", "See exactly what"), pre),
  el("div", "go", button("b", "No", () => send(card, { id: e.id, choice: "deny" })),
    e.chat ? button("b", e.chat, () => send(card, { id: e.id, choice: "chat" })) : null,
    button("b k", "Allow once", () => send(card, { id: e.id, choice: "allow" }))));
  card.dataset.short = e.short;
  return card;
}
let made = 0;
function questions(e) {
  const go = button("b k", "Continue", () => {
    const answers = {};
    parts.forEach((p, i) => { answers[e.questions[i].question] = p.value(); });
    send(card, { id: e.id, choice: "allow", answers });
  });
  const check = () => { go.disabled = !parts.every((p) => p.value()); };
  const parts = e.questions.map((q) => {
    const name = "q" + ++made, kind = q.multi ? "checkbox" : "radio";
    const pick = (label, desc) => { const i = el("input"); i.type = kind; i.name = name; i.value = label; i.onchange = check; return { i, row: el("label", "opt", i, el("span", "", label, desc ? el("small", "", desc) : null)) }; };
    const opts = q.options.map((o) => pick(o.label, o.description));
    const mine = el("input"), other = el("input");
    other.type = kind; other.name = name; other.setAttribute("aria-label", "Something else"); other.onchange = () => { check(); if (other.checked) mine.focus(); };
    mine.type = "text"; mine.placeholder = "Something else"; mine.maxLength = 3000; mine.setAttribute("aria-label", "Your own answer");
    mine.oninput = () => { other.checked = !!mine.value.trim() || (kind === "radio" && other.checked); check(); };
    mine.onkeydown = (k) => { if (k.key === "Enter" && !k.isComposing) { k.preventDefault(); if (!go.disabled) go.click(); } };
    const node = el("div", "q", el("div", "t", el("h2", "", q.question), q.multi ? el("p", "", "Choose any that fit.") : null), ...opts.map((o) => o.row), el("div", "opt", other, el("span", "", mine)));
    node.setAttribute("role", "group"); node.setAttribute("aria-label", q.question);
    return { node, value: () => [...opts.filter((o) => o.i.checked).map((o) => o.i.value), ...(other.checked && mine.value.trim() ? [mine.value.trim()] : [])].join(", ") };
  });
  go.disabled = true;
  const card = el("div", "ask", ...parts.map((p) => p.node), el("div", "go", button("b", "Skip", () => send(card, { id: e.id, choice: "deny" })), go));
  return card;
}

// ---- start-up
function gate(title, lines, again) {
  ready = false;
  document.querySelector(".gate")?.remove();
  $("chat").hidden = true;
  document.querySelector("main").append(el("div", "gate", el("h2", "", title), ...lines, again ? button("b k", "Check again", start) : null));
}
async function status() {
  const r = await fetch("/api/status", { headers });
  if (r.status === 403) return gate("Open Daedalus from its link", [el("p", "", "For your safety this page only opens from the private link shown in the window where you started Daedalus. Copy that link and open it here.")]);
  return r.json();
}
async function checkSetup() { try { const s = await status(); if (s) { setUp = s.setup_done; refresh(); } } catch { /* the stream reports a lost connection */ } }
async function start() {
  let s;
  try { s = await status(); } catch { return gate("Daedalus is not running", [el("p", "", "Start it again in its window, then open the new link.")]); }
  if (!s) return;
  if (!s.installed) {
    const a = el("a", "", "code.claude.com/docs"); a.href = "https://code.claude.com/docs/en/setup"; a.target = "_blank"; a.rel = "noopener noreferrer";
    return gate("First, install Claude Code", [el("p", "", "Daedalus uses the copy of Claude Code on your computer. The steps are at ", a, ".")], true);
  }
  if (s.signed_in === false) return gate("Sign in to Claude Code", [el("ol", "", el("li", "", "Open a new terminal window."), el("li", "", "Type ", el("code", "", "claude"), " and press Enter."), el("li", "", "Follow the steps to sign in, then come back here."))], true);
  document.querySelector(".gate")?.remove(); $("chat").hidden = false;
  ready = true; setUp = s.setup_done;
  $("hint").hidden = setUp;
  $("hint").textContent = "Set up your team first. It asks a few short questions and builds nothing until you approve the plan.";
  $("sugg").replaceChildren();
  refresh();
  if (!setUp) { $("sugg").hidden = false; $("sugg").append(button("b k", "Set up my team", () => post("setup", {}))); }
  if (!small()) $("msg").focus();
  if (!streaming) listen();
}

let streaming = false;
async function listen() {
  streaming = true;
  for (let wait = 500; ; wait = Math.min(wait * 2, 8000)) {
    try {
      const r = await fetch(`/api/events?chat=${encodeURIComponent(chat)}&after=${last}`, { headers });
      if (r.status === 403) { streaming = false; return void status(); }
      if (!r.ok) throw new Error();
      document.querySelector(".gone")?.remove();
      wait = 500;
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let left = ""; ;) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (left + value).split("\n");
        left = lines.pop();
        for (const l of lines) if (l) take(JSON.parse(l));
        refresh();
      }
    } catch { /* try again below */ }
    if (!document.querySelector(".gone") && wait > 500) document.querySelector(".bar").append(el("span", "gone sm soft", "Not connected. Is Daedalus still running?"));
    await new Promise((f) => setTimeout(f, wait));
  }
}
function take(e) {
  if (e.type === "chat") { if (chat !== e.chat) { chat = e.chat; clear(); if (!setUp) start(); } return; }
  if (e.n <= last) return;
  last = e.n; on[e.type]?.(e);
}

// ---- controls
$("msg").oninput = () => { refresh(); $("full").hidden = $("msg").value.length < $("msg").maxLength; };
$("msg").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!busy) $("box").requestSubmit(); } };
$("box").onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return void post("stop", {});
  const text = $("msg").value.trim();
  if (!text || !ready) return;
  $("msg").value = ""; refresh();
  const r = await post("send", { text });
  if (!r.ok && !$("msg").value) { $("msg").value = text; if (thread.childElementCount) put(note("x", "That was not sent. Try again.")); else { $("hint").hidden = false; $("hint").textContent = "That was not sent. Try again."; } refresh(); }
};
$("new").onclick = async () => {
  if ((busy || asks.size) && !confirm("This chat is still working. Stop it and start a new one?")) return;
  await post("new", {}); if (small()) document.body.classList.add("shut"); $("msg").focus();
};
$("close").onclick = $("veil").onclick = () => document.body.classList.add("shut");
$("open").onclick = () => document.body.classList.remove("shut");

const dark = matchMedia("(prefers-color-scheme:dark)");
function look(p) {
  localStorage.setItem("look", p);
  document.documentElement.dataset.theme = (p === "System" ? dark.matches : p === "Dark") ? "dark" : "light";
  $("look").replaceChildren(...["System", "Light", "Dark"].map((x) => { const b = button("", x, () => look(x)); b.setAttribute("aria-pressed", x === p); return b; }));
}
dark.onchange = () => look(localStorage.getItem("look") || "System");
look(localStorage.getItem("look") || "System");

$("mark").append(icon("mark"), "Daedalus"); $("new").append(icon("edit"), el("span", "", "New chat"));
$("close").append(icon("side")); $("open").append(icon("side"));
if (small()) document.body.classList.add("shut");
refresh(); start();
