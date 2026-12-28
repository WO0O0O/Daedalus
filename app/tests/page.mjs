// Drives the real page in Chrome against the stand-in, so it costs nothing.  node app/tests/page.mjs [folder for pictures]
// Needs Node 22+ and Google Chrome (or CHROME=/path/to/chrome).
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { inflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), app = dirname(here), pictures = process.argv[2];
const tmp = mkdtempSync(join(tmpdir(), "daedalus-page-"));
mkdirSync(join(tmp, "d", "me"), { recursive: true }); for (const f of ["core", "scripts", ".claude", ".agents", ".codex", ".opencode"]) cpSync(join(app, "..", f), join(tmp, "d", f), { recursive: true });
const py = `import sys; sys.path.insert(0, sys.argv[1]); import server; w = server.Server(server.App(sys.argv[2], {"claude": sys.argv[3], "chatgpt": None, "gemini": sys.argv[4]})); print(w.link, flush=True); w.serve_forever()`;
let web;
async function serve() {
  web = spawn("python3", ["-c", py, app, join(tmp, "d"), join(here, "fake_claude.py"), join(here, "fake_gemini.py")], { env: { ...process.env, FAKE_LOG: join(tmp, "log") }, stdio: ["ignore", "pipe", "inherit"] });
  return new Promise((r) => web.stdout.once("data", (d) => r(String(d).trim())));
}
const link = await serve();
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + join(tmp, "profile"), "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const host = await new Promise((r) => { let l = ""; chrome.stderr.on("data", (d) => { l += d; const m = /ws:\/\/([^/\s]+)\//.exec(l); if (m) r(m[1]); }); });
const tab = (await (await fetch(`http://${host}/json`)).json()).find((x) => x.type === "page");
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0, failed = 0;
const waiting = new Map(), problems = [];
ws.onmessage = (m) => {
  const o = JSON.parse(m.data);
  if (o.id) waiting.get(o.id)(o);
  else if (o.method === "Runtime.exceptionThrown") problems.push(o.params.exceptionDetails.exception?.description);
  else if (o.method === "Log.entryAdded" && o.params.entry.level === "error" && !/\/api\/key$/.test(o.params.entry.url || "")) problems.push(o.params.entry.text);
};
const cmd = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const size = (width, height) => cmd("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
async function ev(e) {
  const r = await cmd("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description + " in " + e);
  return r.result.result.value;
}
async function until(e, s = 15) { for (let i = 0; i < s * 20; i++) { if (await ev(e)) return; await sleep(50); } throw new Error("waited too long for " + e + "\n      the page says: " + await ev(`location.href+" | "+document.body.className+" | "+document.body.innerText.replace(/\\s+/g," ").slice(0,300)`)); }
const ok = async (name, e) => { const good = typeof e === "string" ? await ev(e) : e; if (!good) failed++; console.log((good ? "ok    " : "FAIL  ") + name); };
const say = (t) => ev(`(()=>{const m=document.getElementById("msg");m.value=${JSON.stringify(t)};m.oninput();document.getElementById("box").requestSubmit()})()`);
const click = (t) => until(`(()=>{const b=[...document.querySelectorAll("button")].filter(b=>b.offsetParent&&!b.disabled&&b.textContent.trim()===${JSON.stringify(t)}).pop();b?.click();return !!b})()`);
const has = (t) => `document.querySelector("#thread").textContent.includes(${JSON.stringify(t)})`;
const idle = `!document.querySelector(".live")`, card = `document.querySelector(".ask")`;
/** The weakest contrast between some words and the picture behind them. The letters are made clear first, and what lies behind them stays; the 3% worst dots are left out. */
async function contrast(sel) {
  const boxes = await ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})];const b=e.map((x)=>{const r=document.createRange();r.selectNodeContents(x);const q=r.getBoundingClientRect();return[q.x,q.y,q.width,q.height]});return b})()`);
  const light = (r, g, b) => { const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); }, ink = light(0xfd, 0xec, 0xcb); let worst = 99;
  const letters = (css) => ev(`document.querySelectorAll(".sign h2,.sign p").forEach((e)=>{e.style.color="${css}"})`); await letters("transparent");
  for (const [x, y, width, height] of boxes) {
    const png = Buffer.from((await cmd("Page.captureScreenshot", { clip: { x, y, width, height, scale: 1 } })).result.data, "base64"), w = png.readUInt32BE(16), h = png.readUInt32BE(20), n = png[25] === 6 ? 4 : 3, parts = [];
    for (let i = 8; i < png.length; i += 12 + png.readUInt32BE(i)) if (png.toString("latin1", i + 4, i + 8) === "IDAT") parts.push(png.subarray(i + 8, i + 8 + png.readUInt32BE(i)));
    const raw = inflateSync(Buffer.concat(parts)), row = w * n, out = Buffer.alloc(row * h), all = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < row; i++) { const a = i >= n ? out[j * row + i - n] : 0, b = j ? out[(j - 1) * row + i] : 0, c = i >= n && j ? out[(j - 1) * row + i - n] : 0, p = a + b - c, t = raw[j * (row + 1)]; const near = Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c; out[j * row + i] = raw[j * (row + 1) + 1 + i] + [0, a, b, (a + b) >> 1, near][t]; }
    for (let i = 0; i < out.length; i += n) all.push((ink + 0.05) / (light(out[i], out[i + 1], out[i + 2]) + 0.05));
    worst = Math.min(worst, all.sort((a, b) => a - b)[(all.length * 0.03) | 0]);
  }
  await letters(""); return worst;
}
async function shot(name) { if (pictures) { mkdirSync(pictures, { recursive: true }); writeFileSync(join(pictures, name + ".png"), Buffer.from((await cmd("Page.captureScreenshot")).result.data, "base64")); } }

// [what the reply says, what must be shown, how many links]
const LINKS = [
  ["https://example.com/a", "https://example.com/a", 1], ["[example.com](https://example.com/b)", "example.com", 1], ["[here](https://example.com/b)", "here (example.com)", 1],
  ["[www.big-shop.example.com](https://example.com/x)", "www.big-shop.example.com (example.com)", 1],
  ["https://\u0430pple.example.com/", "https://\u0430pple.example.com/ (xn--pple-43d.example.com)", 1],
  ["https://\u0430pple.example.com/?xn--pple-43d.example.com", "https://\u0430pple.example.com/?xn--pple-43d.example.com (xn--pple-43d.example.com)", 1],
  ["[a](https://good.example.com@example.com/)", "a", 0], ["[j](javascript:alert(1))", "j", 0], ["[d](data:text/html,x)", "d", 0], ["![p](https://example.com/p.png)", "p (example.com)", 1]];

try {
  for (const d of ["Runtime", "Log", "Page"]) await cmd(d + ".enable");
  await size(1440, 900);
  // a stand-in microphone: it writes down what is asked of it, and can be made to hear something
  await cmd("Page.addScriptToEvaluateOnNewDocument", { source: `window.mics=[];window.SpeechRecognition=class{static async available(o){return o.processLocally?"available":"unavailable"}get processLocally(){return this.p}set processLocally(v){this.p=v}constructor(){mics.push(this)}start(){this.on=true}stop(){this.on=false;setTimeout(()=>this.onend?.(),20)}hear(t){this.onresult?.({results:[[{transcript:t}]]})}}` });
  await cmd("Page.navigate", { url: link });
  // the first visit
  const q = (t) => `document.querySelector("#welcome h2")?.textContent===${JSON.stringify(t)}`, press = (t) => ev(`(()=>{const b=[...document.querySelectorAll("#welcome button")].find((b)=>b.textContent.startsWith(${JSON.stringify(t)}));if(!b)throw new Error("no button "+${JSON.stringify(t)});b.click()})()`);
  await until(q("Daedalus")); await ok("a new person is welcomed, with nothing else on the page", `document.querySelector(".side").offsetParent===null&&document.getElementById("chat").hidden`); await sleep(5200); await shot("w0");
  const seen = (sel) => `(()=>{const c=document.querySelector(${JSON.stringify(sel)}),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;const s=new Set();for(let i=0;i<d.length;i+=997*4)s.add(d[i]+","+d[i+1]+","+d[i+2]);return s.size})()`;
  await ok("the scene is drawn", seen(".sky") + ">25");
  await cmd("Performance.enable"); const load = async () => Object.fromEntries((await cmd("Performance.getMetrics")).result.metrics.map((m) => [m.name, m.value])).TaskDuration, l0 = await load(); await sleep(2000); const used = Math.round((await load() - l0) / 2 * 100); await ok("the scene leaves the computer room to breathe (" + used + "% of one thread)", used < 45);
  await size(390, 844); await sleep(500); await ok("the welcome fits a phone", `document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll(".sign button")].every((b)=>b.getBoundingClientRect().bottom<innerHeight&&b.getBoundingClientRect().right<=innerWidth)`); await shot("w0-phone"); await size(1440, 900);
  for (const [w, h] of [[1440, 900], [1440, 770], [1280, 650], [1920, 950], [1024, 700], [768, 1024], [390, 844]]) { await size(w, h); await sleep(250); const got = await contrast(".sign h2+p,.sign .sm"); await ok(`the opening words can be read at ${w} by ${h} (${got.toFixed(1)} to 1)`, got >= 4.5); await shot(`w0-${w}x${h}`); }
  await size(1440, 900); await ok("and Daedalus flies below them", `import("/scene.js").then((m)=>[...Array(160)].every((_,i)=>m.flight(200+i)-20>=98&&m.flight(138+i,false,true)-20>=98))`);
  // someone who asked their computer for less motion gets a still picture
  await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await cmd("Page.reload"); await sleep(400); await until(q("Daedalus")); await sleep(500);
  const still = `document.querySelector(".sky").toDataURL()`, one = await ev(still); await sleep(400); await ok("with less motion the scene is drawn once and stays still", `${seen(".sky")}>25&&${still}===${JSON.stringify(one)}`); await shot("w0-still");
  await cmd("Emulation.setEmulatedMedia", { features: [] }); await cmd("Page.reload"); await sleep(400); await until(q("Daedalus"));
  await click("Build my team"); await until(q("Which AI do you want to use?")); await ok("it says what each AI costs and which are ready", `(()=>{const t=document.getElementById("welcome").textContent;return t.includes("Needs a paid Claude plan")&&t.includes("free ChatGPT account")&&t.includes("Ready. You are using this one")&&t.includes("Not on this computer yet")})()`); await shot("w1");
  await press("Show me how"); await until(`document.getElementById("dlg").open`); await ev(`document.querySelector("#dlg .x").click()`);
  await click("Next"); await until(q("What should we call you?")); await ev(`(()=>{const i=document.querySelector("#welcome .field input");i.value="Maria";i.oninput()})()`); await press("Retired"); await click("Next");
  await until(q("What would you like help with?")); await press("Cooking and meals"); await press("Garden, yoga"); await shot("w3"); await click("Next");
  await until(q("Tell your team about you")); await ev(`(()=>{const i=document.querySelector("#welcome textarea");i.value="I love roses. My knee hurts.";i.oninput()})()`); await shot("w4");
  const box = `document.querySelector("#welcome textarea")`, micOn = `document.querySelector("#welcome .mic")`, mic = `mics[mics.length-1]`;
  await until(micOn); await ev(micOn + ".click()"); await until(mic + "?.on"); await ev(mic + `.hear("And tulips.")`); await ok("speaking adds words, on this computer only", `${box}.value==="I love roses. My knee hurts. And tulips."&&${mic}.processLocally===true&&document.querySelector(".microw").textContent.includes("Listening")`);
  await ev(micOn + ".click()"); await until(`!${mic}.on&&!document.querySelector(".microw").textContent.includes("Listening")`); await ok("pressing again stops it", `${micOn}.getAttribute("aria-pressed")==="false"`);
  await ev(micOn + ".click()"); await until(mic + ".on"); await click("Next"); await until(q("Meet your team")); await ev(mic + `.hear("private talk")`); await click("Back"); await until(q("Tell your team about you")); await ok("leaving the page stops the microphone", `!${mic}.on&&!${box}.value.includes("private talk")`);
  await until(micOn); await ev(micOn + ".click()"); await until(mic + ".on"); await ev(`${box}.dispatchEvent(new Event("input"))`); await ok("so does typing", `!${mic}.on`); await sleep(60);
  await click("Back"); await until(q("What would you like help with?")); await ok("going back keeps the answers", `document.querySelectorAll("#welcome .chip[aria-pressed=true]").length===2`); await click("Next"); await until(q("Tell your team about you")); await ok("and the words", `document.querySelector("#welcome textarea").value.includes("roses")`); await click("Next");
  await until(q("Meet your team")); await ok("the team fits the answers", `[...document.querySelectorAll(".person[aria-pressed=true]")].map((b)=>b.querySelector("span").firstChild.textContent).join()==="Hygieia,Hestia"`); await shot("w5");
  await press("Show everyone"); await until(`document.querySelectorAll(".person").length===14`); await press("Apollo"); await size(390, 844); await ok("and fits a phone", `document.documentElement.scrollWidth<=innerWidth&&document.elementFromPoint(200,300).closest("#welcome")!==null`); await shot("w5-phone"); await size(1440, 900);
  await press("Build my team"); await until(q("Here they are, Maria!")); await sleep(1500); await ok("nothing else shows behind the new team", `document.getElementById("chat").offsetParent===null`); await shot("w6"); await press("Show me around");
  await until(q("Just say what you need")); await shot("g1"); for (const [i, h] of ["They ask first", "See who is doing what", "Ask for more than one thing", "Keep your secrets", "Now try one"].entries()) { await press("Next"); await until(q(h)); await sleep(i === 1 ? 2500 : 300); await shot("g" + (i + 2)); }
  await ok("the guide ends with things to try, for this team", `(()=>{const t=[...document.querySelectorAll(".ideas .idea")].map((b)=>b.textContent).join("|");return t.includes("garden this month")&&t.includes("shopping list")&&!t.includes("interview")})()`);
  await ev(`document.querySelector("#welcome h2").dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true}))`); await until(q("Keep your secrets")); await press("Next"); await until(q("Now try one")); await press("Get to know me"); await until(has("You said: My team has just been set up")); await until(idle); await ok("the team is built, and the AI starts by asking", `document.querySelector(".u").textContent==="Get to know me"&&document.querySelector(".side").offsetParent!==null`);
  await cmd("Page.reload"); await sleep(300); await until(has("Get to know me")); await ok("the welcome does not come back", `document.getElementById("welcome").hidden`);
  rmSync(join(tmp, "d", "me"), { recursive: true }); mkdirSync(join(tmp, "d", "me")); await ev(`[...document.querySelectorAll(".bin")][0].click()`); await click("Delete"); await until(q("Daedalus")); await click("Skip"); await until(`document.querySelector("#sugg button")`);
  await ok("the key leaves the address bar", `location.pathname==="/"&&!location.hash`);
  await shot("home");
  const shown = await ev(`import("/markdown.js").then(({markdown})=>${JSON.stringify(LINKS.map((l) => l[0]))}.map(t=>{const d=document.createElement("div");d.append(...markdown(t));return [d.textContent,d.querySelectorAll("a").length]}))`);
  LINKS.forEach(([t, want, n], i) => ok("link " + t.replace(/[^ -~]/g, "?"), shown[i][0] === want && shown[i][1] === n));
  await say("rich text"); await until(idle + `&&document.querySelector(".a table")`);
  await ok("a reply cannot add pictures or run code", `!document.querySelector("#thread img,#thread script")`);
  await ok("formatting", `document.querySelector(".a strong")&&document.querySelector(".a li li")&&document.querySelector(".a pre").textContent.includes("<script>")`);
  await say("write"); await until(card); await ok("the tab title counts", `document.title==="(1) Daedalus"`); await shot("approve");
  await cmd("Page.reload"); await sleep(300); await until(card); await ok("a reload brings everything back", `document.querySelectorAll(".u").length===2&&document.querySelector(".a table")`);
  await click("Allow once"); await until(idle + "&&!" + card); await ok("allowed", has("Allowed: Write me/budget.md") + "&&" + has("Saved."));
  await say("question"); await until(`document.querySelector(".q")`); await ok("Continue waits for answers", `[...document.querySelectorAll(".go button")].pop().disabled`); await shot("question");
  await ev(`(()=>{const q=document.querySelectorAll(".q");q[0].querySelectorAll("input")[1].click();q[1].querySelector("input").click();const m=q[1].querySelector("input[type=text]");m.value="Garden";m.oninput()})()`);
  await click("Continue"); await until(idle + "&&!" + card); await ok("answers sent", has("Start small; Everyday, Garden"));
  await say("bash"); await until(card); await ok("the command is in full view", `document.querySelector(".ask>pre").textContent==="echo hi<U+202E>; rm x"`); await shot("command");
  await click("No"); await until(idle); await ok("said no", has("You said no") + "&&" + has("deny"));
  await say("slow"); await until(`document.querySelector("#send").getAttribute("aria-label")==="Stop"&&` + has("Working")); await ev(`document.getElementById("box").requestSubmit()`); await until(idle); await ok("stopped", has("You stopped this"));
  const strip = `document.querySelector(".sure")`, rows = `[...document.querySelectorAll(".chatrow .it")]`, row = (t) => until(`(()=>{const b=${rows}.find((b)=>b.textContent===${JSON.stringify(t)});b?.click();return !!b})()`);
  const list = `document.getElementById("list").textContent`, home = `document.querySelector("#chat").className==="home"`;
  await say("slow"); await until(has("Working") + `&&document.querySelector(".live")`); await click("New chat"); await until(home); await ok("a new chat leaves the old one working", `!${strip}&&${rows}.length===1&&!!document.querySelector(".chatrow .spin")`);
  await until(`document.getElementById("pick").offsetParent&&!document.getElementById("pick").disabled`); await say("write"); await until(card); await until(list + `.includes("Needs you")`); await ok("two chats at once", `${rows}.length===2`);
  await ev(`document.getElementById("mic").click()`); await until(mic + ".on"); await click("New chat"); await until(home); await ok("and so does going to another chat", `!${mic}.on`); await until(`document.title==="(1) Daedalus"`); await ok("a chat that needs you is on top, and the tab counts it", `document.querySelector("#list h2").textContent==="Needs you"&&${rows}[0].textContent==="write"`); await shot("chats");
  await ev(`(()=>{const m=document.getElementById("msg");m.value="half a thought";m.oninput()})()`); await row("write"); await until(card); await ok("the message box is per chat", `document.getElementById("msg").value===""`); await click("Allow once"); await until(idle + "&&!" + card);
  await row("rich text"); await until(has("Working") + `&&document.querySelector(".live")`); await ok("the first chat is as you left it", has("Saved.") + "&&" + has("You stopped this")); await ev(`document.getElementById("box").requestSubmit()`); await until(idle);
  await row("write"); await until(has("Saved.") + `&&!document.querySelector(".a table")`); await ev(`[...document.querySelectorAll(".bin")].find((b)=>b.getAttribute("aria-label")==="Delete write").click()`); await until(strip); await ok("deleting asks in the page first", `${strip}.textContent.includes("You cannot get it back")&&!document.getElementById("dlg").open&&document.activeElement.textContent==="Keep it"`); await shot("sure");
  await ev(`${strip}.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}))`); await ok("Escape keeps it", `!${strip}&&${rows}.length===2`);
  await size(390, 844); await ev(`document.getElementById("open").click()`); await shot("drawer"); await ev(`[...document.querySelectorAll(".bin")].find((b)=>b.getAttribute("aria-label")==="Delete write").click()`); await until(strip); await ok("on a phone the sidebar makes way", `document.body.classList.contains("shut")&&document.documentElement.scrollWidth<=innerWidth&&${strip}.getBoundingClientRect().right<=innerWidth`); await size(1440, 900); await ev(`document.getElementById("open").click()`);
  await click("Delete"); await until(`${rows}.length===1`); await until(home); await ok("it is gone, and an empty chat takes its place", `!${list}.includes("write")`);
  await row("rich text"); await until(`document.querySelector(".a table")`); await cmd("Page.reload"); await sleep(300); await until(has("You stopped this") + `&&document.getElementById("pick").offsetParent`); await ok("a reload stays in the same chat", `document.querySelector(".chatrow [aria-current]").textContent==="rich text"`);
  await say("agent"); await until(idle + "&&" + has("Done.")); await ok("steps name the agent", has("Money and Admin: Read me/profile.md"));
  await say("crash"); await until(`document.querySelector(".oops")`); await ok("a crash is shown", has("it broke")); await say("hello"); await until(has("You said: hello")); await ok("and the chat carries on", true);
  await size(390, 844); await ok("fits a phone", `document.documentElement.scrollWidth<=innerWidth`); await shot("phone"); await size(1440, 900);
  const menu = `document.querySelector(".menu")`, item = (t) => ev(`(()=>{const b=[...document.querySelectorAll(".menu button")].find(b=>b.textContent.startsWith(${JSON.stringify(t)}));if(!b)throw new Error("no menu item "+${JSON.stringify(t)});b.click()})()`);
  await until(idle); await ev(`document.getElementById("pick").click()`); await until(menu + `&&${menu}.textContent.includes("Small 5")`);
  await ok("the menu lists this account's models", `${menu}.textContent.includes("Claude default")&&${menu}.textContent.includes("Opus 5")&&!${menu}.textContent.includes("Old 4")`); await shot("models");
  await item("More models"); await ok("older models are one click away", `${menu}.textContent.includes("Old 4")&&${menu}.textContent.includes("Update Claude Code")`); await shot("models-all");
  await item("Small 5"); await until(`document.getElementById("pick").textContent==="Small 5"`); await ok("changing model keeps the chat", has("You said: hello"));
  await ev(`document.getElementById("pick").click()`); await item("ChatGPT"); await until(`document.getElementById("dlg").open`); await ok("a tool that is missing explains itself", `document.getElementById("dlg").textContent.includes("codex login")`); await shot("setup"); await ev(`document.querySelector("#dlg .x").click()`);
  await ev(`document.getElementById("pick").click()`); await item("Use your own Anthropic key"); await until(`document.querySelector("#dlg input")`); await shot("key");
  await ok("a key is hidden as you type", `document.querySelector("#dlg input").type==="password"`);
  await ev(`document.querySelector("#dlg input").value="nope"`); await click("Use this key"); await until(`document.querySelector("#dlg .warn").textContent`); await ok("a bad key is refused", `document.getElementById("dlg").open`);
  await ev(`document.querySelector("#dlg input").value="sk-test-0123456789abcdef"`); await click("Use this key"); await until(`!document.getElementById("dlg").open`);
  await ok("the key does not stay on the page", `!document.documentElement.outerHTML.includes("0123456789abcdef")&&!JSON.stringify({...localStorage,...sessionStorage}).includes("0123456789abcdef")`);
  await until(idle); await click("New chat"); await until(home); await until(`document.getElementById("pick").offsetParent`); await ok("a new chat is empty", `!document.querySelector("#thread").children.length`);
  await ev(`document.getElementById("pick").click()`); await item("Gemini"); await until(`document.querySelector(".gate")`); await ok("Gemini CLI asks for a key", `document.querySelector(".gate").textContent.includes("Add a key for Gemini")`); await shot("gate");
  await ev(`document.getElementById("how").click()`); await until(q("Just say what you need")); await ok("the guide is never shared with the page about the AI", `document.querySelector(".gate").offsetParent===null`); await press("Skip the guide"); await until(`document.querySelector(".gate")?.offsetParent`);
  await click("Use your own Google key"); await until(`document.querySelector("#dlg input")`); await ev(`document.querySelector("#dlg input").value="gm-test-0123456789abcdef"`); await click("Use this key");
  await until(`!document.querySelector(".gate")&&document.getElementById("pick").offsetParent&&document.getElementById("pick").textContent==="Gemini"`); await say("files"); await until(card);
  await ok("Gemini asks in the same way", `${card}.textContent.includes("Create me/a.md?")&&${card}.textContent.includes("Allow changes in me/ in this chat")`); await click("No"); await until(card); await click("No"); await until(card + `?.textContent.includes("app/x.py")`); await click("No"); await until(idle); await ok("and hears the same no", has("cancel cancel cancel"));
  // a photo and a document with a message
  await until(idle); await click("New chat"); await until(home); const give = (js) => ev(`(async()=>{const t=new DataTransfer();${js};const i=document.getElementById("chosen");i.files=t.files;i.onchange()})()`), chips = `[...document.querySelectorAll("#tray .chip2")].map((c)=>c.textContent).join("|")`;
  await give(`const c=document.createElement("canvas");c.width=300;c.height=200;const g=c.getContext("2d");g.fillStyle="#d56a5f";g.fillRect(0,0,300,200);g.fillStyle="#fff3c4";g.fillRect(90,50,120,100);t.items.add(new File([await new Promise((f)=>c.toBlob(f))],"my garden.png"));t.items.add(new File(["# A letter\\n\\nDear **Maria**, <img src=x onerror=boom()>"],"letter.md"))`);
  await until(chips + `==="my garden.png|letter.md"`); await ok("a photo shows small, and it can be sent without words", `!!document.querySelector("#tray canvas")&&!document.getElementById("send").disabled`); await shot("add");
  await ev(`(()=>{const m=document.getElementById("msg");m.value="what is this";m.oninput()})()`); for (const ai of ["Claude", "Gemini"]) { await ev(`document.getElementById("pick").click()`); await item(ai); await until(`document.getElementById("pick").textContent.includes("${ai}")&&document.getElementById("pick").offsetParent`); await until(home); }
  await ok("choosing another AI keeps the words and the files", chips + `==="my garden.png|letter.md"&&document.getElementById("msg").value==="what is this"`); await ev(`(()=>{const m=document.getElementById("msg");m.value="";m.oninput()})()`);
  await give(`t.items.add(new File(["x"],"run.exe"));t.items.add(new File(["x"],".env"))`); await until(`document.getElementById("full").textContent.includes("run.exe")`); await ok("what the team cannot read, or should not, is refused in words", `document.getElementById("full").textContent.includes("passwords or keys")&&${chips}==="my garden.png|letter.md"`);
  await give(`t.items.add(new File(["oops"],"wrong.txt"))`); await until(chips + `.includes("wrong.txt")`); await ev(`document.querySelector("[aria-label='Take off wrong.txt']").click()`); await until(chips + `==="my garden.png|letter.md"`);
  await size(390, 844); await sleep(200); await ok("the added files fit a phone", `document.documentElement.scrollWidth<=innerWidth`); await size(1440, 900);
  await ev(`document.getElementById("box").requestSubmit()`); await until(idle + `&&document.querySelectorAll("#thread .sent .chip2").length===2`); await ok("they go with the message, and the box is empty again", `document.querySelector(".u").textContent.includes("Have a look at this for me.")&&!document.querySelector("#tray .chip2")&&document.querySelector("#thread").textContent.includes("me/files/letter.md")`); await shot("added");
  await cmd("Page.reload"); await sleep(400); await until(`document.querySelectorAll("#thread .sent .chip2").length===2`); await ev(`document.querySelectorAll("#thread .sent .chip2")[1].click()`);
  const pane = `document.querySelector(".filebody")`; await until(pane + `?.textContent.includes("Dear Maria")`); await ok("a file opens in the page, as text only", `!${pane}.querySelector("img")&&${pane}.querySelector("strong")&&document.getElementById("chat").offsetParent===null&&document.querySelector("#files[aria-current=page]")`);
  await ok("only real files are listed, and the one taken off is gone", `(()=>{const t=document.querySelector(".filelist").textContent;return t.includes("my garden.png")&&!t.includes("wrong.txt")&&!t.includes("chats")&&!t.includes("app.json")})()`);
  await ev(`[...document.querySelectorAll(".filelist .it")].find((b)=>b.textContent.includes("garden")).click()`); await until(pane + `?.querySelector("canvas")`); await shot("files"); await size(390, 844); await ev(`document.body.classList.add("shut")`); await sleep(200); await ok("the files fit a phone", `document.documentElement.scrollWidth<=innerWidth`); await shot("files-phone"); await size(1440, 900); await ev(`document.body.classList.remove("shut")`);
  await ev(`(()=>{const i=document.querySelector(".find");i.value="lett";i.oninput()})()`); await ok("find narrows the list", `document.querySelectorAll(".filelist .it").length===1`); await ev(`(()=>{const i=document.querySelector(".find");i.value="";i.oninput()})()`);
  await click("Ask about this"); await until(chips + `==="my garden.png"`); await ok("asking about a file starts a chat with it", `!document.getElementById("chat").hidden&&document.getElementById("papers").hidden&&!document.querySelector("#thread").children.length`); await ev(`document.querySelector("#tray .ib").click()`); await until(`document.getElementById("tray").hidden`);
  await ok("taking off a file from the list does not delete it", `fetch("/api/files",{headers:{"X-Daedalus-Key":sessionStorage.getItem("key")}}).then((r)=>r.json()).then((x)=>x.files.some((f)=>f.name==="my garden.png"))`);
  // the guide, any time
  await until(idle); await ev(`document.getElementById("how").click()`); await until(q("Just say what you need")); await ok("the guide opens again from the sidebar", `document.querySelector(".side").offsetParent!==null&&document.getElementById("chat").hidden`);
  await size(390, 844); await ev(`document.body.classList.add("shut")`); await sleep(300); await ok("and fits a phone", `document.documentElement.scrollWidth<=innerWidth`); await shot("g-phone"); await size(1440, 900); await ev(`document.body.classList.remove("shut")`);
  await press("Skip the guide"); await until(`document.getElementById("welcome").hidden&&!document.getElementById("chat").hidden`); await ok("skipping goes back to the chat", `document.getElementById("msg").offsetParent!==null&&!document.body.classList.contains("touring")`);
  await ev(`document.getElementById("how").click()`); await until(q("Just say what you need")); await ev(`document.getElementById("team").click()`); await until(`document.querySelectorAll("#people .it").length===3`); await ok("Your team takes the place of the guide", `document.getElementById("welcome").hidden&&!document.body.classList.contains("touring")`);
  await click("New chat"); await until(home); await ev(`(()=>{const m=document.getElementById("msg");m.value="my long message";m.oninput()})()`);
  await ev(`document.getElementById("how").click()`); await until(q("Just say what you need")); for (const h of ["They ask first", "See who is doing what", "Ask for more than one thing", "Keep your secrets", "Now try one"]) { await press("Next"); await until(q(h)); } await ev(`document.querySelector(".ideas .idea").click()`); await until(home); await sleep(400); await ok("an idea lands under what was typed, not sent", `/^my long message\\n\\n.{10}/.test(document.getElementById("msg").value)&&!document.querySelector("#thread").children.length`); await ev(`(()=>{const m=document.getElementById("msg");m.value="";m.oninput()})()`);
  await ev(`document.getElementById("how").click()`); await until(q("Just say what you need")); await ev(`document.querySelector(".chatrow .it").click()`); await until(`document.getElementById("welcome").hidden&&document.querySelectorAll("#thread>*").length>0`); await ok("choosing a chat leaves the guide", `!document.body.classList.contains("touring")`);
  // the team view shows what is going on, and only that
  await ok("an odd name still gets a costume", `import("/world.js").then((w)=>["constructor","toString","x"].every((n)=>Object.hasOwn(w.COSTUMES,w.usual(n))))`);
  await ok("a look from an older version is accepted", `fetch("/api/look",{method:"POST",headers:{"X-Daedalus-Key":sessionStorage.getItem("key"),"Content-Type":"application/json"},body:JSON.stringify({world:"quest",looks:{myth:{reviewer:{costume:"mage",colour:2}}}})}).then((r)=>r.ok)`);
  await until(idle); await ev(`document.getElementById("team").click()`); await until(`document.body.classList.contains("away")`); const people = `[...document.querySelectorAll("#people .it")].map((b)=>b.textContent)`;
  await until(people + `.length===3`); await ok("the team, and nobody is busy", people + `.join("|")==="DaedalusMaster inventorArchitect · Free|AthenaGoddess of wisdomReviewer · Free|HermesMessenger of the godsGuide · Free"&&document.getElementById("chat").offsetParent===null`); await sleep(400); await shot("team");
  await ok("the picture is drawn", `(()=>{const c=document.getElementById("stage"),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;const s=new Set();for(let i=0;i<d.length;i+=4001*4)s.add(d[i]+","+d[i+1]+","+d[i+2]);return c.width>500&&s.size>8})()`);
  await ev(`document.querySelector("[data-agent=reviewer]").click()`); await until(`document.querySelector("#person h2")`); await ev(`document.querySelector("#person [aria-label='Hephaestus']").click()`); await ev(`document.querySelector("#person [aria-label='Main colour 3']").click()`); await sleep(300); await shot("team-look");
  await ok("a costume and a colour are kept", `fetch("/api/team",{headers:{"X-Daedalus-Key":sessionStorage.getItem("key")}}).then((r)=>r.json()).then((t)=>t.world==="myth"&&JSON.stringify(t.looks.myth.reviewer)==='{"colour":2,"costume":"forge"}')`);
  await ok("two quick changes are both saved, with no error", `!document.getElementById("legend").textContent.includes("not saved")`);
  await ok("the name, the god and the story follow", `(()=>{const t=document.getElementById("person").textContent;return document.querySelector("#person h2").textContent==="Hephaestus"&&t.includes("God of fire and the forge")&&t.includes("Reviewer. ")&&t.includes("Achilles")&&t.includes("Hammer")})()`);
  await ev(`document.querySelector("#person [aria-label='Hermes']").click()`); await sleep(200); await ok("two swap, so nobody is there twice", people + `.map((x)=>x.replace(/(Master|God|Mess).*/,"")).join()==="Daedalus,Hermes,Hephaestus"`); await ev(`document.querySelector("#person [aria-label='Athena']").click()`); await ev(`document.querySelector("[data-agent=_guide]").click()`); await ev(`document.querySelector("#person [aria-label='Hermes']").click()`); await sleep(200); await ev(`document.querySelector("[data-agent=reviewer]").click()`);
  await ok("all gods have words, a story and a power", `Promise.all([import("/world.js"),import("/powers.js"),import("/gods.js")]).then(([w,p,g])=>Object.keys(w.COSTUMES).length===22&&Object.keys(w.COSTUMES).every((x)=>{const k=g.GODS[x];return p.POWERS[x]&&k.name&&k.of&&k.also&&k.myth&&k.signs&&k.lines.length>3}))`);
  // the fun must never look like work: an hour in the courtyard, played fast on a picture of its own
  await ok("only those who are free talk and play", `(async()=>{const [w,p,g]=await Promise.all([import("/world.js"),import("/powers.js"),import("/gods.js")]),real=window.requestAnimationFrame,c=document.createElement("canvas");c.style.width="960px";document.body.append(c);const said=new Set(),shown=new Set(),undo=[];
    const ctx=c.getContext("2d"),write=ctx.fillText.bind(ctx);ctx.fillText=(x,...a)=>{said.add(x);write(x,...a)};for(const id in p.POWERS){const o=p.POWERS[id],f=o.front;o.front=(...a)=>{shown.add(id);f?.(...a)};undo.push(()=>{if(f)o.front=f;else delete o.front})}
    let now=performance.now(),next=null;window.requestAnimationFrame=(f)=>{next=f;return 0};const who=[["thunder","rest"],["hearth","rest"],["poet","work"],["strength","need"]].map(([x,state])=>({id:x,name:g.GODS[x].name,look:w.look({costume:x}),state})),s=w.stage(c,()=>{});s.show(who,null);s.play(true);s.greet("poet");s.greet("strength");
    for(let i=0;i<2500;i++){const f=next;next=null;f?.(now+=100)}s.play(false);window.requestAnimationFrame=real;undo.forEach((f)=>f());c.remove();const has=(x)=>g.GODS[x].lines.some((l)=>said.has(l));
    return said.has("Shoes off, please.")&&said.has("Shoes.")&&(has("thunder")||has("hearth"))&&!has("poet")&&!has("strength")&&shown.has("thunder")&&shown.has("hearth")&&!shown.has("poet")&&!shown.has("strength")})()`);
  await click("Talk to Athena"); await until(`!document.getElementById("chat").hidden&&document.getElementById("world").hidden`); await ok("talking to someone starts a chat", `document.getElementById("msg").value==="Ask Athena (the Reviewer) to "`);
  await ev(`(()=>{const m=document.getElementById("msg");m.value="look at my plan";m.oninput()})()`); await ev(`document.getElementById("team").click()`); await until(people + `.length===3`); await ev(`document.querySelector("[data-agent=architect]").click()`); await click("Talk to Daedalus"); await until(`document.getElementById("world").hidden`); await ok("words already typed are kept", `document.getElementById("msg").value==="Ask Daedalus (the Architect) to look at my plan"`);
  await until(`document.getElementById("pick").offsetParent`); await ev(`document.getElementById("pick").click()`); await item("Claude"); await until(`document.getElementById("pick").textContent.includes("Claude")||document.getElementById("pick").textContent==="Small 5"`); await until(home); await say("helper"); await until(card); await ev(`document.getElementById("team").click()`); await until(people + `.join("|").includes("AthenaGoddess of wisdomNeeds you: helper")`); for (let i = 0; i < 11; i++) writeFileSync(join(tmp, "d", "core", "agents", "a" + String(i).padStart(2, "0") + ".md"), `---\nname: a${i}\ndescription: x\n---\n`);
  await click("New chat"); await ev(`document.getElementById("team").click()`); await until(people + `.length===14`); await ok("with too many people, the picture says so", `document.getElementById("more").textContent==="2 more are in the list below."`);
  await ok("and still draws the one who needs you", `(()=>{const c=document.getElementById("stage"),g=c.getContext("2d"),d=g.getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=4)if(d[i]===255&&d[i+1]===138&&d[i+2]===122)return true;return false})()`);
  for (let i = 0; i < 11; i++) rmSync(join(tmp, "d", "core", "agents", "a" + String(i).padStart(2, "0") + ".md")); await click("New chat"); await ev(`document.getElementById("team").click()`); await until(people + `.length===3`);
  await ok("the right agent puts a hand up", people + `[2]==="HermesMessenger of the godsGuide · Free"`); await sleep(2500); await shot("team-needs");
  await ev(`document.querySelector("[data-agent=reviewer]").click()`); await click("Answer"); await until(card); await click("No"); await until(idle); await ok("and is free again after your answer", `document.getElementById("world").hidden`);
  await click("Dark"); await ev(`document.getElementById("team").click()`); await size(390, 844); await ev(`document.body.classList.add("shut")`); await sleep(300); await ok("the team fits a phone", `document.documentElement.scrollWidth<=innerWidth&&document.getElementById("stage").getBoundingClientRect().right<=innerWidth`); await shot("team-phone"); await size(1440, 900); await ev(`document.body.classList.remove("shut")`); await click("New chat"); await until(home);
  // stop the app, start it again, and carry on an old chat
  web.kill(); await sleep(400); problems.length = 0; await cmd("Page.navigate", { url: "about:blank" }); await cmd("Page.navigate", { url: await serve() }); await until(`${rows}.length>0`);
  await row("rich text"); await until(has("You said: hello") + "&&" + idle + `&&document.getElementById("pick").offsetParent`); await sleep(300); const before = await ev(`document.querySelectorAll("#thread>*").length`);
  await say("after the restart"); await until(has("You said: after the restart") + "&&" + idle); await ok("an old chat carries on, and keeps every old reply", `document.querySelector(".a table")&&document.querySelectorAll("#thread>*").length===${before + 2}&&document.querySelector("#thread").lastElementChild.textContent==="You said: after the restart"`);
  await click("Light"); await ok("the line of steps stands in the same column as the reply", `(()=>{const e=document.querySelector("#thread .steps"),a=document.querySelector("#thread .a");return !!e&&!!a&&Math.abs(e.getBoundingClientRect().left-a.getBoundingClientRect().left)<2})()`); await shot("light");
  await ev(`(()=>{const e=document.querySelector("#thread .steps");e.open=true;e.scrollIntoView({block:"center"})})()`); await ok("and opens downwards", `(()=>{const e=document.querySelector("#thread .steps");return e.querySelector("ul").getBoundingClientRect().top>=e.querySelector("summary").getBoundingClientRect().bottom-1})()`); await shot("light-steps"); await ev(`document.querySelector("#thread .steps").open=false`);
  await ev(`document.getElementById("how").click()`); await until(q("Just say what you need")); await press("Next"); await until(q("They ask first")); await shot("light-guide"); await press("Skip the guide"); await until(`document.getElementById("welcome").hidden`);
  await ev(`document.getElementById("team").click()`); await until(`document.body.classList.contains("away")`); await sleep(300); await shot("light-team"); await ev(`document.querySelector(".chatrow .it").click()`); await until(`document.getElementById("world").hidden`);
  await click("Dark"); await ok("dark", `document.documentElement.dataset.theme==="dark"`); await shot("dark");
  await ev(`document.getElementById("quit").click()`); await until(`document.querySelector(".gate")?.textContent.includes("Daedalus has stopped")`); await ok("Quit stops it and says so", `document.querySelector(".side").offsetParent===null`); await shot("stopped");
  await ok("no errors on the page " + problems.join(" | "), !problems.length);
} catch (e) { failed++; console.log("FAIL  " + e.message); await shot("failed"); }
chrome.kill(); web.kill(); await sleep(300);
try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Chrome may still be closing */ }
console.log(failed ? failed + " FAILED" : "ALL OK");
process.exit(failed ? 1 : 0);
