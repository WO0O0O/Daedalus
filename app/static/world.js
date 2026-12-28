// Your team as the Greek gods, in Daedalus's courtyard. Where they stand and the red mark show what is true: see STATE_WORDS.
// Only someone who is free talks for fun or shows a power, so that play never looks like work.
import { GODS, knows, line, talk } from "/gods.js";
import { POWERS } from "/powers.js";
import { CLOUD, HI, INK, SKY, STONE, cloud, cypress, noise, ramp, rnd, sheet } from "/pixel.js";

import { figure } from "/figures.js";
export * from "/figures.js";

export const STATE_WORDS = { work: "Working", need: "Needs you", rest: "Free" };
// who is who until you change it. An agent that you made yourself keeps its own name, and looks like one of the OTHERS
const USUAL = { architect: "builder", reviewer: "wisdom", _guide: "messenger", "chief-of-staff": "thunder", "home-and-travel": "hearth", "hobbies-and-wellbeing": "health", "money-and-admin": "under", "learning-tutor": "memory", writer: "poet", "career-coach": "victory", marketer: "love", "web-designer": "rainbow", "software-engineer": "forge", "project-builder": "fire", "data-science": "stars", "research-analyst": "hunter", "investing-analyst": "sea" };
const OTHERS = ["hero", "gorgon", "oracle", "thread", "bull"];
export const usual = (id) => Object.hasOwn(USUAL, id) ? USUAL[id] : OTHERS[[...id].reduce((n, x) => (n * 31 + x.charCodeAt(0)) >>> 0, 7) % OTHERS.length];
export const ours = (id) => Object.hasOwn(USUAL, id);

// ---- the courtyard. People move on a floor of 1200 by 600; the picture is 480 by 240
const W = 1200, H = 600;
export const ROOM = 12;     // ROOM: how many people fit in the picture
const PW = 480, PH = 240, Z = PW / W;
const SPOTS = [[190, 425], [430, 405], [770, 405], [1010, 425], [310, 525], [890, 525], [600, 415], [600, 550], [90, 535], [1110, 535], [480, 565], [730, 565]];
let yard = null;
function courtyard() {
  if (yard) return yard; const p = sheet(PW, PH), sun = 318, S = STONE;
  for (let y = 0; y < 92; y++) for (let x = 0; x < PW; x++) p.dot(x, y, ramp(SKY, Math.pow(y / 92, 1.2) * 0.8 + 0.1 + Math.max(0, 1 - Math.hypot((x - sun) * 0.5, y - 84) / 74) * 0.3, x, y));
  cloud(p, 210, 40, 52, 8, 11, CLOUD); cloud(p, 380, 58, 44, 6, 13, CLOUD); cloud(p, 262, 66, 26, 4, 19, CLOUD); cloud(p, 120, 60, 36, 5, 23, CLOUD);
  for (let y = -13; y < 4; y++) for (let x = -13; x <= 13; x++) if (x * x + y * y < 176) p.dot(sun + x, 88 + y, y > 0 ? "#ffedb8" : "#fff8dc");
  for (let x = 90; x < 250; x++) { const u = (x - 90) / 160, y0 = 92 - Math.round(17 * Math.sin(u * Math.PI) * (0.5 + noise(x / 12, 3, 31) * 0.7)); for (let y = y0; y < 92; y++) p.dot(x, y, noise(x / 3, y / 3, 31) > 0.68 ? "#a8586b" : "#7b4470"); }
  const sea = ["#f0a062", "#b9626a", "#74406f", "#46305f"]; for (let y = 92; y < 120; y++) for (let x = 0; x < PW; x++) { const r = rnd(x / 5 | 0, y, 7), near = Math.abs(x - sun) < 5 + (y - 92) * 0.7; p.dot(x, y, near && r > 0.4 ? (r > 0.7 ? HI : "#fbc873") : r > 0.93 ? "#d8806a" : ramp(sea, (y - 92) / 30, x, y)); }
  // a low wall, then the floor
  p.box(0, 113, PW, 3, S.hi); p.box(0, 116, PW, 2, S.md); for (let x = 0; x < PW; x += 9) { p.box(x + 1, 118, 5, 12, S.md); p.box(x + 4, 118, 2, 12, S.lt); p.box(x + 1, 118, 1, 12, S.sh); p.box(x + 6, 118, 4, 12, "#4a315f"); } p.box(0, 129, PW, 3, S.lt); p.box(0, 131, PW, 1, S.sh);
  const floor = ["#7a4f6b", "#96637a", "#b07a80", "#c99485", "#dcae90"], rows = [132, 140, 150, 163, 179, 198, 220, 240];
  for (let r = 0; r < rows.length - 1; r++) for (let y = rows[r]; y < rows[r + 1]; y++) for (let x = 0; x < PW; x++) {
    const wide = 26 + r * 9, at = (x - PW / 2) + (r % 2) * wide / 2 + 4000, tile = Math.floor(at / wide), gap = y === rows[r] || Math.floor(at) % Math.round(wide) === 0;
    const glow = Math.max(0, 1 - Math.abs(x - sun + (y - 132) * 0.5) / (70 + (y - 132) * 0.9)); let t = 0.3 + (rnd(tile, r, 41) - 0.5) * 0.2 + glow * 0.42 + (noise(x / 5, y / 3, 43) - 0.5) * 0.12 - (y - 132) / 520; if (y === rows[r] + 1) t += 0.12; p.dot(x, y, gap ? ramp(floor, t - 0.3, x, y) : ramp(floor, t, x, y));
  }
  // the labyrinth, laid in the floor in small stones
  for (let y = -26; y <= 26; y++) for (let x = -72; x <= 72; x++) { const a = Math.hypot(x / 72, y / 26), ring = Math.floor(a * 7), ang = Math.atan2(y / 26, x / 72), open = Math.abs(((ang - ring * 2.3) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI) < 0.24; if (a > 1) continue; const wall = ring % 2 === 1 && !open; if (wall || a > 0.95) p.dot(240 + x, 186 + y, rnd(x, y, 47) > 0.2 ? "#6b3f66" : "#80506f"); else if (a < 0.1) p.dot(240 + x, 186 + y, "#c2413f"); }
  // columns with beams and a vine
  const col = (x, w, y0, y1) => { p.box(x - 2, y1 - 4, w + 4, 4, S.md); p.box(x + w - 1, y1 - 4, 3, 4, S.hi); for (let i = 0; i < w; i++) p.box(x + i, y0, 1, y1 - y0 - 4, i === 0 ? S.dk : i >= w - 2 ? S.hi : i % 3 === 1 ? S.sh : i > w / 2 ? S.lt : S.md); p.box(x - 3, y0, w + 6, 4, S.lt); p.box(x + w, y0, 3, 4, S.hi); p.box(x - 1, y0 + 4, w + 2, 2, S.sh); };
  cypress(p, 60, 128, 74, 6, 53); cypress(p, 76, 128, 52, 5, 57); cypress(p, 424, 128, 66, 6, 59);
  p.box(0, 14, 112, 8, S.md); p.box(0, 14, 112, 1, S.hi); p.box(0, 21, 112, 1, S.dk); p.box(372, 14, 108, 8, S.md); p.box(372, 14, 108, 1, S.hi); p.box(372, 21, 108, 1, S.dk); for (let x = 3; x < PW; x += 8) if (x < 108 || x > 374) p.box(x, 16, 3, 4, S.sh);
  for (const x of [10, 90]) col(x, 13, 22, 140); for (const x of [380, 456]) col(x, 13, 22, 140);
  const leaf = ["#26392f", "#3f5a3c", "#6d7f45", "#b39a52"], vine = (x, y, n) => p.box(x, y, 2, 2, leaf[Math.min(3, rnd(n, 3) * 3 + (rnd(n, 4) > 0.86 ? 1 : 0) | 0)]);
  for (const from of [0, 374]) { for (let i = 0; i < 230; i++) vine(from + rnd(i, from + 1) * 104, 10 + rnd(i, from + 2) * 9 * (0.5 + noise(i / 9, 1, 61)), i); for (let n = 0; n < 9; n++) { const x = from + 4 + n * 11.5 + rnd(n, 5) * 5, long = 6 + rnd(n, from + 6) * 16; for (let y = 0; y < long; y += 2) vine(x + Math.sin(y / 4 + n) * 1.6, 21 + y, n * 31 + y); if (n % 3 === 0) p.box(x, 21 + long, 2, 3, "#74406f"); } }
  // jars, and a wing on its stand
  const jar = (x, y, r) => { for (let j = 0; j < r * 3; j++) { const u = j / (r * 3), w = Math.max(1, Math.round(r * (u < 0.14 ? 0.62 : u < 0.26 ? 0.4 : Math.sin(Math.min(1, (u - 0.2) * 1.18) * Math.PI) * 0.95 + 0.12))); p.box(x - w, y - r * 3 + j, w * 2, 1, u > 0.45 && u < 0.62 ? (j % 2 ? "#2c2047" : "#e0a060") : "#b9603c"); p.box(x + w - 2, y - r * 3 + j, 2, 1, "#f0a062"); p.box(x - w, y - r * 3 + j, 1, 1, "#6e3040"); } };
  jar(34, 146, 7); jar(48, 150, 5); jar(440, 146, 7); jar(116, 143, 5);
  yard = p.c; return yard;
}
function desk(g, x, y, busy, t) {      // drawn in front of whoever works at it
  const b = (a, d, w, h, col) => { g.fillStyle = col; g.fillRect(x + a, y + d, w, h); }, s = STONE;
  b(9, 0, 36, 1, "rgba(35,26,53,.35)"); for (const i of [12, 38]) { b(i, -15, 4, 15, s.sh); b(i + 2, -15, 2, 15, s.lt); } b(9, -18, 37, 3, s.md); b(9, -19, 37, 1, s.hi); b(8, -19, 1, 4, INK); b(46, -19, 1, 4, INK); b(9, -15, 37, 1, INK);
  b(32, -22, 9, 3, "#fbe9c4"); b(31, -23, 1, 4, "#c08a58"); b(41, -23, 1, 4, "#c08a58");
  if (busy) { b(16, -20, 13, 1, "#fff8e8"); b(18, -21, 1 + ((t * 5) % 9 | 0), 1, "#7a5a6a"); b(42, -22, 3, 3, "#b9603c"); b(43, -25 - ((t * 8 | 0) % 2), 1, 3, HI); }
}

const SHOW = 2.9, SAY = 3.1;      // seconds that a power and a bubble last
/** A stage on a canvas. people: [{id, name, look, state}]. onPick(id) when one is clicked. */
export function stage(canvas, onPick) {
  const c = canvas.getContext("2d"), pic = sheet(PW, PH), g = pic.g, still = matchMedia("(prefers-reduced-motion:reduce)");
  let people = [], on = false, at = new Map(), last = 0, k = 1, chosen = null, clock = 0;
  let chat = null, said = null, quiet = 2.5; const acts = new Map();      // who talks with whom, the bubble that is up, and who shows a power
  const font = () => getComputedStyle(canvas).fontFamily;
  function fit() {      // whole pixels only: the browser then makes it a little smaller, so every pixel has the same size
    const w = canvas.clientWidth; if (!w) return;
    k = Math.max(1, Math.ceil((w * Math.min(2, devicePixelRatio || 1)) / PW)); if (canvas.width !== PW * k) { canvas.width = PW * k; canvas.height = PH * k; }
  }
  function free(n, id) {      // somewhere to walk to: not on top of anybody, and not where people wait for you
    const wait = people.some((q) => q.state === "need"), me = at.get(id), left = me.x < asks(); let to, most = -1;
    for (let i = 0; i < 30; i++) {      // the place with the most room around it
      const p = [90 + ((n * 337 + Math.random() * 1020) % 1020), 395 + Math.random() * 160]; if (wait && (left ? p[0] > 340 : p[0] < 870)) continue;      // never past, or behind, someone who waits for you
      const room = Math.min(200, ...[...at].filter(([k]) => k !== id).flatMap(([, a]) => [[a.x, a.y], ...(a.to ? [a.to] : [])]).map(([x, y]) => Math.hypot(x - p[0], (y - p[1]) * 1.6))); if (room > most) { most = room; to = p; } if (room > 130) break;
    }
    return to || [at.get(id).x, at.get(id).y];
  }
  const by = (id) => people.find((q) => q.id === id), idle = (q) => q?.state === "rest" && at.has(q.id) && !at.get(q.id).leaving && !acts.has(q.id);      // leaving: work is done, but they still stand at the desk
  const act = (q) => acts.set(q.id, clock), speak = (id, text, after = 0) => { said = { id, text, from: clock + after, end: clock + after + SAY + text.length * 0.025 }; };      // after a power, or the bubble would cover it
  const hush = () => { if (chat) for (const q of [chat.a, chat.b]) { const a = at.get(q.id); if (a && !a.to) a.pause = 1 + Math.random() * 3; } chat = null; quiet = 3 + Math.random() * 4; };
  const calm = () => { chat = said = null; acts.clear(); };
  const asks = () => { const x = people.filter((q) => q.state === "need" && at.has(q.id)).map((q) => at.get(q.id).x); return x.length ? x.reduce((n, v) => n + v, 0) / x.length : 600; };      // where they wait, on average
  const middle = (a) => a.x > 330 && a.x < 880;
  function play(dt) {      // the small life of those who are free. Work and questions always come first
    for (const [id, from] of acts) if (clock - from > SHOW || by(id)?.state !== "rest") acts.delete(id);
    if (said && (clock > said.end || by(said.id)?.state !== "rest")) said = null;
    const wait = people.some((q) => q.state === "need");
    if (wait) for (const q of people) if (q.state === "rest" && at.has(q.id) && middle(at.get(q.id))) { acts.delete(q.id); if (said?.id === q.id) said = null; }      // the floor is for whoever needs you
    if (chat) {
      const a = at.get(chat.a.id), b = at.get(chat.b.id);
      if (![chat.a, chat.b].every((q) => by(q.id)?.state === "rest") || (wait && (middle(a) || middle(b))) || clock > chat.late) { said = null; return hush(); }
      if (b.to) return;
      a.dir = b.x > a.x ? 1 : -1; b.dir = -a.dir;
      if (said) return;
      if (!chat.words.length) { if (Math.random() < 0.6 && idle(chat.last)) act(by(chat.last.id)); return hush(); }
      const [id, text] = chat.words.shift(); chat.last = by(id); return speak(id, text);
    }
    if (said || (quiet -= dt) > 0) return;
    const free = people.filter((q) => idle(q) && !at.get(q.id).walking); if (!free.length) { quiet = 1; return; }
    const one = free[Math.random() * free.length | 0], a = at.get(one.id);
    if (free.length > 1 && Math.random() < 0.6 && !(wait && middle(a)) && free.some((q) => q !== one && !(wait && (at.get(q.id).x < asks()) !== (a.x < asks())))) {
      const near = (q) => Math.hypot(at.get(q.id).x - a.x, at.get(q.id).y - a.y), rest = free.filter((q) => q !== one && !(wait && (at.get(q.id).x < asks()) !== (a.x < asks()))), known = rest.filter((q) => knows(one.look.id, q.look.id)), pool = known.length && Math.random() < 0.8 ? known : rest, two = pool.sort((p, q) => near(p) - near(q))[Math.random() < 0.7 ? 0 : Math.random() * pool.length | 0];
      const side = [-1, 1].sort((p, q) => Math.abs(a.x + p * 135 - at.get(two.id).x) - Math.abs(a.x + q * 135 - at.get(two.id).x)).find((d) => !(wait && middle({ x: a.x + d * 135 })) && a.x + d * 135 > 80 && a.x + d * 135 < 1120 && !people.some((q) => q !== one && q !== two && at.has(q.id) && Math.hypot(at.get(q.id).x - a.x - d * 135, at.get(q.id).y - a.y) < 70));
      if (side) { a.to = null; at.get(two.id).to = [a.x + side * 135, a.y]; chat = { a: one, b: two, words: talk(one, two), last: one, late: clock + 40 }; return; }
    }
    if (Math.random() < 0.65) speak(one.id, line(one.look.id), SHOW);
    act(one); quiet = 5 + Math.random() * 5;
  }
  function move(dt) {
    people.forEach((q, i) => {
      const [dx, dy] = SPOTS[i % SPOTS.length]; let a = at.get(q.id);
      if (!a) at.set(q.id, a = { x: dx - 46, y: dy, dir: 1, pause: 1 + i * 0.7, to: null });
      if (a.was === "work" && q.state === "rest") { a.leaving = true; a.to = null; a.pause = 0; } a.was = q.state; if (q.state !== "rest") a.leaving = false;
      const busy = acts.has(q.id) || said?.id === q.id || chat?.a.id === q.id || chat?.b.id === q.id, meet = chat?.b.id === q.id;
      if (busy && !meet && q.state === "rest") { a.walking = false; return; }
      const goal = q.state === "work" ? [dx - 14, dy - 4] : q.state === "need" ? [440 + ((i * 97) % 330), 552] : a.to;
      a.walking = false;
      if (!busy && q.state === "rest" && !a.to && a.x > 340 && a.x < 870 && people.some((o) => o.state === "need")) a.pause = -1;      // make room
      if (!busy && q.state === "rest" && !a.to && a.pause > 0.4 && people.some((o) => { const b = at.get(o.id); return o !== q && b && !b.walking && !b.to && chat?.b.id !== q.id && Math.abs(b.x - a.x) < 78 && Math.abs(b.y - a.y) < 60 && (o.state !== "rest" || o.id < q.id); })) a.pause = 0.4;      // somebody stands here already: one of the two moves on
      if (!busy && q.state === "rest" && !a.to) { a.pause -= dt; if (a.pause < 0) a.to = free(i, q.id); }
      if (!goal) return;
      const gx = goal[0] - a.x, gy = goal[1] - a.y, d = Math.hypot(gx, gy), step = (q.state === "rest" && middle(a) && people.some((o) => o.state === "need") ? 130 : meet ? 85 : q.state === "rest" ? 42 : 130) * dt;
      if (still.matches || d <= step) { [a.x, a.y] = goal; if (q.state === "rest") { a.to = null; a.leaving = false; a.pause = 2 + Math.random() * 6; } if (q.state === "work") a.dir = 1; return; }
      a.walking = true; a.x += (gx / d) * step; a.y += (gy / d) * step; if (Math.abs(gx) > 2) a.dir = gx > 0 ? 1 : -1;
    });
  }
  function paint(t) {
    fit(); g.drawImage(courtyard(), 0, 0); const names = [];
    const jobs = people.map((q, i) => ({ y: SPOTS[i % SPOTS.length][1] + 1, run: () => desk(g, Math.round(SPOTS[i % SPOTS.length][0] * Z), Math.round(SPOTS[i % SPOTS.length][1] * Z), q.state === "work" && !at.get(q.id)?.walking, t) }));
    people.forEach((q, i) => {
      const a = at.get(q.id); if (!a) return;
      jobs.push({ y: a.y, run: () => {
        const x = Math.round(a.x * Z), y = Math.round(a.y * Z); g.fillStyle = "rgba(35,26,53,.38)"; g.fillRect(x - 11, y - 1, 23, 2); g.fillRect(x - 8, y - 2, 17, 4);
        if (q.id === chosen) { g.fillStyle = HI; g.fillRect(x - 6, y + 3, 13, 1); g.fillRect(x - 10, y + 2, 4, 1); g.fillRect(x + 7, y + 2, 4, 1); g.fillRect(x - 11, y - 1, 1, 3); g.fillRect(x + 11, y - 1, 1, 3); }
        const from = acts.get(q.id), u = from === undefined || q.state !== "rest" ? -1 : Math.min(1, (clock - from) / SHOW), p = u < 0 ? null : POWERS[q.look.id], who = p?.without ? { ...q.look, ...p.without } : q.look, b = (dx, dy, w, h, col) => { g.fillStyle = col; g.fillRect(a.dir > 0 ? x + dx : x - dx - w + 1, y + dy, w, h); };
        p?.back?.(b, u, t); figure(g, who, a.walking ? "walk" : p ? "cast" : q.state, t + i * 1.3, x, y - (p?.lift?.(u) || 0), a.dir); p?.front?.(b, u, t);
        names.push([q.name, x, y, q.state === "need"]);
      } });
    });
    jobs.sort((a, b) => a.y - b.y).forEach((j) => j.run());
    c.imageSmoothingEnabled = false; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(pic.c, 0, 0, canvas.width, canvas.height);
    const z = canvas.width / Math.max(1, canvas.clientWidth), size = Math.max(11, Math.min(13, canvas.clientWidth / 74)); c.font = `500 ${size * z}px ` + font(); c.textAlign = "center"; c.textBaseline = "middle";
    names.sort((a, b) => a[3] - b[3]);      // whoever needs you is written last, so nothing covers it
    for (const [name, x, y] of names) { const w = c.measureText(name).width + 14 * z, h = (size + 7) * z, X = Math.max(w / 2 + 2, Math.min(canvas.width - w / 2 - 2, x * k)), Y = Math.min(canvas.height - h - 2, (y + 5) * k); c.fillStyle = "rgba(27,20,48,.82)"; c.beginPath(); c.roundRect(X - w / 2, Y, w, h, 5 * z); c.fill(); c.fillStyle = "#fff3dc"; c.fillText(name, X, Y + h / 2 + z * 0.5); }
    if (said && clock >= said.from && by(said.id)?.state === "rest" && at.has(said.id)) bubble(said.text, at.get(said.id), z, size);
    for (const [, x, y] of names.filter((n) => n[3])) { const v = y - 82 + (Math.floor(t * 2.4) % 2); for (const [a, b, w, h, col] of [[-5, -1, 11, 14, INK], [-4, 0, 9, 12, "#e5484d"], [-4, 0, 9, 1, "#ff8a7a"], [-1, 2, 3, 5, "#ffffff"], [-1, 8, 3, 2, "#ffffff"]]) { c.fillStyle = col; c.fillRect((x + a) * k, (v + b) * k, w * k, h * k); } }
  }
  function bubble(text, a, z, size) {
    c.font = `500 ${(size + 1) * z}px ` + font(); const most = Math.min(210 * z, canvas.width * 0.45), rows = [""];
    for (const w of text.split(" ")) { const more = (rows.at(-1) + " " + w).trim(); if (c.measureText(more).width > most && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = more; }
    const tall = (size + 6) * z, w = Math.max(...rows.map((x) => c.measureText(x).width)) + 20 * z, h = rows.length * tall + 10 * z, X = Math.max(w / 2 + 4, Math.min(canvas.width - w / 2 - 4, a.x * Z * k)), foot = Math.max(h + 6 * z, (a.y * Z - 68) * k), tip = Math.max(X - w / 2 + 12 * z, Math.min(X + w / 2 - 12 * z, a.x * Z * k));
    c.fillStyle = INK; c.beginPath(); c.roundRect(X - w / 2 - k, foot - h - k, w + 2 * k, h + 2 * k, 8 * z); c.fill(); for (let i = 0; i < 4; i++) c.fillRect(tip - (4 - i) * k, foot + i * k, (9 - i * 2) * k, 2 * k);
    c.fillStyle = "#fffaf0"; c.beginPath(); c.roundRect(X - w / 2, foot - h, w, h, 7 * z); c.fill(); for (let i = 0; i < 3; i++) c.fillRect(tip - (3 - i) * k, foot + i * k, (7 - i * 2) * k, k);
    c.fillStyle = INK; rows.forEach((x, i) => c.fillText(x, X, foot - h + 5 * z + tall * (i + 0.5)));
  }
  function frame(ms) {
    if (!on) return; if (!canvas.isConnected) return stop();       // the page has moved on
    if (ms - last > 40) { const dt = Math.min(0.1, (ms - last) / 1000); last = ms; clock += dt; if (!document.hidden) { play(dt); move(dt); paint(clock); } }
    if (!still.matches) requestAnimationFrame(frame);
  }
  const hit = (e) => { const r = canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H; return people.filter((q) => { const a = at.get(q.id); return a && Math.abs(a.x - x) < 36 && y < a.y + 34 && y > a.y - 160; }).sort((a, b) => at.get(b.id).y - at.get(a.id).y)[0]; };
  canvas.onclick = (e) => { const q = hit(e); if (q) onPick(q.id); };
  canvas.onpointermove = (e) => { canvas.style.cursor = hit(e) ? "pointer" : ""; };
  const now = () => { if (still.matches) calm(); if (still.matches && on) { move(1); paint(1); } }, stop = () => { on = false; calm(); removeEventListener("resize", now); };
  still.onchange = () => { now(); if (on) requestAnimationFrame(frame); };
  return {
    /** Someone was chosen: if they are free, they show what they can do. */
    greet(id) { const q = by(id); if (still.matches || !on || !idle(q) || chat?.a.id === id || chat?.b.id === id) return; at.get(id).to = null; act(q); speak(id, line(q.look.id), SHOW); quiet = 6; },
    show(list, pick) { people = list.slice(0, ROOM); chosen = pick; now(); },
    play(yes) { if (yes === on) return; if (!yes) return stop(); on = true; addEventListener("resize", now); last = performance.now(); move(0.01); paint(clock); requestAnimationFrame(frame); },
  };
}
/** The new team, side by side in the courtyard. */
export function lineup(canvas, people) {
  const c = canvas.getContext("2d"), pic = sheet(320, 110); canvas.width = 960; canvas.height = 330; const gap = Math.min(40, 290 / people.length), still = matchMedia("(prefers-reduced-motion:reduce)").matches; let t = 1, last = 0, was = false;
  const paint = () => { pic.g.drawImage(courtyard(), -80, -72); people.forEach((l, i) => { const x = 160 + (i - (people.length - 1) / 2) * gap, y = 92 + (i % 2) * 5; pic.box(x - 8, y - 1, 17, 2, "rgba(35,26,53,.4)"); figure(pic.g, l, !still && (t + i * 1.7) % 6 < 1.6 ? "need" : "rest", t + i, x, y); }); c.imageSmoothingEnabled = false; c.drawImage(pic.c, 0, 0, 960, 330); };
  const step = (ms) => { if (canvas.isConnected) was = true; else if (was) return; if (ms - last > 90 && !document.hidden) { t += Math.min(0.2, (ms - last) / 1000); last = ms; paint(); } requestAnimationFrame(step); };
  paint(); if (!still) requestAnimationFrame(step);
}
