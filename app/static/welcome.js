// The first screens a new person sees. Everything here is done by the app itself: no AI, no commands to approve.
const SITUATIONS = ["Working", "Retired", "Student", "At home", "Looking for work", "My own business"];
const STEPS = 5;

/** kit: { el, button, icon, dress, figure, COSTUMES, post, get, use, help, mic, hush, done, skip } from app.js. */
export async function welcome(root, kit) {
  const { el, button } = kit, a = { name: "", situation: "", help: [], words: "", replies: "short", agents: null, off_limits: "" };
  let info = await kit.get("welcome"), step = 0, every = false, kept = [];
  const field = (tag, key, more = {}) => { const e = el(tag); Object.assign(e, more); e.value = a[key]; e.oninput = () => { a[key] = e.value; }; return e; };
  const label = (text, node, hint) => el("label", "field", el("span", "", text), hint ? el("small", "", hint) : null, node);
  const face = (id, size) => {
    const names = Object.keys(kit.COSTUMES), n = info.agents.findIndex((x) => x.id === id), c = el("canvas"), g = c.getContext("2d");
    c.width = c.height = size * 2; c.style.width = c.style.height = size + "px"; const z = (size * 2) / 58, l = kit.dress({ costume: names[(n * 3 + 1) % names.length] });
    g.scale(z, z); g.translate(28, 92 * (l.size || 1)); kit.figure(g, l, "rest", 1); return c;
  };
  const chip = (text, about, on, run) => { const b = button("chip", el("span", "", text, about ? el("small", "", about) : null), () => { b.setAttribute("aria-pressed", String(run())); }); b.setAttribute("aria-pressed", String(on)); return b; };
  const suggested = () => { const got = [...new Set(info.choices.filter((c) => a.help.includes(c.id)).flatMap((c) => c.agents))]; return got.length ? got : ["chief-of-staff"]; };

  function page(title, lead, body, { next = "Next", go, back = true, extra } = {}) {
    kit.hush();     // a microphone never outlives the page it belongs to
    const on = button("b k", next, async () => { on.disabled = true; try { if (go) await go(); else move(1); } finally { on.disabled = false; } });
    root.replaceChildren(el("div", "welcome", step > 0 && step <= STEPS ? el("p", "sm soft", `Step ${step} of ${STEPS}`) : null, el("h2", "", title), lead ? el("p", "lead", lead) : null, ...body,
      el("div", "go", back && step > 0 ? button("b", "Back", () => move(-1)) : null, extra || null, on)));
    root.scrollTop = 0; const h = root.querySelector("h2"); h.tabIndex = -1; h.focus();
    return on;
  }
  const move = (n) => { step += n; SCREENS[step](); };

  const SCREENS = [
    () => page("Welcome to Daedalus", "It gives you a small team of AI helpers. You talk to them here, in your own words.", [
      el("ul", "points", el("li", "", el("b", "", "They ask first. "), "Nothing is changed, sent or deleted until you say yes."),
        el("li", "", el("b", "", "Your files stay on this computer. "), "What you type, and the files a helper reads, go to the AI company you choose, such as Anthropic or OpenAI."),
        el("li", "", el("b", "", "You can change everything later. "), "Setting up takes about three minutes."))],
    { next: "Get started", extra: button("b", "Skip for now", kit.skip) }),

    () => {
      const ready = (e) => e.installed && e.signed_in !== false, list = el("div", "ais", ...info.engines.map((e) => el("div", "", el("span", "", e.name, el("small", "", e.cost), el("small", ready(e) ? "good" : "", e.id === info.engine && ready(e) ? "Ready. You are using this one" : ready(e) ? "Ready" : e.installed ? "Installed. You still need to sign in" : "Not on this computer yet")),
        ready(e) ? (e.id === info.engine ? null : button("b", "Use " + e.name, async () => { await kit.use(e.id); info = await kit.get("welcome"); SCREENS[1](); })) : button("b", "Show me how", () => kit.help(e, async () => { info = await kit.get("welcome"); SCREENS[1](); })))));
      const any = info.engines.some((e) => e.id === info.engine && ready(e));
      page("Which AI do you want to use?", "Daedalus is free, but it needs an AI to do the thinking. You only need one.", [list,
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

    () => page(a.name.trim() ? `Your team is ready, ${a.name.trim()}` : "Your team is ready", "Now let them get to know you. They ask a few short questions, one at a time, and remember the answers.", [
      el("div", "faces", ...a.agents.slice(0, 8).map((x) => face(x, 64))), kept.length ? el("p", "sm soft", "Some files were there from an earlier try, so your latest answers did not change them. Tell your team what is different.") : ""], { back: false, next: "Get to know me", go: () => kit.done(true), extra: button("b", "Go straight to chat", () => kit.done(false)) }),
  ];
  SCREENS[0]();
}
