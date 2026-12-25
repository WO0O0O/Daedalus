// Drives the real page in Chrome against the stand-in, so it costs nothing.  node app/tests/page.mjs [folder for pictures]
// Needs Node 22+ and Google Chrome (or CHROME=/path/to/chrome).
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), app = dirname(here), pictures = process.argv[2];
const tmp = mkdtempSync(join(tmpdir(), "daedalus-page-"));
mkdirSync(join(tmp, "d", "me"), { recursive: true });
const py = `import sys; sys.path.insert(0, sys.argv[1]); import server; w = server.Server(server.App(sys.argv[2], sys.argv[3])); print(w.link, flush=True); w.serve_forever()`;
const web = spawn("python3", ["-c", py, app, join(tmp, "d"), join(here, "fake_claude.py")], { env: { ...process.env, FAKE_LOG: join(tmp, "log") }, stdio: ["ignore", "pipe", "inherit"] });
const link = await new Promise((r) => web.stdout.once("data", (d) => r(String(d).trim())));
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
  else if (o.method === "Log.entryAdded" && o.params.entry.level === "error") problems.push(o.params.entry.text);
};
const cmd = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const size = (width, height) => cmd("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
async function ev(e) {
  const r = await cmd("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description + " in " + e);
  return r.result.result.value;
}
async function until(e, s = 15) { for (let i = 0; i < s * 20; i++) { if (await ev(e)) return; await sleep(50); } throw new Error("waited too long for " + e); }
const ok = async (name, e) => { const good = typeof e === "string" ? await ev(e) : e; if (!good) failed++; console.log((good ? "ok    " : "FAIL  ") + name); };
const say = (t) => ev(`(()=>{const m=document.getElementById("msg");m.value=${JSON.stringify(t)};m.oninput();document.getElementById("box").requestSubmit()})()`);
const click = (t) => ev(`(()=>{const b=[...document.querySelectorAll("button")].filter(b=>b.offsetParent&&!b.disabled&&b.textContent.trim()===${JSON.stringify(t)}).pop();if(!b)throw new Error("no button "+${JSON.stringify(t)});b.click()})()`);
const has = (t) => `document.querySelector("#thread").textContent.includes(${JSON.stringify(t)})`;
const idle = `!document.querySelector(".live")`, card = `document.querySelector(".ask")`;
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
  await cmd("Page.navigate", { url: link });
  await until(`document.querySelector("#sugg button")`);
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
  await say("agent"); await until(idle + "&&" + has("Done.")); await ok("steps name the agent", has("Money and Admin: Read me/profile.md"));
  await say("crash"); await until(`document.querySelector(".oops")`); await ok("a crash is shown", has("it broke")); await say("hello"); await until(has("You said: hello")); await ok("and the chat carries on", true);
  await size(390, 844); await ok("fits a phone", `document.documentElement.scrollWidth<=innerWidth`); await shot("phone"); await size(1440, 900);
  await until(idle); await click("New chat"); await until(`document.querySelector("#chat").className==="home"`); await ok("a new chat is empty", `!document.querySelector("#thread").children.length`);
  await click("Dark"); await ok("dark", `document.documentElement.dataset.theme==="dark"`); await shot("dark");
  await ok("no errors on the page " + problems.join(" | "), !problems.length);
} catch (e) { failed++; console.log("FAIL  " + e.message); await shot("failed"); }
chrome.kill(); web.kill(); await sleep(300);
try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Chrome may still be closing */ }
console.log(failed ? failed + " FAILED" : "ALL OK");
process.exit(failed ? 1 : 0);
