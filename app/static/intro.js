// The opening scene, the red thread through setup, and the little guide. All of it is paper, drawn by code.
// The old story: Daedalus built the labyrinth, Ariadne gave the red thread that leads through it, and he flew away on wings he made.
import { COSTUMES, desk, figure, look, pen } from "/world.js";

const TAU = Math.PI * 2, RED = "#c8452d", GOLD = "#e6b84a", PAPER = ["#c8452d", "#e6b84a", "#2f6f8f", "#5f8f4a", "#f7f1e3", "#c26a86"];
const still = matchMedia("(prefers-reduced-motion:reduce)");
const clamp = (x) => Math.max(0, Math.min(1, x)), ease = (x) => 1 - (1 - clamp(x)) ** 3;
const spring = (x) => { x = clamp(x); return x === 0 || x === 1 ? x : 1 + 2 ** (-9 * x) * Math.sin((x * 10 - 0.75) * (TAU / 3)) * 1; };        // goes a little too far, then settles
const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");

/** Calls draw(c, w, h, t, dt) about 30 times a second while the canvas is on the page. Once only, when the person asked for less motion. */
function play(canvas, draw, most = 1.5) {
  const c = canvas.getContext("2d"), k = Math.min(most, devicePixelRatio || 1); let last = 0, t = 0, was = false;
  const paint = (dt) => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, w, h); draw(c, w, h, t, dt);
  };
  const frame = (ms) => {
    if (canvas.isConnected) was = true; else if (was) return;       // the page has moved on
    if (ms - last > 30 && !document.hidden) { const dt = Math.min(0.06, (ms - last) / 1000 || 0.03); last = ms; t += dt; paint(dt); }
    requestAnimationFrame(frame);
  };
  if (still.matches) { t = 30; requestAnimationFrame(() => paint(0)); const again = () => canvas.isConnected ? paint(0) : removeEventListener("resize", again); addEventListener("resize", again); } else requestAnimationFrame(frame);
  return { again: () => { if (still.matches) paint(0); } };
}

// ---- small things that more than one scene uses
function scraps() {     // paper confetti
  let bits = [];
  return {
    burst(x, y, n = 26) { if (!still.matches) for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - 0.5) * 420, vy: -160 - Math.random() * 320, a: Math.random() * TAU, s: 4 + Math.random() * 7, col: PAPER[(Math.random() * PAPER.length) | 0], life: 2.4 }); },
    draw(c, dt) {
      bits = bits.filter((b) => (b.life -= dt) > 0);
      for (const b of bits) { b.vy += 520 * dt; b.vx *= 0.985; b.vy = Math.min(b.vy, 190); b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 6; c.save(); c.globalAlpha = Math.min(1, b.life * 1.6); c.translate(b.x, b.y); c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.fillStyle = b.col; c.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * 0.62); c.restore(); }
    },
  };
}
function wings(p, flap) {       // feathers of paper, held together with wax
  for (const side of [-1, 1]) {
    p.c.save(); p.c.translate(side * 4 - 3, -40); p.c.rotate(side * (0.25 - flap * 0.55)); p.c.scale(side, 1);
    for (let i = 5; i >= 0; i--) p.oval(i % 2 ? "#f3ead6" : "#fffaf0", 16 + i * 8.5, 3 + i * 1.5, 15, 5.4, 0.5 + i * 0.09, 1.2);
    p.box("#d9a650", 0, -3, 44, 5, 2.5, 1); p.c.restore();
  }
}
function maze(p, r, turn = 0) {      // a round labyrinth: walls, each with one gap
  p.oval("#d9c08a", 0, 0, r, r, 0, 3); p.oval("#efe0bb", 0, 0, r * 0.94, r * 0.94, 0, 0);
  for (let i = 1; i < 5; i++) { const a = turn + i * 2.3; p.line("#a9824a", r * 0.055, () => p.c.arc(0, 0, r * (0.94 - i * 0.18), a, a + TAU - 0.75)); }
  p.oval(RED, 0, 0, r * 0.07, undefined, 0, 0);
}
const say = (p, text, x, y, size = 17, tail = 0) => {        // a speech bubble with its tail at x, y
  p.c.font = `500 ${size}px ui-sans-serif,-apple-system,system-ui,sans-serif`; const w = p.c.measureText(text).width + size * 1.7, h = size * 2.1, bx = x - w / 2 + tail;
  p.cut("#fffdf7", () => { p.c.roundRect(bx, y - h - 12, w, h, h / 2); p.c.moveTo(x - 9, y - 16); p.c.lineTo(x, y); p.c.lineTo(x + 9, y - 16); }, 2.5);
  p.c.fillStyle = "#2a1d16"; p.c.textAlign = "center"; p.c.textBaseline = "middle"; p.c.fillText(text, bx + w / 2, y - h / 2 - 12);
};

// ---- the opening scene
const CAST = [["wisdom", -0.78], ["mage", -0.46], ["builder", -0.14], ["robot", 0.2], ["hunter", 0.52], ["small", 0.8]];
/** kit.night(): is the page dark? kit.flip(): change it, when someone presses the sun or the moon. */
export function opening(canvas, kit) {
  const paper = scraps(), order = Object.keys(COSTUMES), actors = CAST.map(([who, at], i) => ({ who, at, hop: 0, turn: 0, i })); let night = kit.night() ? 1 : 0, sun = null, mouse = [0, 0], size = [1, 1, 1], trail = [];
  const fly = (t, half) => { const lap = (t - 2.6) / 13, k = ((lap % 1) + 1) % 1; return lap < 0 ? null : [(k * 2 - 1) * (half + 170), 548 + Math.sin(t * 1.3) * 16 - Math.sin(k * Math.PI) * 34, k]; };
  const film = play(canvas, (c, w, h, t, dt) => {
    const z = Math.max(h / 900, Math.min(w / 1440, 1.25)), half = w / 2 / z, p = pen(c); size = [w, h, z];
    night += ((kit.night() ? 1 : 0) - night) * (still.matches ? 1 : Math.min(1, dt * 3.4)); const dim = (col, k = 0.62) => mix(col, "#141c36", night * k), grow = (at, long = 0.9) => spring((t - at) / long);
    c.save(); c.translate(w / 2, h); c.scale(z, z); c.translate(0, -900);       // 0 is the middle, 900 is the bottom edge
    const top = 900 - h / z, near = (d) => c.translate(-mouse[0] * d, -mouse[1] * d * 0.35);
    // sky, sun and moon
    for (const [i, col] of ["#bfe0ea", "#cfe8ec", "#e3efe6", "#f6ecd2"].entries()) p.box(mix(col, ["#101833", "#17213f", "#20305a", "#33436c"][i], night), -half - 10, i ? 210 + i * 95 : top - 10, half * 2 + 20, 900, 0, i ? 3 : 0);
    if (night > 0.05) { c.save(); c.globalAlpha = night; for (let i = 0; i < 90; i++) { const x = ((i * 197) % 1700) - 850, y = top + 12 + ((i * 131) % 430); if (Math.abs(x) < 300 && y < top + 360) continue; const r = (i % 7 ? 1.3 : 2.4) * (0.75 + 0.25 * Math.sin(t * 2 + i)); p.oval("#fff6d8", x, y, r, r, 0, 0); } c.restore(); }
    const phone = half < 330, sx = phone ? half - 74 : Math.min(half - 96, 470), rise = ease((t - 0.1) / 1.5), sy = (phone ? 448 : top + 128) + (1 - rise) * 520; sun = [sx, sy];       // on a phone the title needs the top
    // clouds: behind the sun, and never behind the words
    for (const [i, [x, y, k, v]] of [[-520, 150, 1.1, 9], [-90, 330, 0.8, 14], [300, 205, 1, 7], [640, 120, 0.7, 12]].entries()) {
      const span = half * 2 + 420, cx = ((((x + t * v) % span) + span) % span) - span / 2, seen = phone ? 1 : clamp((Math.abs(cx) - 370) / 110); if (!seen) continue;
      c.save(); near(10); c.globalAlpha = seen; c.translate(cx, top + (phone ? 392 + i * 16 : y) + (1 - ease((t - 0.3 - i * 0.12) / 1.2)) * -260); c.scale(k, k); const col = mix("#fffdf8", "#4a5a86", night * 0.9); for (const [a, b, r] of [[-38, 8, 25], [38, 9, 23], [0, 0, 36], [0, 14, 30]]) p.oval(col, a, b, r * 1.5, r * 0.72, 0, 2); c.restore();
    }
    c.save(); near(6); c.translate(sx, sy); if (night < 0.98) { c.save(); c.globalAlpha = 1 - night; c.rotate(t * 0.12); for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); p.poly(i % 2 ? "#f4c95d" : "#f8dc93", [[-11, -62], [11, -62], [0, -92 - Math.sin(t * 2 + i) * 5]], 1.5); } c.restore(); }
    p.oval(mix("#f4b942", "#f4efd9", night), 0, 0, 54, 54, 0, 3); c.save(); c.globalAlpha = night; p.oval("#dcd5b8", -16, -10, 10, 10, 0, 0); p.oval("#dcd5b8", 14, 14, 7, 7, 0, 0); p.oval("#dcd5b8", 16, -20, 5, 5, 0, 0); c.restore();
    c.save(); c.globalAlpha = 1 - night; p.oval("#7a4a1c", -16, -6, 3.6, 5, 0, 0); p.oval("#7a4a1c", 16, -6, 3.6, 5, 0, 0); p.line("#7a4a1c", 3.4, () => c.arc(0, 5, 17, 0.35, Math.PI - 0.35)); c.restore(); c.restore();
    // sea, far island, boat
    c.save(); near(14); c.translate(0, (1 - ease((t - 0.25) / 1)) * 420);
    c.save(); c.translate(half * 0.32, 566); c.scale(1, Math.max(0, grow(0.9))); p.poly(dim("#93ad9d"), [[-190, 0], [-96, -62], [-30, -38], [48, -92], [170, 0]], 3); c.restore();
    for (let r = 0; r < 4; r++) p.cut(dim(["#6fb4c0", "#5aa5b4", "#4896a8", "#3b889c"][r]), () => { c.moveTo(-half - 40, 900); for (let x = -half - 40; x <= half + 40; x += 17) c.lineTo(x, 566 + r * 26 + Math.sin(x / 42 + t * (0.9 + r * 0.2) + r * 2) * 6); c.lineTo(half + 40, 900); }, 3);
    const bx = -half * 0.1 + Math.sin(t * 0.21) * half * 0.36, by = 598 + Math.sin(t * 1.4) * 5; c.save(); c.translate(bx, by); c.scale(Math.cos(t * 0.21) >= 0 ? 1 : -1, 1); c.rotate(Math.sin(t * 1.1) * 0.05); p.box(dim("#7a5130"), -2, -84, 4, 74, 2, 1); p.cut(dim("#fbf4e4"), () => { c.moveTo(4, -80); c.quadraticCurveTo(58, -52, 46, -18); c.lineTo(4, -18); }); p.line(dim(RED), 5, () => { c.moveTo(6, -50); c.lineTo(48, -42); }); p.cut(dim("#a5643a"), () => { c.moveTo(-52, -13); c.quadraticCurveTo(0, 28, 60, -16); }); p.oval("#fffdf7", 42, -9, 3, 3, 0, 0); c.restore(); c.restore();
    // Daedalus on his wings, with the thread behind him
    const at = fly(t, half); if (at) { if (trail.length && Math.abs(trail[trail.length - 1][0] - at[0]) > 200) trail = []; trail.push([at[0] - 14, at[1] - 34]); if (trail.length > 150) trail.shift(); }
    if (trail.length > 2) p.line(mix(RED, "#f07a5f", night), 3.4, () => trail.forEach(([x, y], i) => { const old = trail.length - i; c[i ? "lineTo" : "moveTo"](x, y + Math.sin(old * 0.16 + t * 2) * Math.min(13, old * 0.12) + old * 0.22); }));
    if (at && at[2] < 0.995) { c.save(); c.translate(at[0], at[1]); c.rotate(0.42 + Math.sin(t * 1.3) * 0.08); c.scale(1.18, 1.18); wings(p, Math.sin(t * 9)); figure(c, { ...look({ costume: "builder" }), prop: "" }, "rest", t); c.restore(); }
    // land
    const land = (1 - ease((t - 0.5) / 0.9)) * 330; c.save(); near(22); c.translate(0, land);
    p.cut(dim("#d9c48c"), () => { c.moveTo(-half - 60, 900); for (let x = -half - 60; x <= half + 60; x += 24) c.lineTo(x, 706 - Math.cos(x / 330) * 24 - Math.abs(x) * 0.03); c.lineTo(half + 60, 900); }, 4);
    const tx = -Math.max(half * 0.66, 120); c.save(); c.translate(tx, 690); const col = (x) => dim(x);       // the temple comes up one piece at a time
    p.box(col("#e3d3b2"), -150, -6 * grow(1), 300, 18, 2, 3); for (let i = 0; i < 6; i++) { const k = Math.max(0, grow(1.1 + i * 0.09)); p.box(col("#fbf4e6"), -132 + i * 48, -6 - 150 * k, 24, 150 * k, 3, 3); if (night > 0.3 && i < 5) { c.save(); c.globalAlpha = night * 0.75; p.box("#ffd98a", -104 + i * 48, -120, 16, 112, 2, 0); c.restore(); } }
    const roof = (1 - spring((t - 1.75) / 0.8)) * -380; p.box(col("#eadcc0"), -152, -178 + roof, 304, 24, 2, 3); p.poly(col("#fbf4e6"), [[-164, -178 + roof], [0, -244 + roof], [164, -178 + roof]], 4); p.oval(col(GOLD), 0, -200 + roof, 11, 11, 0, 1); c.restore();
    c.save(); c.translate(Math.max(half * 0.6, 150), 764); c.scale(1, 0.36); const mk = Math.max(0, grow(1.5)); c.scale(mk, mk); c.save(); maze(p, 178, 0.4); c.restore(); c.fillStyle = `rgba(20,28,54,${night * 0.5})`; c.beginPath(); c.arc(0, 0, 178, 0, TAU); c.fill(); c.restore();
    for (const [i, [x, y, k]] of [[half * 0.93, 716, 1.5], [half * 0.8, 700, 1.15], [-half * 0.99, 730, 1.55], [-half * 0.24, 688, 0.95]].entries()) { const g = Math.max(0, grow(1.3 + i * 0.12)); c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.9 + i) * 0.02); c.scale(k * g, k * g); p.box(dim("#7a5a3c"), -4, -30, 8, 34, 2); p.oval(dim(i % 2 ? "#7f9f68" : "#688a5b"), 0, -84, 17, 60, 0, 3); c.restore(); }
    c.restore();
    c.save(); near(34); c.translate(0, land * 1.3); p.cut(dim("#c2ce9b"), () => { c.moveTo(-half - 70, 930); for (let x = -half - 70; x <= half + 70; x += 24) c.lineTo(x, 806 + Math.sin(x / 210 + 1) * 9); c.lineTo(half + 70, 930); }, 4);
    // the team walks on, one by one
    for (const a of actors) {
      if (half < 330 && (a.i === 0 || a.i === 5)) { a.x = null; continue; }
      const goal = a.at * Math.min(half * (half < 330 ? 1.45 : 0.9), 620), from = Math.sign(a.at || 1) * (half + 90), k = ease((t - 2 - a.i * 0.22) / 1.7), x = from + (goal - from) * k; a.x = x; a.hop = Math.max(0, a.hop - dt); a.turn = Math.max(0, a.turn - dt);
      const air = a.hop > 0 ? Math.sin((1 - a.hop / 0.62) * Math.PI) * 74 : 0, spin = a.turn > 0 ? Math.cos((1 - a.turn / 0.62) * TAU * 1.5) : 1;
      c.save(); c.translate(x, 838 + (a.i % 2) * 14); c.fillStyle = "rgba(40,30,20,.2)"; c.beginPath(); c.ellipse(0, 2, 34 - air * 0.16, 7, 0, 0, TAU); c.fill(); c.translate(0, -air); c.scale(1.72 * (k < 0.97 ? -Math.sign(from) : a.at > 0.1 ? -1 : 1) * spin, 1.72); figure(c, look({ costume: a.who }), k < 0.97 ? "walk" : a.hop > 0 || (t % 9 > 7 && a.i === ((t / 9) | 0) % 6) ? "need" : "rest", t + a.i * 1.7); c.restore();
    }
    paper.draw(c, dt); c.restore(); c.restore();
  });
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - size[0] / 2) / size[2], 900 - (size[1] - (e.clientY - r.top)) / size[2]]; };
  const over = ([x, y]) => { if (sun && Math.hypot(x - sun[0], y - sun[1]) < 84) return "sun"; return actors.filter((a) => a.x != null && Math.abs(a.x - x) < 44 && y > 690 && y < 866).pop(); };
  canvas.onclick = (e) => {     // press someone and they jump into another costume
    const at = spot(e), it = over(at); if (it === "sun") kit.flip();
    else if (it) { it.hop = it.turn = 0.62; const n = order.indexOf(it.who); setTimeout(() => { it.who = order[(n + 7) % order.length]; film.again(); }, still.matches ? 0 : 300); paper.burst(it.x, 770); }
    else paper.burst(at[0], at[1], 14);
    film.again();
  };
  canvas.onpointermove = (e) => { const r = canvas.getBoundingClientRect(); mouse = [((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2]; canvas.style.cursor = over(spot(e)) ? "pointer" : ""; };
}

// ---- the red thread: where you are in setup. A small builder walks along it.
export function thread(canvas, step, from, steps, who = "builder") {
  play(canvas, (c, w, h, t) => {
    const p = pen(c), pad = 26, x = (n) => pad + ((n - 1) / (steps - 1)) * (w - pad * 2 - 34), y = (at) => h - 21 + Math.sin(at / 27) * 7, k = ease(t / 1.1), here = x(from) + (x(step) - x(from)) * k, end = w - pad;
    p.line("rgba(150,130,105,.45)", 2.5, () => { c.setLineDash([2, 8]); for (let i = pad; i <= end - 14; i += 5) c.lineTo(i, y(i)); }); c.setLineDash([]);
    p.line(RED, 3.6, () => { for (let i = pad; i <= here; i += 4) c.lineTo(i, y(i)); });
    for (let n = 1; n <= steps; n++) p.oval(x(n) <= here + 2 ? RED : "#b9a88c", x(n), y(x(n)), 5.5, undefined, 0, 1);
    c.save(); c.translate(end, y(end) - 8); c.rotate(t * 0.15); maze(p, 19); c.restore();
    c.save(); c.translate(here, y(here) - 4); c.scale(0.74 * (step < from ? -1 : 1), 0.74); figure(c, look({ costume: who }), k < 0.98 && step !== from ? "walk" : "rest", t); c.restore();
  }, 2);
}

// ---- the team, the moment it is ready
export function party(canvas, people) {
  const paper = scraps(); let next = 0.4;
  play(canvas, (c, w, h, t, dt) => {
    const p = pen(c), n = people.length, z = Math.min(1.7, (w / (n * 62 + 30)), h / 165), gap = Math.min(96 * z / 1.3, (w - 40) / n);
    c.save(); c.translate(w / 2, h - 70); c.scale(1, 0.24); maze(p, Math.min(w * 0.46, 270), t * 0.05); c.restore();
    people.forEach((q, i) => { const k = spring((t - 0.1 - i * 0.13) / 0.8), air = Math.max(0, Math.sin(t * 3.4 - i * 0.7)) * 15; c.save(); c.translate(w / 2 + (i - (n - 1) / 2) * gap, h - 60 - air + (1 - k) * 190); c.scale(z, z); figure(c, q, Math.sin(t * 1.7 + i * 2) > 0.2 ? "need" : "rest", t + i); c.restore(); });
    if (t > next) { next = t + 1.1; if (t < 9) paper.burst(w * (0.2 + Math.random() * 0.6), h * 0.4, 20); } paper.draw(c, dt);
  }, 2);
}

// ---- the guide: six short pages, each with a picture that moves
const SAY = {
  "chief-of-staff": "Plan my week. I have three things on and I feel behind", "home-and-travel": "Three easy dinners for two, and a shopping list", "hobbies-and-wellbeing": "What can I do in the garden this month?",
  "money-and-admin": "Help me understand a letter I got. I will type it in", "learning-tutor": "Teach me ten useful words of Italian", writer: "Help me write a kind message to an old friend", "career-coach": "Help me get ready for an interview",
  marketer: "Three ideas to bring more people to our club", "web-designer": "Make a simple web page for my hobby", "software-engineer": "Explain what this error means, in plain words", "project-builder": "I have an idea for an app. Where do I start?",
  "data-science": "How do I find patterns in a spreadsheet?", "research-analyst": "Compare three quiet kettles, with sources", "investing-analyst": "Explain what a fund is, in plain words" };
const ground = (p, w, h, sky, land) => { p.box(sky, 0, 0, w, h, 0, 0); p.cut(land, () => { p.c.moveTo(0, h); for (let x = 0; x <= w + 10; x += 14) p.c.lineTo(x, h - 46 + Math.sin(x / 90) * 6); p.c.lineTo(w + 10, h); }, 3); };
const stand = (c, who, x, y, z, doing, t, dir = 1) => { c.save(); c.translate(x, y); c.fillStyle = "rgba(40,30,20,.17)"; c.beginPath(); c.ellipse(0, 1, 23 * z, 5 * z, 0, 0, TAU); c.fill(); c.scale(z * dir, z); figure(c, look({ costume: who }), doing, t); c.restore(); };
const typed = (text, t) => text.slice(0, Math.max(1, Math.min(text.length, Math.floor((t % 6.5) * 13)))) || " ";
const SCENES = {
  say(c, w, h, t) { const p = pen(c); ground(p, w, h, "#d5eaec", "#dcc794"); stand(c, "wisdom", w * 0.7, h - 34, 1.75, t % 6.5 > 3.3 ? "need" : "rest", t, -1); stand(c, "small", w * 0.28, h - 28, 1.75, "rest", t); say(p, typed("What can I cook tonight?", t), w * 0.28 + 6, h - 142, 17, Math.max(0, 118 - w * 0.28)); if (t % 6.5 > 3.3) say(p, "I know!", w * 0.7, h - 182, 17); },
  ask(c, w, h, t) {
    const p = pen(c), k = t % 6; ground(p, w, h, "#f3e6cb", "#a3b87c"); stand(c, "messenger", w * 0.2, h - 32, 1.75, "need", t);
    const x = w * 0.6, y = h * 0.2, s = Math.min(1, w / 520); c.save(); c.translate(x, y); c.scale(s, s); c.rotate(Math.sin(t * 1.2) * 0.012); p.box("#fffdf7", -150, 0, 300, 142, 16, 4); c.fillStyle = "#2a1d16"; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.font = "500 18px ui-sans-serif,-apple-system,system-ui,sans-serif"; c.fillText("Create shopping-list?", -128, 38); c.fillStyle = "#857762"; c.font = "400 14px ui-sans-serif,-apple-system,system-ui,sans-serif"; c.fillText("Makes one new file", -128, 62);
    const down = k > 2.6 && k < 2.95 ? 0.93 : 1; p.box("#efe6d2", -10, 88, 50, 36, 18, 1); c.save(); c.translate(94, 106); c.scale(down, down); p.box("#2a1d16", -46, -18, 92, 36, 18, 1); c.fillStyle = "#fffdf7"; c.textAlign = "center"; c.font = "500 14px ui-sans-serif,-apple-system,system-ui,sans-serif"; c.fillText("Allow once", 0, 5); c.restore(); c.fillStyle = "#2a1d16"; c.textAlign = "center"; c.font = "500 14px ui-sans-serif,-apple-system,system-ui,sans-serif"; c.fillText("No", 15, 111);
    const m = ease((k - 1.2) / 1.3), hx = -90 + 186 * m, hy = 210 - 92 * m; if (k > 1.2) { p.poly("#fffdf7", [[hx, hy], [hx + 21, hy + 21], [hx + 11, hy + 22], [hx + 5, hy + 32]], 2.5); p.line("#2a1d16", 1.6, () => { c.moveTo(hx, hy); c.lineTo(hx + 21, hy + 21); c.lineTo(hx + 11, hy + 22); c.lineTo(hx + 5, hy + 32); c.closePath(); }); }
    if (k > 2.9) { const g = spring((k - 2.9) / 0.6); c.translate(128, 14); c.scale(g, g); p.oval("#5f8f4a", 0, 0, 23, 23, 0, 3); p.line("#fffdf7", 5, () => { c.moveTo(-9, 1); c.lineTo(-2, 8); c.lineTo(10, -7); }); } c.restore();
  },
  watch(c, w, h, t) {
    const p = pen(c), z = 1.45, x = w * 0.5; ground(p, w, h, "#cfe6ea", "#dcc794"); p.oval("#f4c95d", w * 0.88, 46, 22, 22, 0, 2); const walk = ((t * 34) % 150), back = (t * 34) % 300 > 150;
    stand(c, "mage", w * 0.16 - 20, h - 44, z, "work", t); c.save(); c.translate(w * 0.16 - 12, h - 38); c.scale(z, z); desk(c, "myth", true, t); c.restore();
    stand(c, "robot", x + w * 0.02, h - 26, z, "need", t); const y = h - 172 + Math.sin(t * 4) * 3; p.box(RED, x + w * 0.02 - 14, y - 16, 28, 32, 9, 2); c.fillStyle = "#fff"; c.fillRect(x + w * 0.02 - 2.3, y - 9, 4.6, 12); c.fillRect(x + w * 0.02 - 2.3, y + 6, 4.6, 4.6);
    stand(c, "poet", w * 0.76 + (back ? 75 - walk * 0.5 : walk * 0.5) * Math.min(1, w / 640), h - 38, z, "walk", t, back ? -1 : 1);
    c.font = "500 14px ui-sans-serif,-apple-system,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#4a3a28"; for (const [s, px] of [["Working", w * 0.18], ["Needs you", x + w * 0.02], ["Free", w * 0.8]]) c.fillText(s, px, h - 6);
  },
  many(c, w, h, t) {
    const p = pen(c), k = t % 8; ground(p, w, h, "#e4dcef", "#b9a6c9"); const s = Math.min(1.25, w / 520), rows = [["Dinner ideas", "hunter"], ["Birthday trip", "captain"], ["Letter to the bank", "wisdom"]], top = k > 3.4 ? 2 : -1, m = spring((k - 3.4) / 0.8);
    rows.forEach(([name, who], i) => { const slot = top < 0 ? i : i === 2 ? 2 - 2 * m : i + m, y = 30 + slot * 60 * s; c.save(); c.translate(w / 2, y); c.scale(s, s); p.box("#fffdf7", -190, 0, 380, 48, 14, i === top ? 5 : 2.5); c.save(); c.beginPath(); c.arc(-160, 24, 18, 0, TAU); c.fillStyle = "#efe6d2"; c.fill(); c.clip(); c.translate(-160, 66); c.scale(0.66, 0.66); figure(c, look({ costume: who }), "rest", t + i); c.restore(); c.fillStyle = "#2a1d16"; c.font = "500 17px ui-sans-serif,-apple-system,system-ui,sans-serif"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(name, -128, 25); if (i === top) { p.box(RED, 78, 11, 96, 26, 13, 1); c.fillStyle = "#fff"; c.font = "500 14px ui-sans-serif,-apple-system,system-ui,sans-serif"; c.textAlign = "center"; c.fillText("Needs you", 126, 25); } else p.line("#b39ac9", 3, () => c.arc(158, 24, 8, t * 5, t * 5 + 4.4)); c.restore(); });
  },
  keep(c, w, h, t) {
    const p = pen(c), x = w * 0.56, y = h - 34; ground(p, w, h, "#f6e3cf", "#c99a6b"); stand(c, "sea", w * 0.24, h - 32, 1.75, "rest", t);
    const s = 1.25, shut = clamp(((t % 7) - 3.4) / 0.5), in_ = ease((t % 7) / 2.2); c.save(); c.translate(x, y); c.scale(s, s); p.box("#6d4526", -64, -88, 128, 40, 6, 0);
    for (let i = 0; i < 3; i++) { const k = clamp(in_ * 3 - i); if (k > 0) { c.save(); c.translate(-34 + i * 34, -150 + 92 * k); c.rotate((1 - k) * 0.7 * (i - 1)); p.box(["#fffdf7", "#f3e3b8", "#dcebe4"][i], -17, -22, 34, 44, 3, 2); p.line("#a99a80", 1.6, () => { for (const d of [-10, -2, 6]) { c.moveTo(-10, d); c.lineTo(10, d); } }); c.restore(); } }
    p.box("#8a5a34", -70, -62, 140, 62, 6, 3); p.box(GOLD, -70, -44, 140, 6, 1, 0); c.save(); c.translate(0, -62); c.scale(1, 0.25 + shut * 0.75); p.cut("#9c6a3f", () => { c.moveTo(-72, 0); c.quadraticCurveTo(-72, -34, -40, -34); c.lineTo(40, -34); c.quadraticCurveTo(72, -34, 72, 0); }, 2); c.restore(); const g = spring(((t % 7) - 3.8) / 0.6); if (g > 0) { c.translate(0, -48); c.scale(g, g); p.line(GOLD, 5, () => c.arc(0, -6, 9, Math.PI, 0)); p.box(GOLD, -14, -7, 28, 25, 5, 2); p.oval("#6d4526", 0, 3, 3.4, 3.4, 0, 0); p.box("#6d4526", -1.5, 4, 3, 8, 1, 0); } c.restore();
  },
  start(c, w, h, t) { const p = pen(c); ground(p, w, h, "#d5eaec", "#a3b87c"); const at = -60 + ((t * 74) % (w + 160)), y = h * 0.42 + Math.sin(t * 1.4) * 16; p.line(RED, 3.4, () => { for (let i = -20; i < at - 12; i += 6) c.lineTo(i, h * 0.42 - 30 + Math.sin((t - (at - i) / 74) * 1.4) * 16 + Math.sin(i / 16) * 3); }); c.save(); c.translate(at, y); c.rotate(0.42); c.scale(1.35, 1.35); wings(p, Math.sin(t * 9)); figure(c, { ...look({ costume: "builder" }), prop: "" }, "rest", t); c.restore(); for (const [i, who] of ["hero", "queen", "visitor", "smith"].entries()) stand(c, who, w * (0.16 + i * 0.225), h - 24, 1.05, Math.sin(t * 2 + i) > 0 ? "need" : "rest", t + i, i > 1 ? -1 : 1); },
};
/** kit: { el, button, ai, people, talk(text), done(again) } from app.js. again: someone wants the questions. */
export function guide(root, kit) {
  const { el, button } = kit, mine = kit.people.filter((x) => SAY[x]); let n = 0, was = 0;
  const PAGES = [
    ["say", "Just say what you need", "Type it. If you see a microphone, you can press it and speak. There are no special words to learn. The right person on your team picks it up."],
    ["ask", "They ask first", "Before they change anything, a card like this appears, unless you already said yes for the whole chat. Press Allow once if you are happy. Not sure? Press No. Nothing breaks, and you can ask them to explain."],
    ["watch", "See who is doing what", "Open Your team at any time. At a desk means working, a hand up means they need you, and walking about means free. You can dress them up too."],
    ["many", "Ask for more than one thing", "Start a new chat whenever you like. The others carry on by themselves. If one needs you, it jumps to the top of the list."],
    ["keep", "Keep your secrets", `Never type a password or bank details. Your files and chats are saved on this computer. What you type, and the files your team reads, go to ${kit.ai}.`],
    ["start", "Now try one", "Press one of these, change the words if you like, and send it. " + (kit.fresh ? "Or press Get to know me, and they ask you a few short questions." : "Or close this and ask for anything.")],
  ];
  const go = (to) => { was = n; n = to; draw(); }, last = () => n === PAGES.length - 1;
  function draw() {
    const [scene, title, text] = PAGES[n], pic = el("canvas", "scene"), path = el("canvas", "way"); pic.setAttribute("aria-hidden", "true"); path.setAttribute("aria-hidden", "true");
    const ideas = !last() ? null : el("div", "chips ideas", ...(mine.length ? mine : ["chief-of-staff", "writer", "home-and-travel"]).slice(0, 4).map((x) => button("chip", SAY[x], () => kit.talk(SAY[x]))));
    root.replaceChildren(el("div", "welcome tour", el("div", "tourtop", el("p", "sm soft", `${n + 1} of ${PAGES.length}`), button("link", last() ? "Close" : "Skip the guide", () => kit.done(false))), pic, path, el("h2", "", title), el("p", "lead", text), ideas,
      el("div", "go", n ? button("b", "Back", () => go(n - 1)) : null, last() ? (kit.fresh ? button("b k", "Get to know me", () => kit.done(true)) : button("b k", "Start", () => kit.done(false))) : button("b k", "Next", () => go(n + 1)))));
    play(pic, (c, w, h, t) => { const k = Math.min(1, h / 300); c.scale(k, k); SCENES[scene](c, w / k, h / k, t); }, 2); thread(path, n + 1, was + 1, PAGES.length); root.scrollTop = 0; const h = root.querySelector("h2"); h.tabIndex = -1; h.focus();
  }
  root.onkeydown = (e) => { if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; if (e.key === "ArrowRight" && !last()) go(n + 1); if (e.key === "ArrowLeft" && n) go(n - 1); if (e.key === "Escape") kit.done(false); };
  draw();
}
