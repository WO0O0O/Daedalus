// The guide: six short pages. Each shows the real parts of the app, filled with an example that does nothing.
import { GODS } from "/gods.js";
import { look, portrait, stage } from "/world.js";

const SAY = {
  "chief-of-staff": "Plan my week. I have three things on and I feel behind", "home-and-travel": "Three easy dinners for two, and a shopping list", "hobbies-and-wellbeing": "What can I do in the garden this month?",
  "money-and-admin": "Help me understand a letter I got. I will type it in", "learning-tutor": "Teach me ten useful words of Italian", writer: "Help me write a kind message to an old friend", "career-coach": "Help me get ready for an interview",
  marketer: "Three ideas to bring more people to our club", "web-designer": "Make a simple web page for my hobby", "software-engineer": "Explain what this error means, in plain words", "project-builder": "I have an idea for an app. Where do I start?",
  "data-science": "How do I find patterns in a spreadsheet?", "research-analyst": "Compare three quiet kettles, with sources", "investing-analyst": "Explain what a fund is, in plain words" };

/** kit: { el, button, icon, ai, people, fresh, talk(text), done(again) } from app.js. again: someone wants the questions. */
export function guide(root, kit) {
  const { el, button, icon } = kit, mine = kit.people.filter((x) => Object.hasOwn(SAY, x)); let n = 0;
  const row = (title, about, end) => el("div", "demorow", el("span", "", title, about ? el("small", "", about) : null), end || null);
  const PAGES = [
    ["Just say what you need", "Type it, and press the paperclip to add a photo or a document. If you see a microphone, you can press it and speak. There are no special words to learn. The right person on your team picks it up.", () => {
      const send = el("span", "send", icon("up")); return el("div", "demo", el("div", "box", el("p", "typed", "What can I cook tonight with eggs and spinach?"), el("div", "ctl", send))); }],
    ["They ask first", "Before they change anything, a card like this appears, unless you already said yes for the whole chat or in your AI tool. Press Allow once if you are happy. Not sure? Press No. Nothing breaks, and you can ask them to explain.", () => {
      return el("div", "demo", el("div", "ask", el("div", "t", el("h2", "", "Create shopping-list.md?"), el("ul", "what", el("li", "", "Makes one new file in your Daedalus folder"))), el("div", "go", el("span", "b", "No"), el("span", "b k", "Allow once")))); }],
    ["See who is doing what", "Open Your team at any time. At a desk means working, a hand up means they need you, and walking about means free. When they are free they chat and show off. That part is just for fun.", () => {
      const pic = el("canvas", "scene"), s = stage(pic, () => {}), who = [["thunder", "work"], ["hearth", "need"], ["poet", "rest"]];
      s.show(who.map(([costume, state]) => ({ id: costume, name: GODS[costume].name, look: look({ costume }), state })), null); requestAnimationFrame(() => s.play(true)); stop = () => s.play(false); return pic; }],
    ["Ask for more than one thing", "Start a new chat whenever you like. The others carry on by themselves. If one needs you, it jumps to the top of the list.", () => el("div", "demo rows", row("Letter to the bank", "Needs you", el("i", "dot")), row("Dinner ideas", "Working", el("i", "spin")), row("Birthday trip", "Done"))],
    ["Keep your secrets", "Never type a password or bank details.", () => el("div", "demo rows", row("Saved on this computer", "Your files and chats"), row("Goes to " + kit.ai, "What you type, and the files your team reads"), row("Never type", "Passwords, card numbers, bank details"))],
    ["Now try one", "Press one of these, change the words if you like, and send it. " + (kit.fresh ? "Or press Get to know me, and they ask you a few short questions." : "Or close this and ask for anything."), () =>
      el("div", "ideas", ...(mine.length ? mine : ["chief-of-staff", "writer", "home-and-travel"]).slice(0, 4).map((x) => button("idea", [portrait(look({ costume: kit.wears(x) }), 40, true), el("span", "", SAY[x])], () => kit.talk(SAY[x]))))],
  ];
  let stop = null; const last = () => n === PAGES.length - 1, end = (x) => { stop?.(); stop = null; kit.done(x); }, go = (to) => { n = to; draw(); };
  function draw() {
    stop?.(); stop = null; const [title, text, picture] = PAGES[n], show = picture(); if (!last()) { show.inert = true; show.setAttribute("aria-hidden", "true"); }
    root.replaceChildren(el("div", "welcome tour", el("div", "tourtop", el("p", "sm soft", `${n + 1} of ${PAGES.length}`), button("link", last() ? "Close" : "Skip the guide", () => end(false))), el("h2", "", title), el("p", "lead", text), show,
      el("div", "go", n ? button("b", "Back", () => go(n - 1)) : null, last() ? (kit.fresh ? button("b k", "Get to know me", () => end(true)) : button("b k", "Start", () => end(false))) : button("b k", "Next", () => go(n + 1)))));
    root.scrollTop = 0; const h = root.querySelector("h2"); h.tabIndex = -1; h.focus();
  }
  root.onkeydown = (e) => { if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; if (e.key === "ArrowRight" && !last()) go(n + 1); if (e.key === "ArrowLeft" && n) go(n - 1); if (e.key === "Escape") end(false); };
  draw(); return () => stop?.();
}
