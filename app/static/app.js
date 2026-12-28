import { icon } from "/icons.js";
import { markdown } from "/markdown.js";
import { GODS } from "/gods.js";
import { COLOUR, COSTUMES, HAIR, ROOM, SKIN, STATE_WORDS, look as dress, ours, portrait, stage, usual } from "/world.js";
import { TIP, able, listen as hearing } from "/voice.js";
import { drawn, filesPage } from "/files.js";
import { guide } from "/guide.js";
import { welcome } from "/welcome.js";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.flat().filter((k) => k != null)); return e; };
const button = (cls, kids, run) => { const b = el("button", cls, kids); b.type = "button"; b.onclick = run; return b; };
const small = () => innerWidth <= 760;
const thread = $("thread");

// ---- the key: comes in after the # in the link, then stays in this tab only
if (location.hash.length > 20) { sessionStorage.setItem("key", location.hash.slice(1)); history.replaceState(null, "", "/"); }
const headers = { "X-Daedalus-Key": sessionStorage.getItem("key") || "" };
async function post(path, body) {
  try { return await fetch("/api/" + path, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ chat, ...body }) }); } catch { return { ok: false, status: 0 }; }
}

const arrive = async (r, mine = going) => { const id = (await r.json()).chat, late = mine !== going; show(id, late); return late; };      // late: you have opened something else since

// ---- state, rebuilt from the server's events, so a reload loses nothing
let chat = sessionStorage.getItem("chat") || "", chats = [], last = 0, busy = false, ready = false, setUp = true, steps = null, live = null;
const texts = new Map(), asks = new Map(), typed = new Map();        // typed: what is still in the message box of each chat

function show(id, stay) {     // go to another chat. The one you leave carries on by itself. stay: keep the view that is open
  if (!stay) leave();
  if (id === chat) return;
  typed.set(chat, $("msg").value); follow(id);
  $("msg").value = typed.get(id) || ""; drawTray(); stream?.abort();
}
function follow(id) { hush(); chat = id; sessionStorage.setItem("chat", id); clear(); document.querySelector(".gate")?.remove(); $("chat").hidden = greeting; start(); drawList(); }

// ---- the sidebar
const AGO = [["Today", 0], ["Yesterday", 1], ["Last 7 days", 7], ["Older", Infinity]];
function drawList() {
  const day = new Date().setHours(0, 0, 0, 0) / 1000, groups = new Map();
  for (const c of chats) {
    const days = c.at >= day ? 0 : Math.ceil((day - c.at) / 86400);
    const g = c.state === "need" ? "Needs you" : AGO.find(([, most]) => days <= most)[0];
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(c);
  }
  const at = document.activeElement?.dataset?.chat;
  $("list").replaceChildren(...["Needs you", ...AGO.map(([g]) => g)].filter((g) => groups.has(g)).flatMap((g) => [el("h2", "", g), ...groups.get(g).map((c) => {
    const words = c.state === "need" ? "needs you" : c.state === "busy" ? "working" : "";
    const go = button("it", [el("span", "", c.title), words ? el("i", c.state === "need" ? "dot" : "spin") : null], () => { if (small()) document.body.classList.add("shut"); show(c.id); });
    go.dataset.chat = c.id; go.setAttribute("aria-label", c.title + (words ? ", " + words : ""));
    if (c.id === chat && !document.body.classList.contains("away")) go.setAttribute("aria-current", "page");
    const bin = button("ib bin", icon("x"), () => remove(c)); bin.setAttribute("aria-label", "Delete " + c.title);
    return el("div", "chatrow", go, bin);
  })]));
  if (at) document.querySelector(`[data-chat="${at}"]`)?.focus();
}
async function remove(c) {
  leave();
  if (!await sure("Delete “" + c.title + "”? You cannot get it back.", "Keep it", "Delete")) return;
  const r = await post("delete", { chat: c.id });
  if (!r.ok) return void say("That chat was not deleted. Try again.");
  typed.delete(c.id); trays.delete(c.id); tell("Deleted");
}
function hear(now) {        // the server's list of chats has changed
  const waited = new Set(chats.filter((c) => c.state === "need").map((c) => c.id));
  for (const c of now) if (c.state === "need" && !waited.has(c.id) && c.id !== chat) tell("Needs you: " + c.title);
  chats = now; drawList(); drawTeam();
}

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
  s.disabled = !ready || (!busy && (loading > 0 || !$("msg").value.trim() && !tray().length));
  label();
  $("sugg").hidden = started || setUp || !ready;
  const wait = chats.filter((c) => c.state === "need" && c.id !== chat).length + (need ? 1 : 0);
  document.title = (wait ? "(" + wait + ") " : "") + "Daedalus";
}
function clear() {
  shutSure(false);
  thread.replaceChildren(); texts.clear(); asks.clear(); steps = null; live = null; busy = false; last = 0;
  $("title").textContent = "";
}

// ---- a small question in the page, never a browser pop-up
let shutSure = () => {};
function sure(text, no, yes) {
  shutSure(false); shutMenu();
  if (small()) document.body.classList.add("shut");
  return new Promise((then) => {
    const keep = button("b", no, () => shutSure(false)), strip = el("div", "sure", el("p", "", text), el("div", "go", keep, button("b k", yes, () => shutSure(true))));
    strip.setAttribute("role", "group"); strip.setAttribute("aria-label", text);
    strip.onkeydown = (k) => { if (k.key === "Escape") shutSure(false); };
    shutSure = (yes) => { shutSure = () => {}; const here = strip.contains(document.activeElement); strip.remove(); if (here) $("msg").focus(); then(yes); };
    const gate = document.querySelector(".gate");
    if (gate) gate.append(strip); else $("box").before(strip);
    keep.focus(); tell(text);
  });
}

const note = (name, text) => el("div", "res", icon(name), text);
function say(t) { if (thread.childElementCount) put(note("x", t)); else { $("hint").hidden = false; $("hint").textContent = t; } tell(t); }      // a problem, in words, in the page
const on = {
  user(e) {
    shutSure(false);        // sending a message is a way to say keep
    if (!$("title").textContent) $("title").textContent = e.text.slice(0, 60);
    endSteps(); put(el("div", "u", el("div", "", e.text), e.files?.length ? el("div", "sent", e.files.map((f) => button("chip2", [icon(PHOTO.test(f) ? "photo" : "page"), el("span", "", f.split("/").pop())], () => browse(f)))) : null)); busy = true; working(true); thread.scrollTop = thread.scrollHeight;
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
  notice(e) { put(note("x", e.text)); tell(e.text); status().then(label).catch(() => {}); },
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
  new ResizeObserver(() => { many.hidden = pre.scrollHeight <= pre.clientHeight + 4; }).observe(pre);      // again when a hidden chat is shown
  const card = el("div", "ask", el("div", "t", el("h2", "", e.title), e.plain?.length ? el("ul", "what", e.plain.map((x) => el("li", "", x))) : null, e.note ? el("p", "", e.note) : null,
    e.says ? el("p", "", ai.name + " describes it as: " + e.says) : null,
    e.outside ? el("p", "warn", "This is outside your Daedalus folder.") : null, e.warn ? el("p", "warn", e.warn) : null),
  e.open ? many : null,
  e.open ? pre : el("details", "", el("summary", "", e.short.startsWith("Run ") ? "See the exact command" : "See exactly what"), pre),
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

// ---- your team, as people you can see. They only show what is going on in your chats
const GUIDE = { id: "_guide", name: "Guide", about: "The AI that you talk to. It hands work to the others, and does small jobs itself." };
let crew = null, scene = null, picked = null;
function doing(id) {        // {state, chat}: what this agent does now, from the list of chats
  const known = new Set(crew.agents.map((a) => a.id));
  const mine = chats.filter((c) => c.state && (id === GUIDE.id ? !c.agents.some((a) => known.has(a)) : c.agents.includes(id)));
  const c = mine.find((x) => x.state === "need") || mine[0];
  return { state: !c ? "rest" : c.state === "need" ? "need" : "work", chat: c };
}
function lookOf(id) {
  const own = crew.looks.myth?.[id] || {}, known = Object.hasOwn(COSTUMES, own.costume || ""), is = ours(id) ? cast().get(id) : known ? own.costume : usual(id);      // a costume from an older version is gone
  return known && is !== own.costume ? { costume: is } : { ...own, costume: is };
}
function cast() {      // who is which god. Never two the same: what you chose comes first, then the usual one, then anyone who is left
  const got = new Map(), ids = [...crew.agents.map((a) => a.id), GUIDE.id].filter(ours), left = (x) => Object.hasOwn(COSTUMES, x || "") && ![...got.values()].includes(x);
  for (const id of ids) { const x = crew.looks.myth?.[id]?.costume; if (left(x)) got.set(id, x); }
  for (const id of ids) if (!got.has(id) && left(usual(id))) got.set(id, usual(id));
  for (const id of ids) if (!got.has(id)) got.set(id, Object.keys(COSTUMES).find(left));
  return got;
}
/** The agents that a message calls by the name of their god, so that the AI knows who is meant. */
async function meant(text) {      // whatever goes wrong here, the message itself must still go
  try {
    await saving; const r = await fetch("/api/team", { headers }); if (!r.ok) return [];
    crew = await r.json(); return [...cast()].filter(([, x]) => new RegExp("\\b" + GODS[x].name + "\\b", "i").test(text)).map(([id, x]) => ({ id, name: GODS[x].name }));
  } catch { return []; }
}
const godOf = (a) => GODS[lookOf(a.id).costume], called = (a) => ours(a.id) ? godOf(a).name : a.name;      // an agent that you made keeps the name you gave it
let motto = null;
function meet(id) { picked = id; const a = [...crew.agents, GUIDE].find((x) => x.id === id), l = a && godOf(a).lines; motto = l && l[Math.random() * l.length | 0]; drawTeam(); scene.greet(id); }
function drawTeam() {
  if ($("world").hidden || !crew) return;
  const all = [...crew.agents.filter((a) => !a.yours), GUIDE, ...crew.agents.filter((a) => a.yours)], now = document.activeElement?.dataset?.agent;
  // when not everybody fits, the ones who need you come first, then the ones at work
  const rank = { need: 0, work: 1, rest: 2 }, seen = all.length > ROOM ? [...all].sort((a, b) => rank[doing(a.id).state] - rank[doing(b.id).state]) : all;
  $("more").textContent = all.length > ROOM ? all.length - ROOM + " more are in the list below." : "";
  scene.show(seen.map((a) => ({ id: a.id, name: called(a), look: dress(lookOf(a.id)), state: doing(a.id).state })), picked);
  $("people").replaceChildren(...all.map((a) => {
    const d = doing(a.id), b = button("it", [portrait(dress(lookOf(a.id)), 44, true), el("span", "", called(a), el("small", "of", godOf(a).of), el("small", "", (ours(a.id) ? a.name + " · " : "") + STATE_WORDS[d.state] + (d.chat ? ": " + d.chat.title : ""))), d.state === "rest" ? null : el("i", d.state === "need" ? "dot" : "spin")], () => meet(a.id));
    b.dataset.agent = a.id; b.setAttribute("aria-pressed", a.id === picked); return b;
  }));
  if (now) document.querySelector(`[data-agent="${now}"]`)?.focus();
  const a = all.find((x) => x.id === picked), d = a && doing(a.id);
  if (!a) return void $("person").replaceChildren(el("p", "soft", "Choose someone to read who they are, talk to them, or change how they look."));
  const own = lookOf(a.id), set = (more) => { const w = crew.looks.myth ||= {}; w[a.id] = { ...w[a.id], ...more }; keepLooks(); };
  const row = (title, list, key, now_) => el("div", "row", el("p", "sm soft", title), el("div", "dots", list.map((col, i) => { const b = button("sw", "", () => set({ [key]: i })); b.style.background = col; b.setAttribute("aria-label", title + " " + (i + 1)); b.setAttribute("aria-pressed", i === now_); return b; })));
  const k = COSTUMES[own.costume], label = (b) => b?.getAttribute("aria-label") || b?.textContent, at = $("person").contains(document.activeElement) && label(document.activeElement);
  const god = godOf(a), fact = (title, text) => el("p", "fact", el("span", "soft", title), el("span", "", text));
  const become = (x) => { const other = ours(a.id) && all.find((o) => o !== a && ours(o.id) && lookOf(o.id).costume === x); if (other) crew.looks.myth = { ...crew.looks.myth, [other.id]: { costume: own.costume } }; motto = GODS[x].lines[0]; set({ costume: x, skin: undefined, hair: undefined, colour: undefined }); };      // two who swap, so that nobody is there twice
  $("person").replaceChildren(el("h2", "", called(a)), el("p", "soft", (ours(a.id) ? "" : "Looks like " + god.name + ". ") + god.of + ". " + god.also + "."), motto && d.state === "rest" ? el("p", "motto", "“" + motto + "”") : "",
    el("div", "facts", fact("Job", a.name + ". " + a.about), fact("In the myths", god.myth), fact("Signs", god.signs)),
    el("div", "go", d.chat ? button("b k", d.state === "need" ? "Answer" : "Open the chat", () => show(d.chat.id)) : button("b k", "Talk to " + called(a), () => talk(a)), button("b", "New colours", () => set({ skin: Math.random() * 5 | 0, hair: Math.random() * HAIR.length | 0, colour: Math.random() * COLOUR.length | 0 }))),
    el("div", "row", el("p", "sm soft", ours(a.id) ? "Be another god" : "Look like"), el("div", "wear", Object.keys(COSTUMES).map((x) => { const b = button("", [portrait(dress({ costume: x }), 76), el("span", "", GODS[x].name)], () => become(x)); b.title = GODS[x].name + ", " + GODS[x].of; b.setAttribute("aria-label", GODS[x].name); b.setAttribute("aria-pressed", x === own.costume); return b; }))),
    row("Main colour", COLOUR, "colour", own.colour ?? k.colour), row("Skin", SKIN, "skin", own.skin ?? k.skin), row("Hair", HAIR, "hair", own.hair ?? k.hair));
  if (at) [...$("person").querySelectorAll("button")].find((b) => label(b) === at)?.focus();
}
const LEGEND = $("legend").textContent; let saving = Promise.resolve();
function keepLooks() {      // one at a time and always the newest, so that quick changes cannot overtake each other
  drawTeam(); saving = saving.then(async () => { const r = await post("look", { world: "myth", looks: crew.looks }); $("legend").textContent = r.ok ? LEGEND : "That was not saved. Try again."; });
}
async function talk(a) {
  const r = await post("new", {}); if (!r.ok) return;
  await arrive(r); if (a !== GUIDE) $("msg").value = "Ask " + (ours(a.id) ? called(a) : "the " + a.name) + " to " + $("msg").value; refresh(); $("msg").focus();      // never lose what was typed
}
async function visit() {
  if (!$("papers").hidden) leave();
  if (document.body.classList.contains("touring")) leaveTour();
  shutMenu(); shutSure(false); hush(); const mine = ++going;
  await saving; let got; try { got = await (await fetch("/api/team", { headers })).json(); } catch { return tell("Daedalus is not answering."); }
  if (mine !== going) return;       // you have chosen something else since
  crew = got;
  document.body.classList.add("away"); if (small()) document.body.classList.add("shut");
  $("world").hidden = false; $("team").setAttribute("aria-current", "page"); drawList();
  scene ||= stage($("stage"), (id) => { meet(id); $("person").scrollIntoView({ block: "nearest" }); });
  drawTeam(); scene.play(true);
}
let going = 0;      // counts every change of view, so that a slow answer never opens an old one
function leave() { going++; if (document.body.classList.contains("touring")) leaveTour(); if (!document.body.classList.contains("away")) return; $("world").hidden = $("papers").hidden = true; document.body.classList.remove("away"); $("team").removeAttribute("aria-current"); $("files").removeAttribute("aria-current"); scene?.play(false); drawList(); }

// ---- photos and documents that go with a message
const trays = new Map(), PHOTO = /\.(png|jpe?g|gif|webp)$/i, MOST = 6; let loading = 0;
const became = new Map(), home = (id) => { while (became.has(id)) id = became.get(id); return id; };       // an empty chat can be replaced by another one
function carry(from, to) { if (from === to || !from) return; became.set(from, to); became.delete(to); if (trays.has(from)) { trays.set(to, [...(trays.get(to) || []), ...trays.get(from)].slice(0, MOST)); trays.delete(from); } }
/** Another AI, model or key gives an empty chat a new name. What was typed and added goes with it. */
async function swap(r, from) { const id = (await r.json()).chat; if (id !== chat && home(from) === chat && !thread.childElementCount && !chats.some((c) => c.id === chat)) { carry(chat, id); typed.set(id, $("msg").value); } show(id); }
const tray = () => trays.get(chat) || [];
function drawTray() {
  const wait = loading ? el("span", "chip2", el("i", "spin"), el("span", "", "Adding…")) : null;
  $("tray").replaceChildren(...tray().map((f) => {
    const off = button("ib", icon("x"), async () => { trays.set(chat, tray().filter((x) => x !== f)); drawTray(); $("msg").focus(); if (f.fresh) post("drop", { path: f.path }); });
    off.setAttribute("aria-label", "Take off " + f.name); return el("span", "chip2", f.small || icon(PHOTO.test(f.name) ? "photo" : "page"), el("span", "", f.name), off);
  }), ...(wait ? [wait] : [])); $("tray").hidden = !$("tray").childElementCount; refresh();
}
const words = (t) => { $("full").hidden = !t; $("full").textContent = t || FULL; }, FULL = $("full").textContent;
async function addFiles(files) {
  const from = chat, mine = () => home(from); files = [...files]; if (!files.length || !ready) return; words("");
  const wrong = [], room = MOST - tray().length; if (files.length > room) wrong.push("You can add " + MOST + " files to one message.");
  for (const f of files.slice(0, Math.max(0, room))) {
    loading++; drawTray();
    try {
      const r = await fetch("/api/add", { method: "POST", headers: { ...headers, "Content-Type": "application/octet-stream", "X-Name": encodeURIComponent(f.name || "picture.png") }, body: f }), got = await r.json(), small = r.ok && PHOTO.test(got.name) ? await drawn(f, 36, true) : null;
      if (r.ok && (trays.get(mine()) || []).length >= MOST) { wrong[0] = "You can add " + MOST + " files to one message."; post("drop", { path: got.path }); } else if (r.ok) trays.set(mine(), [...(trays.get(mine()) || []), { path: got.path, name: got.name, fresh: true, small }]); else wrong.push(got.error || f.name + " was not added.");
    } catch { wrong.push((f.name || "That file") + " was not added. The most is 25 MB."); }
    loading--; if (mine() === chat) drawTray(); else refresh();
  }
  if (wrong.length) { words(wrong.join(" ")); tell(wrong.join(" ")); } $("msg").focus();
}
$("add").append(icon("clip")); $("add").onclick = () => $("chosen").click(); $("chosen").onchange = () => { addFiles($("chosen").files); $("chosen").value = ""; };
$("msg").onpaste = (e) => { if (e.clipboardData.files.length && !e.clipboardData.getData("text/plain")) { e.preventDefault(); addFiles(e.clipboardData.files); } };
const holds = (e) => e.dataTransfer?.types.includes("Files"), here = () => ready && !document.body.classList.contains("away") && !greeting;
addEventListener("dragover", (e) => { if (holds(e)) { e.preventDefault(); e.dataTransfer.dropEffect = here() ? "copy" : "none"; $("box").classList.toggle("drop", here()); } });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) $("box").classList.remove("drop"); });
addEventListener("drop", (e) => { if (holds(e)) { e.preventDefault(); $("box").classList.remove("drop"); if (here()) addFiles(e.dataTransfer.files); } });

// ---- the files your team has made
let papers = null;
async function browse(path) {
  leave(); shutMenu(); shutSure(false); hush(); const mine = going;
  papers ||= filesPage($("papers"), { el, button, icon, post, get: (p) => fetch("/api/" + p, { headers }),
    ask: async (f) => { leave(); const at = going, r = await post("new", {}); if (!r.ok || await arrive(r, at)) return; if (!tray().some((x) => x.path === f.path)) { if (tray().length >= MOST) words("You can add " + MOST + " files to one message."); else trays.set(chat, [...tray(), { path: f.path, name: f.name }]); } drawTray(); $("msg").focus(); } });
  const opened = papers.open(path).then(() => true, () => false); if (!await opened) return tell("Daedalus is not answering.");
  if (mine !== going) return;
  document.body.classList.add("away"); if (small()) document.body.classList.add("shut"); $("papers").hidden = false; $("files").setAttribute("aria-current", "page"); drawList();
}

// ---- speaking instead of typing
let quiet = null;       // stops the microphone that is on
function hush() { const q = quiet; quiet = null; q?.(); }       // forgotten at once, so the next press starts a new one
function micFor(box, tell) {
  const b = button("ib mic", icon("mic"), async () => {
    if (quiet) return void hush();
    b.setAttribute("aria-pressed", "true");
    const mine = quiet = await hearing(box, (text, on) => { if (text !== null) tell(text); if (!on) { if (quiet === mine) quiet = null; b.setAttribute("aria-pressed", "false"); } });
  });
  b.setAttribute("aria-label", "Speak instead of typing"); b.setAttribute("aria-pressed", "false"); return b;
}
function mic(box) {     // for the welcome pages: a button if this browser can listen privately, or a tip
  const line = el("p", "sm soft", TIP), row = el("div", "microw", line);
  able().then((a) => { if (a === "no") return; line.textContent = "Speak instead of typing. The sound stays on this computer."; row.prepend(micFor(box, (t) => { line.textContent = t || "Speak instead of typing. The sound stays on this computer."; })); });
  return row;
}

// ---- the first visit
let greeting = false, later = false;
async function greet() {
  if (greeting) return; greeting = true; leave(); shutMenu();
  document.querySelector(".gate")?.remove(); document.body.classList.add("new"); $("chat").hidden = true; $("welcome").hidden = false;
  const end = async () => { hush(); greeting = false; document.body.classList.remove("new"); $("welcome").hidden = true; $("welcome").replaceChildren(); $("chat").hidden = false; await start(); };
  await welcome($("welcome"), { el, button, mic, post, hush, help: (e, then) => help(e, then),
    get: async (path) => (await fetch("/api/" + path, { headers })).json(),
    use: async (id) => { const from = chat, r = await post("choose", { engine: id, model: null }); if (r.ok) await swap(r, from); },
    skip: () => { later = true; end(); },
    done: async (what, people) => { const r = await post("new", {}); if (r.ok) await arrive(r); later = true; await end(); if (what === "guide") tour(people, true); } });
}
/** The little guide. fresh: straight after setup, so it ends with the offer to get to know them. */
async function tour(people, fresh = false) {
  leave(); hush(); shutMenu(); shutSure(false); if (small()) document.body.classList.add("shut"); const mine = going;
  if (!people) { try { people = (await (await fetch("/api/team", { headers })).json()).agents.filter((a) => a.yours).map((a) => a.id); } catch { people = []; } }
  if (mine !== going) return;
  greeting = true; $("chat").hidden = true; $("welcome").hidden = false; document.body.classList.add("touring");
  const end = async () => { greeting = false; document.body.classList.remove("touring"); $("welcome").hidden = true; $("welcome").onkeydown = null; $("welcome").replaceChildren(); $("chat").hidden = false; await start(); };
  const stop = guide($("welcome"), { el, button, icon, people, fresh, wears: usual, ai: ai?.maker || "the AI company you chose",
    talk: async (text) => { const r = await post("new", {}); if (r.ok) await arrive(r); await end(); const had = $("msg").value.trim(); $("msg").value = had ? had + "\n\n" + text : text; refresh(); $("msg").focus(); },
    done: async (ask) => { await end(); if (ask) { const r = await post("new", {}); if (r.ok) await arrive(r); await post("setup", {}); } } });
  leaveTour = () => { stop(); return end(); };
}
let leaveTour = null;

// ---- which AI and which model
let ais = [], ai = null, model = null;
const lists = new Map();
const outside = (url) => { const a = el("a", "", new URL(url).host); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; };
const nameOf = (id) => (lists.get(ai?.id)?.models || []).find((m) => m.id === id)?.name || id;
function label() {
  $("pick").hidden = !ready;
  $("pick").disabled = busy;
  if (ai) { $("pick").replaceChildren(model ? nameOf(model) : ai.name, icon("down")); $("pick").setAttribute("aria-label", "AI and model: " + ai.name + (model ? ", " + nameOf(model) : "")); }
}
async function models() {
  const id = ai.id;
  if (!lists.has(id)) {
    const got = await (await fetch("/api/models?chat=" + chat, { headers })).json();
    if (id !== ai.id || got.engine !== id) return { models: [], trouble: "" };
    if (got.models.length) lists.set(id, got); else return got;
    label();
  }
  return lists.get(id);
}
async function choose(engine, id) {
  shutMenu();
  const from = chat, r = await post("choose", { engine, model: id });
  if (!r.ok) return say("That did not change. Try again when the reply has finished.");
  await swap(r, from); $("dlg").close(); await start(); tell("Now using " + (id ? nameOf(id) : ai.name));
}
let shutMenu = () => {};
function openMenu() {
  if (document.querySelector(".menu")) return shutMenu();
  const list = el("div"), menu = el("div", "menu", list), at = $("pick");
  const item = (name, about, on, run, mark) => { const b = button("it", [mark || null, el("span", "", name, about ? el("small", "", about) : null), on ? icon("ok") : null], run); b.setAttribute("role", "menuitemradio"); b.setAttribute("aria-checked", !!on); return b; };
  const others = ais.filter((e) => e.id !== ai.id);
  menu.append(el("hr"), ...others.map((e) => item(e.name, (e.tool === "Gemini CLI" ? "Experimental. " : "") + (e.installed ? "Starts a new chat" : "Not set up yet"), false, () => (e.installed ? choose(e.id, null) : help(e)))),
    ...(!ai.can_key ? [] : [el("hr"), item(ai.key ? "Change or remove your " + ai.maker + " key" : "Use your own " + ai.maker + " key", "", false, () => keyForm(ai), icon("key"))]));
  menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", "AI and model");
  const place = () => { const r = at.getBoundingClientRect(), h = menu.offsetHeight; menu.style.left = Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)) + "px"; menu.style.top = Math.max(8, r.top - h - 8 > 8 ? r.top - h - 8 : Math.min(r.bottom + 8, innerHeight - h - 8)) + "px"; };
  const fill = (all) => {
    const got = lists.get(ai.id), rest = got.models.filter((m) => m.id !== "default"), first = rest.filter((m) => !m.more || m.id === model);
    list.replaceChildren(item(ai.name + " default", got.models.find((m) => m.id === "default")?.about || "Whatever " + ai.tool + " picks", !model, () => choose(ai.id, null)),
      ...(all ? rest : first).map((m) => item(m.name, m.about, m.id === model, () => choose(ai.id, m.id))));
    if (!all && first.length < rest.length) list.append(item("More models", "", false, () => { fill(true); list.querySelectorAll("button")[first.length + 1]?.focus(); }, null));
    if (all || first.length === rest.length) list.append(el("p", "sm soft pad", "This list comes from " + ai.tool + " on your computer. Is a new model missing? Update " + ai.tool + ", then start Daedalus again."));
    place();
  };
  list.append(el("p", "sm soft pad", "Loading models"));
  document.body.append(menu); place(); at.setAttribute("aria-expanded", "true");
  models().then((g) => { if (g.models.length) fill(false); else { list.replaceChildren(el("p", "sm soft pad", g.trouble)); place(); } }).catch(() => {});
  const off = (e) => { if (e.type === "keydown" ? e.key === "Escape" : !menu.contains(e.target) && !at.contains(e.target)) shutMenu(); };
  const move = (e) => { if (!["ArrowDown", "ArrowUp"].includes(e.key)) return; e.preventDefault(); const b = [...menu.querySelectorAll("button")]; b[(b.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : b.length - 1)) % b.length]?.focus(); };
  shutMenu = () => { menu.remove(); at.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", off); document.removeEventListener("keydown", move); shutMenu = () => {}; };
  document.addEventListener("pointerdown", off); document.addEventListener("keydown", off); document.addEventListener("keydown", move);
}
function dialog(...kids) { shutMenu(); const x = button("ib x", icon("x"), () => $("dlg").close()); x.setAttribute("aria-label", "Close"); $("dlg").replaceChildren(x, ...kids); if (!$("dlg").open) $("dlg").showModal(); }
$("dlg").onclose = () => { if (!$("dlg").open) $("dlg").replaceChildren(); };       // a typed key does not stay on the page
function help(e, then) {
  dialog(el("h2", "", "Set up " + e.name), el("p", "soft", "Daedalus uses " + e.tool + ", a tool from " + e.maker + " that you install once. " + e.cost + "."),
    el("ol", "", el("li", "", "Install it. The steps are at ", outside(e.install), "."), el("li", "", "Sign in with " + e.plan + ": open a terminal and type ", el("code", "", e.sign_in), e.can_key ? ". Or add your own key afterwards." : "."), el("li", "", "Come back here.")),
    el("div", "go", button("b k", "I have done this", () => { $("dlg").close(); (then || start)(); })));
}
function keyForm(e) {
  const input = el("input"), wrong = el("p", "warn");
  input.type = "password"; input.autocomplete = "off"; input.spellcheck = false; input.placeholder = "Paste your key"; input.setAttribute("aria-label", e.maker + " API key");
  const save = async (key) => {
    const from = chat, r = await post("key", { engine: e.id, key }); input.value = "";
    if (!r.ok) { wrong.textContent = "That does not look like a key. Copy it again, without spaces."; return; }
    lists.delete(e.id); await swap(r, from); $("dlg").close(); await start(); tell(key ? "Key added" : "Key removed");
  };
  input.onkeydown = (k) => { if (k.key === "Enter") save(input.value.trim()); };
  dialog(el("h2", "", "Your own " + e.maker + " key"), el("p", "soft", e.maker + " charges your account for what you use. The key goes only to " + e.tool + " on this computer. It is kept until you stop Daedalus, and never saved."),
    el("p", "soft", thread.childElementCount ? "It is used from your next chat." + (e.key ? " Chats that are open now keep the key they started with until you stop Daedalus, also if you remove it." : "") : ""), input, wrong,
    el("div", "go", e.key ? button("b", "Remove key", () => save("")) : null, button("b k", "Use this key", () => save(input.value.trim()))));
  input.focus();
}

// ---- start-up
function gate(title, lines, again) {
  ready = false; label();
  document.querySelector(".gate")?.remove();
  $("chat").hidden = true;
  document.querySelector("main").append(el("div", "gate", el("h2", "", title), ...lines, again ? button("b k", "Check again", start) : null));
}
const aiList = (skip) => el("div", "ais", ais.filter((e) => e.id !== skip).map((e) => el("div", "", el("span", "", e.name, el("small", "", (e.tool === "Gemini CLI" ? "Experimental. " : "") + "With " + e.plan + (e.can_key ? ", or your own key" : ""))), e.installed ? button("b", "Use " + e.name, () => choose(e.id, null)) : button("b", "Set up", () => help(e)))));
async function status() {
  const of = chat, r = await fetch("/api/status?chat=" + of, { headers });
  if (r.status === 403) return gate("Open Daedalus from its link", [el("p", "", "For your safety this page only opens from the private link shown in the window where you started Daedalus. Copy that link and open it here.")]);
  const s = await r.json();
  if (of !== chat) return null;       // you have moved to another chat since
  $("icon").hidden = s.icon !== false; ais = s.engines; ai = ais.find((e) => e.id === s.engine); model = s.model;
  return s;
}
async function checkSetup() { try { const s = await status(); if (s) { setUp = s.setup_done; refresh(); } } catch { /* the stream reports a lost connection */ } }
async function start() {
  let s;
  try { s = await status(); } catch { return gate("Daedalus is not running", [el("p", "", "Start it again: use its icon, or the way you started it before.")]); }
  if (!s || greeting) return void (s && (ready = true));
  if (s.new_here && !later) return void greet();
  const old = thread.childElementCount || chats.some((c) => c.id === chat);        // an old chat can always be read
  if (!old && !ai.installed) return gate("Which AI do you want to use?", [el("p", "", "Daedalus works with an AI tool on your computer. Set up one of these to start."), aiList()], true);
  if (!old && ai.signed_in === false) {
    return gate(ai.sign_in ? "Sign in to " + ai.name : "Add a key for " + ai.name, [
      ai.sign_in ? el("ol", "", el("li", "", "Open a new terminal window."), el("li", "", "Type ", el("code", "", ai.sign_in), " and press Enter."), el("li", "", "Follow the steps, then come back here.")) : el("p", "", ai.tool + " works with a Gemini API key. To use a Google account instead, install Antigravity CLI from ", outside("https://antigravity.google/docs/cli"), "."),
      ai.can_key ? el("p", "", button("link", "Use your own " + ai.maker + " key", () => keyForm(ai))) : "", el("p", "or", "Or use another AI"), aiList(ai.id)], true);
  }
  document.querySelector(".gate")?.remove(); $("chat").hidden = false;
  ready = true; setUp = s.setup_done;
  $("hint").hidden = setUp;
  $("hint").textContent = "Set up your team first. It takes about three minutes.";
  $("sugg").replaceChildren();
  refresh();
  if (!setUp) { $("sugg").hidden = false; $("sugg").append(button("b k", "Set up my team", greet)); }
  if (!small() && !$("dlg").open && !document.querySelector(".sure") && !document.body.classList.contains("away")) $("msg").focus();
  if (!lists.has(ai.id)) models().catch(() => {});
}

let streaming = false, stream = null, ended = false;
async function listen() {
  streaming = true;
  for (let wait = 500; !ended; wait = Math.min(wait * 2, 8000)) {
    const mine = stream = new AbortController();
    try {
      const r = await fetch(`/api/events?chat=${encodeURIComponent(chat)}&after=${last}`, { headers, signal: mine.signal });
      if (r.status === 403) { streaming = false; return void status(); }
      if (!r.ok) throw new Error();
      document.querySelector(".gone")?.remove();
      wait = 500;
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let left = ""; ;) {
        const { value, done } = await reader.read();
        if (done || mine.signal.aborted) break;
        const lines = (left + value).split("\n");
        left = lines.pop();
        for (const l of lines) if (l) take(JSON.parse(l));
        refresh();
      }
    } catch { /* try again below */ }
    if (mine.signal.aborted) { wait = 250; continue; }        // on to another chat, at once
    if (!document.querySelector(".gone") && wait > 500) document.querySelector(".bar").append(el("span", "gone sm soft", "Not connected. Is Daedalus still running?"));
    await new Promise((f) => setTimeout(f, wait));
  }
}
function take(e) {
  if (e.type === "chat") { carry(chat, e.chat); return void follow(e.chat); }
  if (e.type === "list") return void hear(e.chats);
  if (e.n <= last) return;
  last = e.n; on[e.type]?.(e);
}

// ---- controls
$("msg").oninput = () => { refresh(); words($("msg").value.length < $("msg").maxLength ? "" : FULL); };
$("msg").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!busy) $("box").requestSubmit(); } };
$("box").onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return void post("stop", {});
  const with_ = tray(), text = $("msg").value.trim() || (with_.length ? "Have a look at this for me." : "");
  if (!text || !ready || loading) return;
  hush();
  $("msg").value = ""; trays.delete(chat); words(""); drawTray();
  const from = chat, r = await post("send", { chat: from, text, files: with_.map((f) => f.path), names: await meant(text) });
  if (!r.ok && with_.length) { trays.set(from, with_); if (from === chat) drawTray(); }
  if (!r.ok && from !== chat) return void typed.set(from, text);        // you have moved on: keep it in the chat it belongs to
  if (!r.ok) { if (!$("msg").value) $("msg").value = text; say(r.status === 429 || r.status === 400 && with_.length ? (await r.json()).error : "That was not sent. Try again."); refresh(); }
};
$("pick").onclick = openMenu;
$("dlg").onclick = (e) => { if (e.target === $("dlg")) $("dlg").close(); };
$("new").onclick = async () => {
  leave(); const mine = going, r = await post("new", {});
  if (r.ok ? await arrive(r, mine) : mine !== going) return;
  if (small()) document.body.classList.add("shut"); $("msg").focus();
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

able().then((a) => { if (a === "no") return; const m = micFor($("msg"), (t) => { $("heard").hidden = !t; $("heard").textContent = t; }); m.id = "mic"; $("mic").replaceWith(m); });
$("mark").append(icon("mark"), "Daedalus"); $("new").append(icon("edit"), el("span", "", "New chat"));
$("team").append(icon("team"), el("span", "", "Your team")); $("team").onclick = visit;
$("files").append(icon("page"), el("span", "", "Your files")); $("files").onclick = () => browse();
$("how").append(icon("ask"), el("span", "", "How it works")); $("how").onclick = () => tour();
$("icon").append(icon("plus"), el("span", "", "Add app icon")); $("icon").onclick = async () => {
  $("icon").disabled = true; const r = await post("icon", {}); $("icon").disabled = false;
  if (r.ok) { $("icon").hidden = true; return void tip("Daedalus is now in your Applications folder. Open it from there, or drag it to your Dock."); }
  tip(r.status === 409 ? (await r.json()).error : "The icon could not be added. Daedalus works as before.");
};
function tip(text) { const t = el("p", "tip sm", text); document.querySelector(".tip")?.remove(); document.querySelector(".foot").prepend(t); tell(text); setTimeout(() => t.remove(), 12000); }
$("quit").append(icon("off"), el("span", "", "Quit Daedalus")); $("quit").onclick = async () => {
  if (chats.some((c) => c.state)) { leave(); if (!await sure("Someone is still working or waiting for you. If you quit now, that reply is lost. Your chats are saved.", "Keep it open", "Quit")) return; }
  const r = await post("quit", {}); if (!r.ok) return tip("That did not work. Try again.");
  ended = true; leave(); stream?.abort(); document.querySelectorAll(".gone").forEach((x) => x.remove()); document.body.classList.add("new");
  gate("Daedalus has stopped", [el("p", "", "Your chats and files are saved. You can close this tab."), el("p", "", "To start again, use its icon, or the way you started it before.")]); tell("Daedalus has stopped");
};
// ---- updates. It only looks for one on its own when that is switched on, and nothing is changed before you press Update
let up = null, moving = false;
const day = (t) => new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
function drawUpdate(s) {
  up = s; const v = $("version"); v.hidden = !s.version; v.textContent = "Version " + s.version;
  $("update").hidden = !s.ready || s.later; $("update").replaceChildren(icon("plus"), el("span", "", "Update ready"), el("i", "dot"));
}
async function askUpdate(how) { try { const r = await fetch("/api/update?" + how + "=1", { headers }); if (r.ok) drawUpdate(await r.json()); } catch { /* the stream reports a lost connection */ } return up; }
async function doUpdate(d) { const r = await post("update", d); if (r.ok) { const s = await r.json(); if (s.version !== undefined) drawUpdate(s); return s; } return null; }
function updates() {
  const s = up, wrong = el("p", "warn", s.error), look = button("b", "Look for updates", async () => { look.disabled = true; look.textContent = "Looking…"; await doUpdate({ do: "look" }); if ($("dlg").open) updates(); });
  if (s.git) return dialog(el("h2", "", "Version " + s.version), el("p", "soft", "This copy came from git, so it is updated with git. Ask the Architect to update it."));
  const auto = el("input"); auto.type = "checkbox"; auto.checked = s.auto; auto.onchange = () => doUpdate({ do: "set", auto: auto.checked });
  const more = el("div", "links", s.copy ? button("link", "Show the copy of your files from " + day(s.copy), () => doUpdate({ do: "copy" })) : null, s.changed ? button("link", "Show the app files that you had changed", () => doUpdate({ do: "changed" })) : null, s.undo ? button("link", "Go back to version " + s.undo, () => run("undo")) : null);
  dialog(el("h2", "", s.ready ? "Version " + s.ready.version + " is ready" : "Version " + s.version), s.ready ? el("p", "soft", "You have version " + s.version + ".") : el("p", "soft", s.checked && !s.error ? "This was the newest version on " + day(s.checked) + "." : ""),
    s.ready?.notes ? el("p", "news", s.ready.notes) : "", s.ready ? el("p", "soft", "Your team, chats and files are not changed. A copy of them is made first, and kept for 14 days. Daedalus then starts again by itself.") : "", wrong,
    el("label", "on", auto, el("span", "", "Look for updates once a day. This asks GitHub. Nothing about you or your files is sent.")), more,
    el("div", "go", s.ready ? button("b", "Later", () => { doUpdate({ do: "set", later: true }); $("dlg").close(); }) : look, s.ready ? button("b k", "Update", () => run("start", s.ready.version)) : null));
}
async function run(what, version) {
  $("dlg").close();
  if (chats.some((c) => c.state) && !await sure("Someone is still working or waiting for you. If you go on now, that reply is lost. Your chats are saved.", "Not now", "Go on")) return;
  if (moving) return; moving = true; ended = true;
  const r = await post("update", { do: what, version }); if (!r.ok) { moving = ended = false; return tip("That did not work. Try again."); }
  leave(); document.body.classList.add("new"); const line = el("p", "", what === "undo" ? "Going back" : "Getting the new version"); line.setAttribute("role", "status");
  gate(what === "undo" ? "Going back to version " + up.undo : "Updating to version " + version, [line, el("p", "soft", "Keep this page open. It takes about a minute.")]);
  const from = up.version, end = Date.now() + 300000; let quiet = 0, gone = false;
  for (;;) {
    await new Promise((f) => setTimeout(f, 600));
    let s = null; try { const q = await fetch("/api/update", { headers }); s = q.ok ? await q.json() : null; quiet = 0; } catch { quiet++; gone = true; }
    if (s?.error) { moving = ended = false; document.body.classList.remove("new"); drawUpdate(s); await start(); if (!streaming) listen(); return tip(s.error); }
    if (s?.step) line.textContent = s.step + "…"; else if (s && !s.trying && (gone || s.said || s.version !== from)) return location.reload();      // it runs again: the new version, or the old one with the reason
    if (quiet) line.textContent = "Starting again…";
    if (quiet > 200 || Date.now() > end) return gate("Daedalus has not come back", [el("p", "", "Your files are safe. Open Daedalus again with its icon, or the way you started it before."), el("p", "soft", "It had version " + from + ".")]);
  }
}
function news(s) {      // what happened, once, after the page is back
  const d = s?.said; if (!d) return; doUpdate({ do: "set", seen: true });
  const text = d.undo ? "You are back on version " + d.version + "." : d.ok ? "Daedalus is now version " + d.version + ". Your team, chats and files are as they were." : (d.error || "The update to version " + d.to + " did not work on this computer.") + " You still have version " + s.version + ", and your files are as they were.";
  tip(text + (d.changed?.length ? " You had changed " + d.changed.length + " of the app's own files. Your versions are kept: press the version number to see them." : "") + (d.ok && d.agents === false ? " Your own agents could not be set up again for your AI tool. Ask the Architect to run a sync." : ""));
}
$("version").onclick = $("update").onclick = updates;
askUpdate("page").then((s) => { news(s); if (s?.version && !s.git) askUpdate("look"); });
$("close").append(icon("side")); $("open").append(icon("side"));
if (small()) document.body.classList.add("shut");
refresh(); listen(); if (chat) start();       // with no chat yet, the server names one and we start then
