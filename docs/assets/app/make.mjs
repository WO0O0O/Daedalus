// Takes the pictures of the app for the README: the real app in Chrome, with a stand-in AI and a made-up example.  node docs/assets/app/make.mjs
// Needs Node 22+ and Google Chrome (or CHROME=/path/to/chrome).
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "../../.."), tmp = mkdtempSync(join(tmpdir(), "daedalus-pictures-")), d = join(tmp, "Daedalus");
mkdirSync(join(d, "me"), { recursive: true }); for (const f of ["core", "scripts", ".claude", ".agents", ".codex", ".opencode"]) cpSync(join(root, f), join(d, f), { recursive: true });
const py = `import sys; sys.path.insert(0, sys.argv[1]); import server, launch; launch.has_icon = lambda *a: None; w = server.Server(server.App(sys.argv[2], {"claude": sys.argv[3], "chatgpt": None, "gemini": None})); print(w.link, flush=True); w.serve_forever()`;
const web = spawn("python3", ["-c", py, join(root, "app"), d, join(here, "demo_claude.py")], { stdio: ["ignore", "pipe", "inherit"] }), link = await new Promise((r) => web.stdout.once("data", (x) => r(String(x).trim())));
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + join(tmp, "profile"), "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const host = await new Promise((r) => { let l = ""; chrome.stderr.on("data", (x) => { l += x; const m = /ws:\/\/([^/\s]+)\//.exec(l); if (m) r(m[1]); }); });
const ws = new WebSocket((await (await fetch(`http://${host}/json`)).json()).find((x) => x.type === "page").webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let id = 0; const waiting = new Map(); ws.onmessage = (m) => { const o = JSON.parse(m.data); waiting.get(o.id)?.(o); };
const cmd = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (e) => { const r = (await cmd("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description + " in " + e); return r.result.value; };
const until = async (e) => { for (let i = 0; i < 300; i++) { if (await ev(e)) return; await sleep(50); } throw new Error("waited too long for " + e); };
const click = (t) => until(`(()=>{const b=[...document.querySelectorAll("button")].filter((b)=>b.offsetParent&&!b.disabled&&b.textContent.trim()===${JSON.stringify(t)}).pop();b?.click();return !!b})()`);
const say = async (t) => { await until(`document.getElementById("pick").offsetParent`); await ev(`(()=>{const m=document.getElementById("msg");m.value=${JSON.stringify(t)};m.oninput();document.getElementById("box").requestSubmit()})()`); };
const shot = async (name) => { await sleep(500); writeFileSync(join(here, name + ".png"), Buffer.from((await cmd("Page.captureScreenshot")).result.data, "base64")); console.log(name); };
try {
  await cmd("Page.enable"); await cmd("Emulation.setDeviceMetricsOverride", { width: 1280, height: 780, deviceScaleFactor: 1.5, mobile: false });
  await cmd("Page.navigate", { url: link }); await until(`document.querySelector(".sign")`); await sleep(5500); await shot("opening");
  await ev(`fetch("/api/build",{method:"POST",headers:{"X-Daedalus-Key":sessionStorage.getItem("key"),"Content-Type":"application/json"},body:JSON.stringify({answers:{name:"Maria",situation:"Retired",help:[],words:"I cook for two, and one of us cannot eat nuts.",replies:"short",agents:["home-and-travel","hobbies-and-wellbeing","writer"],off_limits:[]}})}).then((r)=>{if(!r.ok)throw new Error("not built")})`);
  await click("Skip"); await click("Light"); await say("What can I do in the garden this week? My knee hurts"); await until(`document.querySelector(".steps,.live")`); await click("New chat"); await until(`document.getElementById("chat").className==="home"`);
  await say("Three easy dinners for two, and a shopping list"); await until(`document.querySelector(".ask")`); await sleep(600); await shot("chat");
  await ev(`document.getElementById("team").click()`); await until(`document.querySelectorAll("#people .it").length===6`); await ev(`[...document.querySelectorAll("#people .it")].find((b)=>b.textContent.startsWith("Hestia")).click()`); await sleep(6000);
  // wait until two of them talk: a bubble is the only long line written on the picture
  await ev(`(()=>{const c=document.getElementById("stage").getContext("2d"),f=c.fillText.bind(c);c.fillText=(x,...a)=>{if(x.length>13)window.spoke=Date.now();f(x,...a)}})()`); await until(`Date.now()-(window.spoke||0)<200`).catch(() => {}); await shot("team");
  await click("Answer"); await click("Allow once"); await until(`document.querySelector("#thread").textContent.includes("Saved.")`);
  await ev(`document.getElementById("files").click()`); await until(`document.querySelector(".filelist .it")`); await ev(`[...document.querySelectorAll(".filelist .it")].find((b)=>b.textContent.includes("shopping")).click()`); await until(`document.querySelector(".filebody table")`); await shot("files");
} finally { ws.close(); chrome.kill(); web.kill(); await sleep(500); rmSync(tmp, { recursive: true, force: true }); }
process.exit(0);
