import { opening, party, thread } from "/intro.js";

// The first screens a new person sees. Everything here is done by the app itself: no AI, no commands to approve.
const SITUATIONS = ["Working", "Retired", "Student", "At home", "Looking for work", "My own business"];
const STEPS = 5;

/** kit: { el, button, icon, dress, figure, COSTUMES, post, get, use, help, mic, hush, night, flip, done, skip } from app.js. */
export async function welcome(root, kit) {
  const { el, button } = kit, a = { name: "", situation: "", help: [], words: "", replies: "short", agents: null, off_limits: "" };
  let info = await kit.get("welcome"), step = 0, was = 1, every = false, kept = [];
  const field = (tag, key, more = {}) => { const e = el(tag); Object.assign(e, more); e.value = a[key]; e.oninput = () => { a[key] = e.value; }; return e; };
  const label = (text, node, hint) => el("label", "field", el("span", "", text), hint ? el("small", "", hint) : null, node);
  const face = (id, size) => {
    const names = Object.keys(kit.COSTUMES), n = info.agents.findIndex((x) => x.id === id), c = el("canvas"), g = c.getContext("2d");
    c.width = c.height = size * 2; c.style.width = c.style.height = size + "px"; const z = (size * 2) / 58, l = kit.dress({ costume: names[(n * 3 + 1) % names.length] });
    g.scale(z, z); g.translate(28, 92 * (l.size || 1)); kit.figure(g, l, "rest", 1); return c;
  };
  const chip = (text, about, on, run) => { const b = button("chip", el("span", "", text, about ? el("small", "", about) : null), () => { b.setAttribute("aria-pressed", String(run())); }); b.setAttribute("aria-pressed", String(on)); return b; };
  const suggested = () => { const got = [...new Set(info.choices.filter((c) => a.help.includes(c.id)).flatMap((c) => c.agents))]; return got.length ? got : ["chief-of-staff"]; };

  function page(title, lead, body, { next = "Next", go, back = true, extra, top } = {}) {
    kit.hush();     // a microphone never outlives the page it belongs to
    const on = button("b k", next, async () => { on.disabled = true; try { if (go) await go(); else move(1); } finally { on.disabled = false; } });
    const path = step > STEPS ? null : el("div", "", el("p", "sm soft", `Step ${step} of ${STEPS}`), el("canvas", "way"));
    root.replaceChildren(el("div", "welcome", path, top || null, el("h2", "", title), lead ? el("p", "lead", lead) : null, ...body,
      el("div", "go", back ? button("b", "Back", () => move(-1)) : null, extra || null, on)));
    if (path) { path.lastChild.setAttribute("aria-hidden", "true"); thread(path.lastChild, step, was, STEPS); was = step; }
    root.scrollTop = 0; const h = root.querySelector("h2"); h.tabIndex = -1; h.focus();
    return on;
  }
  const move = (n) => { step += n; SCREENS[step](); };

  const SCREENS = [
    () => {     // the opening scene fills the page
      kit.hush(); const sky = el("canvas", "sky"), h = el("h2", "", "Daedalus"); sky.setAttribute("aria-hidden", "true"); h.tabIndex = -1;
      root.replaceChildren(el("div", "open", sky, el("div", "sign", h, el("p", "", "In the old story, Daedalus could build anything. Now he builds you a team."), el("p", "sm", "Friendly AI helpers for everyday life. They ask before they change anything."),
        el("div", "go", button("b k big", "Build my team", () => move(1)), button("b glass", "Skip", kit.skip)), el("p", "sm wee", "About three minutes. Go on, press things."))));
      opening(sky, kit); h.focus({ preventScroll: true });
    },

    () => {
      const ready = (e) => e.installed && e.signed_in !== false, list = el("div", "ais", ...info.engines.map((e) => el("div", "", el("span", "", e.name, el("small", "", e.cost), el("small", ready(e) ? "good" : "", e.id === info.engine && ready(e) ? "Ready. You are using this one" : ready(e) ? "Ready" : e.installed ? "Installed. You still need to sign in" : "Not on this computer yet")),
        ready(e) ? (e.id === info.engine ? null : button("b", "Use " + e.name, async () => { await kit.use(e.id); info = await kit.get("welcome"); SCREENS[1](); })) : button("b", "Show me how", () => kit.help(e, async () => { info = await kit.get("welcome"); SCREENS[1](); })))));
      const any = info.engines.some((e) => e.id === info.engine && ready(e));
      page("Which AI do you want to use?", "Daedalus is free, but it needs an AI to do the thinking. You only need one. What you type, and the files your team reads, go to the one you choose. Your files and chats are saved on this computer.", [list,
        info.git ? null : el("p", "sm soft", "You do not have Git, a tool that developers use. That is fine. You only need it for automatic updates and online backups.")].filter(Boolean),
      { next: any ? "Next" : "Do this later" });
    },

    () => {
      const other = field("input", "situation", { maxLength: 80, placeholder: "Something else", type: "text" }); if (SITUATIONS.includes(a.situation)) other.value = "";
      const chips = el("div", "chips", ...SITUATIONS.map((s) => chip(s, "", a.situation === s, () => { const on = a.situation !== s; a.situation = on ? s : ""; other.value = ""; chips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", "false")); return on; })));
      const was = other.oninput; other.oninput = () => { was(); chips.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", "false")); }; other.setAttribute("aria-label", "Something else");
      page("What should we call you?", "", [label("First name or nickname", field("input", "name", { maxLength: 40, type: "text", autocomplete: "off" })), el("p", "ask-line", "Which of these fits you best?"), chips, other]);
    },

    () => page("What would you like help with?", "Choose as many as you like. If yours is not here, say it in your own words on the next page.", [
      el("div", "chips two-up", ...info.choices.map((c) => chip(c.name, c.about, a.help.includes(c.id), () => { const on = !a.help.includes(c.id); a.help = on ? [...a.help, c.id] : a.help.filter((x) => x !== c.id); a.agents = null; return on; })))]),

    () => {
      const words = field("textarea", "words", { maxLength: 6000, rows: 7, placeholder: "I like gardening but my knee hurts. I cook for two, and one of us cannot eat nuts. I never know what to do first…" }); words.setAttribute("aria-label", "About you, in your own words");
      const seg = el("div", "seg", ...[["short", "Short and simple"], ["detailed", "More detail"]].map(([v, t]) => { const b = button("", t, () => { a.replies = v; seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }); b.setAttribute("aria-pressed", String(a.replies === v)); return b; }));
      const off = field("textarea", "off_limits", { rows: 3, placeholder: "me/diary\n~/Documents/Medical" }); off.setAttribute("aria-label", "Private files and folders, one on each line");
      page("Tell your team about you", "The more you say, the more useful they are. Write it as you would say it to a friend, or leave it empty.", [
        words, kit.mic(words), el("div", "hintbox", el("p", "sm", "You could say:"), el("ul", "", ...["what a normal week looks like", "what takes too much of your time", "what you enjoy", "anything they should know, such as an allergy", "how you like to be spoken to"].map((x) => el("li", "", x)))),
        el("p", "sm soft", "Leave out passwords and bank details."), el("p", "ask-line", "How should they answer you?"), seg,
        el("details", "more", el("summary", "", "Is anything private, so they should never open it?"), el("p", "sm soft", "They only see this Daedalus folder unless you say yes to more. You can also name files or folders that stay closed, one on each line. If you are not sure, leave this empty."), off)]);
    },

    () => {
      if (!a.agents) a.agents = suggested();
      const first = suggested(), list = info.agents.filter((x) => every || first.includes(x.id) || a.agents.includes(x.id)), wrong = el("p", "warn");
      const rows = el("div", "team", ...list.map((x) => { const b = button("person", [face(x.id, 52), el("span", "", x.name, el("small", "", x.about)), el("i", "tick")], () => { const on = !a.agents.includes(x.id); a.agents = on ? [...a.agents, x.id] : a.agents.filter((y) => y !== x.id); b.setAttribute("aria-pressed", String(on)); count(); }); b.setAttribute("aria-pressed", String(a.agents.includes(x.id))); return b; }));
      const on = page("Meet your team", every ? "Three to five is a good number to start with. You can add people later." : "We picked these from your answers. Click someone to leave them out.", [rows, every ? null : button("link", "Show everyone (" + info.agents.length + ")", () => { every = true; SCREENS[5](); }), wrong].filter(Boolean), {
        next: "Build my team", go: async () => {
          wrong.textContent = "";
          const r = await kit.post("build", { answers: { ...a, off_limits: a.off_limits.split("\n").map((x) => x.trim()).filter(Boolean) } });
          if (r.ok) { const got = await r.json(); kept = got.kept || []; move(1); } else wrong.textContent = (await r.json?.().catch(() => null))?.error || "That did not work. Try again.";
        } });
      const count = () => { on.disabled = !a.agents.length; }; count();
    },

    () => {
      const top = el("canvas", "party"), end = async (what) => kit.done(what, a.agents); top.setAttribute("aria-hidden", "true");
      page(a.name.trim() ? `Here they are, ${a.name.trim()}!` : "Here they are!", "Your team is built and ready. Shall they show you around? It takes one minute, and you can skip it.", [
        kept.length ? el("p", "sm soft", "Some files were there from an earlier try, so your latest answers did not change them. Tell your team what is different.") : ""],
      { back: false, top, next: "Show me around", go: () => end("guide"), extra: button("b", "Go straight to chat", () => end("chat")) });
      const names = Object.keys(kit.COSTUMES); party(top, a.agents.slice(0, 8).map((x) => kit.dress({ costume: names[(info.agents.findIndex((y) => y.id === x) * 3 + 1) % names.length] })));
    },
  ];
  SCREENS[0]();
}
