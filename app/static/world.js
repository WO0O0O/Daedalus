// Your team as pixel people from the Greek myths, in Daedalus's courtyard. They only show what is true: see STATE_WORDS.
import { CLOUD, HI, INK, SKY, STONE, cloud, cypress, noise, ramp, rnd, sheet, tone } from "/pixel.js";

export const SKIN = ["#f6d0b0", "#e3ad84", "#c4865a", "#96603f", "#6b432d", "#8fb56f"];
export const HAIR = ["#2a2028", "#54352a", "#8a5a34", "#b5532b", "#dcb865", "#cfc8c4", "#5b7fa6"];
export const COLOUR = ["#4a7a4c", "#2f7f96", "#b0413e", "#66509a", "#cf8636", "#3b5287", "#94704a", "#c26a86", "#ecdcc0", "#667080"];
// long: a robe to the feet. cut: how the hair falls. head: "bull" for the one who lives in the labyrinth.
export const COSTUMES = {
  builder: { name: "Master builder", hat: "band", beard: 1, prop: "compass", colour: 8, trim: "#2f7f96", hair: 1, skin: 1, apron: "#a8693f" },
  wisdom: { name: "Goddess of wisdom", long: 1, hat: "crest", cut: "long", prop: "shield", colour: 8, trim: "#e0a840", hair: 1, skin: 1 },
  messenger: { name: "Winged messenger", hat: "wings", prop: "scroll", colour: 1, trim: "#e8c25a", hair: 4, skin: 0, cape: "#2b5468" },
  thunder: { name: "King of the gods", long: 1, hat: "wreath", beard: 2, prop: "bolt", colour: 8, trim: "#66509a", hair: 5, skin: 1, cape: "#66509a" },
  sea: { name: "God of the sea", long: 1, hat: "crown", beard: 2, prop: "trident", colour: 5, trim: "#7fc3c9", hair: 5, skin: 2 },
  hunter: { name: "Huntress", hat: "circlet", cut: "bun", prop: "bow", colour: 0, trim: "#e8c25a", hair: 2, skin: 3 },
  hero: { name: "Lion hero", hat: "lion", beard: 1, prop: "club", colour: 6, trim: "#5d4030", hair: 1, skin: 2, cape: "#c08a3e" },
  poet: { name: "God of music", long: 1, hat: "wreath", cut: "long", prop: "lyre", colour: 4, trim: "#fff1c4", hair: 4, skin: 1 },
  gorgon: { name: "Snake-haired one", long: 1, hat: "snakes", prop: "scroll", colour: 3, trim: "#8fbf6a", hair: 0, skin: 5 },
  forge: { name: "God of the forge", hat: "cap", beard: 1, prop: "hammer", colour: 2, trim: "#5d4030", hair: 0, skin: 2, apron: "#5d4030" },
  hearth: { name: "Goddess of the hearth", long: 1, hat: "veil", prop: "lamp", colour: 2, trim: "#e8c25a", hair: 1, skin: 4, veil: "#8f2f3f" },
  oracle: { name: "Oracle", long: 1, hat: "veil", prop: "bowl", colour: 8, trim: "#c9a5e0", hair: 0, skin: 1, veil: "#8a6bb5" },
  thread: { name: "Princess of the thread", long: 1, hat: "circlet", cut: "long", prop: "yarn", colour: 7, trim: "#ffe6b0", hair: 3, skin: 0 },
  bull: { name: "Labyrinth keeper", head: "bull", prop: "axe", colour: 9, trim: "#e0a840", hair: 1, skin: 3 },
};
export const STATE_WORDS = { work: "Working", need: "Needs you", rest: "Free" };
// who wears what until you change it
const USUAL = { architect: "builder", reviewer: "wisdom", _guide: "messenger", "chief-of-staff": "thunder", "home-and-travel": "hearth", "hobbies-and-wellbeing": "hunter", "money-and-admin": "sea", "learning-tutor": "oracle", writer: "poet", "career-coach": "hero", marketer: "gorgon", "web-designer": "thread", "software-engineer": "forge", "project-builder": "bull", "data-science": "oracle", "research-analyst": "wisdom", "investing-analyst": "sea" };
export const usual = (id) => Object.hasOwn(USUAL, id) ? USUAL[id] : Object.keys(COSTUMES)[[...id].reduce((n, x) => (n * 31 + x.charCodeAt(0)) >>> 0, 7) % Object.keys(COSTUMES).length];
export function look(choice) {      // a saved choice, made safe and complete
  const id = Object.hasOwn(COSTUMES, choice?.costume || "") ? choice.costume : "builder", k = COSTUMES[id], pick = (list, n, d) => list[Number.isInteger(n) && list[n] ? n : d];
  return { ...k, id, skin: pick(SKIN, choice?.skin, k.skin), hair: pick(HAIR, choice?.hair, k.hair), top: pick(COLOUR, choice?.colour, k.colour) };
}

// ---- one person: 0,0 is between the feet, up is minus, everybody looks to the right and the light comes from there
const SW = 56, SH = 64, FX = 26, FY = 60, made = new Map();
function sprite(l, pose, n) {
  const key = [l.id, l.skin, l.hair, l.top, l.prop, pose, n].join(); if (made.has(key)) return made.get(key);
  if (made.size > 600) made.clear();
  const s = sheet(SW, SH), P = (x, y, col) => s.dot(FX + x, FY + y, col), R = (x, y, w, h, col) => s.box(FX + x, FY + y, w, h, col);
  const line = (x0, y0, x1, y1, col, w = 1) => { const d = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= d; i++) R(Math.round(x0 + ((x1 - x0) * i) / d), Math.round(y0 + ((y1 - y0) * i) / d), w, 1, col); };
  const skin = l.skin, dark = tone(skin, -0.28), lit = tone(skin, 0.35), top = l.top, shade = tone(top, -0.3), deep = tone(top, -0.5), light = tone(top, 0.42), step = pose === "walk" ? [2, 0, -2, 0][n] : 0, up = (pose === "walk" && n % 2) || (pose === "rest" && n) ? 1 : 0;
  const U = -up;        // the upper body rises a little with each step or breath
  if (l.cape) for (let y = -27; y < -5; y++) { const u = (y + 27) / 22, x0 = -5 - Math.round(u * 3) - (step ? 1 : 0); R(x0, y + U, 5 + Math.round(u * 2), 1, y % 5 === 0 ? tone(l.cape, -0.4) : tone(l.cape, -0.2)); P(x0, y + U, tone(l.cape, -0.5)); }
  // the arm behind
  const back = tone(skin, -0.38);
  if (pose === "need") { const w = n ? 1 : 0; line(-5, -25 + U, -8 - w, -33, back, 3); line(-8 - w, -33, -7 + w * 2, -40, dark, 2); R(-8 + w * 2, -43, 3, 3, skin); }
  else { line(-6, -25 + U, -7 - Math.round(step / 2), -18 + U, back, 2); line(-7 - Math.round(step / 2), -18 + U, -6 - step, -13 + U, back, 2); }
  // legs, or the bottom of the robe
  const leg = (x, d, a, b) => { line(x, -12, x + d, -3, a, 3); line(x + 2, -11, x + 2 + d, -3, b, 1); R(x + d, -2, 5, 2, "#6e4630"); R(x + d, -6, 3, 1, "#6e4630"); P(x + d + 4, -2, "#a8693f"); };
  if (!l.long) { leg(-4, -step, dark, dark); leg(1, step, skin, lit); }
  else { R(-3 - step, -2, 5, 2, "#6e4630"); R(1 + step, -2, 5, 2, "#8a5a3c"); }
  // clothes
  const end = l.long ? -2 : -10, sway = Math.sign(step);
  for (let y = -27; y < end; y++) {
    const d = y + 27, belt = d === 9 || d === 10, half = d < 1 ? 4 : d < 9 ? 5 : d < 11 ? 4 : 5 + (l.long ? d > 18 ? 1 : 0 : 0), off = d > 15 ? sway : 0;
    for (let x = -half; x <= half; x++) {
      let col = x < -half + 2 ? shade : x > half - 2 ? light : top;
      if (d > 11 && (x === -2 || x === 1 || (x === 3 && l.long))) col = shade;
      if (d > 11 && x === 2) col = light;
      if (d > 0 && d < 9 && (x + d) % 9 === 3) col = shade;
      if (belt) col = d === 9 ? l.trim : tone(l.trim, -0.35);
      if (y === end - 1) col = tone(l.trim, x < 0 ? -0.2 : 0);
      if (y === end - 2 && x < -half + 1) col = deep;
      P(x + off, y + U * (d < 12 ? 1 : 0), col);
    }
  }
  if (l.cape) { R(-5, -27 + U, 4, 2, l.cape); R(3, -27 + U, 2, 2, l.trim); }
  if (!l.apron && !l.cape) for (let i = 0; i < 8; i++) P(-4 + i, -26 + i + U, l.trim);      // a sash
  if (l.apron) { R(-3, -23 + U, 7, 12, l.apron); R(3, -23 + U, 1, 12, tone(l.apron, 0.3)); R(-3, -23 + U, 1, 12, tone(l.apron, -0.35)); R(-4, -18 + U, 9, 1, tone(l.apron, -0.45)); R(-1, -16 + U, 3, 3, tone(l.apron, -0.25)); }
  // ---- head
  const H = -29 + U, hair = l.hair, hd = tone(hair, -0.3), hl = tone(hair, 0.3);
  R(-1, H, 4, 3, dark);
  if (l.head === "bull") {
    const f = "#7b5038", fd = tone(f, -0.3), fl = tone(f, 0.3), h = "#f1dfbd";
    R(-5, H - 9, 10, 9, f); R(-6, H - 6, 2, 7, fd); R(3, H - 8, 2, 4, fl); R(1, H - 4, 7, 5, tone(f, 0.42)); R(1, H, 7, 1, f); P(7, H - 3, INK); P(5, H - 3, INK); R(6, H - 1, 2, 2, "#e0a840"); R(2, H - 7, 2, 2, "#fff6dc"); P(3, H - 7, INK); P(3, H - 6, INK);
    line(-4, H - 10, -9, H - 12, h, 2); line(-10, H - 13, -9, H - 17, h, 2); line(4, H - 10, 8, H - 12, h, 2); line(9, H - 13, 8, H - 17, h, 2); P(-9, H - 18, HI); P(8, H - 18, HI); R(-8, H - 9, 3, 2, fd); R(-3, H - 10, 5, 2, hd);
  } else {
    if (l.cut === "long") { R(-6, H - 7, 5, 14, hd); R(-5, H - 7, 2, 15, hair); P(-3, H + 6, hl); }
    if (l.cut === "bun") { R(-8, H - 9, 4, 4, hair); R(-7, H - 9, 2, 1, hl); R(-8, H - 6, 4, 1, hd); }
    R(-4, H - 8, 9, 7, skin); R(-3, H - 9, 7, 9, skin); R(-3, H - 1, 6, 1, dark); R(4, H - 7, 1, 5, lit); P(5, H - 4, skin); P(5, H - 3, lit); R(-4, H - 8, 2, 7, dark);
    if (l.hat !== "snakes") { R(-5, H - 9, 4, 7, hair); R(-4, H - 11, 8, 3, hair); R(-5, H - 9, 1, 7, hd); R(3, H - 9, 2, 2, hair); R(0, H - 11, 4, 1, hl); P(-2, H - 5, hair); R(-3, H - 4, 1, 2, dark); }
    const shut = pose === "blink"; for (const x of [1, 4]) shut ? P(x, H - 4, INK) : (P(x, H - 5, INK), P(x, H - 4, INK)); R(0, H - 7, 2, 1, hd); R(3, H - 7, 2, 1, hd);
    if (l.beard) { const d = l.beard === 2 ? 5 : 2; R(-3, H - 3, 2, 3, hair); for (let y = 0; y < d + 2; y++) { const w = Math.max(2, 8 - Math.max(0, y - 1) * (d > 2 ? 1 : 2)); R(4 - w + 1, H - 2 + y, w, 1, y % 2 ? hair : tone(hair, 0.12)); P(4, H - 2 + y, hl); } R(2, H - 2, 2, 1, dark); }
    else R(2, H - 2, 2, 1, tone(skin, -0.5));
  }
  const hat = {
    band() { R(-5, H - 9, 10, 2, l.trim); R(3, H - 9, 2, 1, tone(l.trim, 0.4)); R(-7, H - 8, 2, 4, tone(l.trim, -0.2)); },
    crest() { const g = l.trim, r = "#c2413f"; for (let i = 0; i < 13; i++) { const a = Math.PI * (0.98 - i * 0.055), x = Math.round(-1 + Math.cos(a) * 8), y = Math.round(H - 6 - Math.sin(a) * 9); R(x - 1, y - 1, 3, 4, i % 3 ? r : tone(r, -0.3)); if (i > 6) P(x + 1, y - 1, tone(r, 0.35)); } R(-5, H - 11, 9, 5, g); R(-3, H - 13, 6, 2, g); R(2, H - 12, 2, 4, tone(g, 0.5)); R(-5, H - 7, 3, 7, g); R(-5, H - 10, 1, 9, tone(g, -0.35)); R(-2, H - 7, 7, 1, tone(g, -0.35)); },
    wings() { const g = l.trim; R(-3, H - 12, 7, 3, g); R(1, H - 12, 3, 2, tone(g, 0.45)); R(-6, H - 9, 13, 1, tone(g, -0.25)); for (let i = 0; i < 5; i++) { R(-6 - i, H - 11 - i, 4 - (i >> 1), 2, i % 2 ? "#e4d3cf" : "#fff8e8"); } },
    crown() { const g = "#e8b84a"; R(-4, H - 12, 9, 3, g); for (const x of [-4, -1, 2, 4]) R(x, H - 14, 1, 2, tone(g, 0.45)); R(0, H - 11, 2, 1, "#c2413f"); R(-4, H - 10, 9, 1, tone(g, -0.35)); },
    wreath() { for (let i = 0; i < 10; i++) { const y = H - 9 - (i > 1 && i < 8 ? 1 : 0); R(-5 + i, y - (i & 1), 1, 2, i & 1 ? "#9dbb5a" : "#567d42"); } P(-6, H - 8, "#567d42"); P(3, H - 11, "#d8d878"); },
    circlet() { R(-5, H - 8, 10, 1, l.trim); P(2, H - 9, HI); P(2, H - 8, "#7fc3c9"); },
    lion() { const m = "#8a5528", g = "#d39a48"; R(-7, H - 11, 5, 14, m); R(-6, H - 13, 11, 5, m); R(-7, H - 3, 3, 8, tone(m, -0.3)); R(-3, H - 14, 8, 5, g); R(3, H - 13, 4, 4, tone(g, 0.35)); P(6, H - 12, INK); P(2, H - 13, INK); R(4, H - 9, 1, 2, "#fff8e8"); P(6, H - 9, "#fff8e8"); R(-4, H - 16, 2, 2, m); R(1, H - 16, 2, 2, m); P(-5, H - 8, tone(m, 0.3)); P(-6, H - 5, tone(m, 0.3)); },
    snakes() { const g = "#5f8f4a", d = "#3e6640", v = l.trim, w = n % 2; R(-5, H - 9, 4, 8, d); R(-4, H - 11, 9, 3, g); for (const [x, y, a, b, e, f] of [[-4, -7, -9, -6, -10, -2], [-4, -10, -9, -12, -9, -16], [-1, -11, -3, -16, -1, -19], [2, -11, 4, -16, 7, -17], [4, -9, 8, -11, 10, -8]]) { line(x, H + y, a + (w && f < -10 ? 1 : 0), H + b, g, 2); line(a + (w && f < -10 ? 1 : 0), H + b, e, H + f, g, 2); R(e, H + f - 1, 3, 2, v); P(e + 2, H + f - 1, INK); } },
    cap() { const f = "#6b4a72"; R(-5, H - 11, 10, 3, f); R(-4, H - 13, 8, 2, f); R(-2, H - 15, 5, 2, f); R(2, H - 14, 2, 4, tone(f, 0.35)); R(-5, H - 9, 10, 1, tone(f, -0.4)); },
    veil() { const v = l.veil, d = tone(v, -0.3); R(-6, H - 10, 5, 18, v); R(-5, H - 12, 9, 3, v); R(-7, H - 4, 2, 13, d); R(-3, H - 1, 1, 9, d); R(1, H - 12, 3, 1, tone(v, 0.5)); R(3, H - 10, 2, 2, v); R(-3, H - 9, 7, 1, l.trim); },
  }[l.hat]; hat?.();
  // the arm in front, and what it holds
  const hold = { x: 9, y: -14 + U };
  if (pose === "work") { const j = n % 2; line(4, -25 + U, 8, -21 + U, skin, 3); line(8, -21 + U, 13, -20 + j, skin, 2); R(13, -21 + j, 3, 3, lit); line(16, -24 + j, 14, -20 + j, "#fff8e8"); }
  else {
    const sw = Math.round(step / 2); line(4, -25 + U, 6 + sw, -19 + U, skin, 3); line(6 + sw, -19 + U, 8 + sw, -15 + U, skin, 2); hold.x += sw;
    const { x, y } = hold, g = "#e8b84a", w = "#8a5a3c", wl = "#c08a58";
    ({
      compass() { line(x, y - 6, x - 3, y + 5, g); line(x, y - 6, x + 3, y + 5, tone(g, 0.4)); R(x - 1, y - 8, 3, 3, g); P(x, y - 9, HI); },
      shield() { for (let j = -8; j <= 8; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i / 7, j / 8); if (d <= 1) P(x + i, y + j, d > 0.82 ? tone(g, i > 0 ? 0.3 : -0.35) : d > 0.66 ? tone(g, -0.35) : d < 0.28 ? tone(g, 0.55) : i + j > 1 ? tone(g, 0.12) : tone(g, -0.12)); } },
      scroll() { R(x - 1, y - 4, 5, 7, "#fbe9c4"); R(x + 3, y - 4, 1, 7, "#fff8e8"); R(x - 2, y - 5, 7, 1, wl); R(x - 2, y + 3, 7, 1, wl); R(x, y - 2, 3, 1, "#b08a68"); R(x, y, 2, 1, "#b08a68"); },
      trident() { line(x + 1, 0, x + 1, y - 25, w, 2); R(x + 2, y - 22, 1, 36, wl); R(x - 3, y - 25, 9, 2, g); for (const i of [-3, 1, 5]) R(x + i, y - 31, 1, 7, tone(g, 0.3)); P(x + 1, y - 32, HI); },
      bow() { for (let j = -13; j <= 13; j++) { const i = Math.round(Math.cos((j / 13) * 1.45) * 6); P(x + i - 1, y + j, w); P(x + i, y + j, wl); } line(x, y - 13, x, y + 13, "#fff1d0"); },
      club() { for (let j = 0; j < 16; j++) R(x - 1 - (j > 8 ? 1 : 0), y - j, j > 8 ? 5 : 3, 1, j % 4 === 3 ? tone(w, -0.3) : w); R(x + 2, y - 15, 1, 9, wl); R(x - 1, y - 17, 3, 1, w); },
      lyre() { for (const i of [-1, 1]) { line(x + 2 + i * 3, y + 1, x + 2 + i * 4, y - 6, g, 1); line(x + 2 + i * 4, y - 6, x + 2 + i * 3, y - 10, tone(g, 0.3), 1); } R(x - 1, y, 7, 4, w); R(x, y + 1, 5, 1, wl); R(x - 2, y - 9, 9, 1, g); for (const i of [1, 3]) R(x + i, y - 8, 1, 8, "#fff1d0"); },
      bolt() { const b = "#ffe27a"; line(x + 5, y - 13, x, y - 4, b, 3); R(x, y - 4, 6, 2, HI); line(x + 3, y - 3, x - 1, y + 7, b, 2); P(x + 6, y - 14, HI); },
      hammer() { R(x, y - 10, 2, 15, w); R(x + 1, y - 10, 1, 15, wl); R(x - 4, y - 14, 10, 5, "#8d94a4"); R(x + 3, y - 14, 3, 3, "#c9cfd8"); R(x - 4, y - 10, 10, 1, "#5d6074"); },
      lamp() { R(x - 2, y - 2, 7, 3, "#b9603c"); R(x - 1, y + 1, 5, 1, "#8a4030"); R(x + 5, y - 3, 2, 2, "#b9603c"); R(x + 5, y - 7 - (n % 2), 2, 4 + (n % 2), "#ffb84e"); P(x + 5, y - 5, HI); },
      bowl() { R(x - 3, y - 2, 9, 2, g); R(x - 2, y, 7, 2, tone(g, -0.25)); R(x, y + 2, 3, 1, g); for (let i = 0; i < 3; i++) P(x + i * 2 - 1 + ((n + i) % 2), y - 5 - i * 3, "#d9c9ea"); },
      yarn() { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 13) P(x + 1 + i, y - 1 + j, (i + j + 9) % 3 ? "#e5484d" : "#a52a42"); P(x + 2, y - 3, "#ff9a8a"); line(x, y + 2, x - 2, y + 9, "#e5484d"); line(x - 2, y + 9, x + 4, 0, "#e5484d"); },
      axe() { line(x + 1, 0, x + 1, y - 20, w, 2); for (const i of [-1, 1]) for (let d = 1; d < 7; d++) R(x + (i > 0 ? 2 + d : -d), y - 17 - (d >> 1), 1, 7 + (d >> 1) * 2, d === 6 ? "#fff1d0" : i > 0 ? "#d9dde6" : "#9298aa"); },
    })[l.prop]?.();
    R(x - 1, y - 1, 3, 3, skin); P(x + 1, y - 1, lit);
  }
  // a dark edge, so that everybody stands out from any background
  const img = s.g.getImageData(0, 0, SW, SH), d = img.data, solid = (x, y) => x >= 0 && y >= 0 && x < SW && y < SH && d[(y * SW + x) * 4 + 3] > 0, edge = [];
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push([x, y]);
  for (const [x, y] of edge) s.dot(x, y, INK);
  made.set(key, s.c); return s.c;
}
/** doing: walk, work, need or rest. t: seconds. Feet at x, y. dir: 1 looks right. */
export function figure(c, l, doing, t, x, y, dir = 1) {
  const n = doing === "walk" ? Math.floor(t * 7) % 4 : Math.floor(t * (doing === "rest" ? 1.1 : 3.4)) % 2, pose = doing === "rest" && t % 4.3 < 0.16 ? "blink" : doing;
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(dir, 1); c.drawImage(sprite(l, pose, n), -FX, -FY); c.restore();
}
/** A small picture of one person. face: head and shoulders only. */
export function portrait(l, size, face) {
  const w = face ? 24 : 52, k = face ? 6 : 4, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = w * k; c.style.width = c.style.height = size + "px"; if (face) l = { ...l, prop: "" };
  g.imageSmoothingEnabled = false; g.scale(k, k); const h = l.head === "bull" ? 2 : 0; figure(g, l, "rest", 0.5, face ? 12 : 23, face ? 45 + h : 49); return c;
}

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
  b(5, 0, 30, 1, "rgba(35,26,53,.35)"); for (const i of [8, 29]) { b(i, -10, 4, 10, s.sh); b(i + 2, -10, 2, 10, s.lt); } b(5, -13, 31, 3, s.md); b(5, -14, 31, 1, s.hi); b(4, -14, 1, 4, INK); b(36, -14, 1, 4, INK); b(5, -10, 31, 1, INK);
  b(24, -17, 8, 3, "#fbe9c4"); b(23, -18, 1, 4, "#c08a58"); b(32, -18, 1, 4, "#c08a58");
  if (busy) { b(10, -15, 11, 1, "#fff8e8"); b(12, -16, 1 + ((t * 5) % 7 | 0), 1, "#7a5a6a"); b(33, -17, 3, 3, "#b9603c"); b(34, -20 - ((t * 8 | 0) % 2), 1, 3, HI); }
}

/** A stage on a canvas. people: [{id, name, look, state}]. onPick(id) when one is clicked. */
export function stage(canvas, onPick) {
  const c = canvas.getContext("2d"), pic = sheet(PW, PH), g = pic.g, still = matchMedia("(prefers-reduced-motion:reduce)");
  let people = [], on = false, at = new Map(), last = 0, k = 1, chosen = null, clock = 0;
  const font = () => getComputedStyle(canvas).fontFamily;
  function fit() {      // whole pixels only: the browser then makes it a little smaller, so every pixel has the same size
    const w = canvas.clientWidth; if (!w) return;
    k = Math.max(1, Math.ceil((w * Math.min(2, devicePixelRatio || 1)) / PW)); if (canvas.width !== PW * k) { canvas.width = PW * k; canvas.height = PH * k; }
  }
  function free(n, id) {      // somewhere to walk to: not on top of anybody, and not where people wait for you
    const wait = people.some((q) => q.state === "need"); let to;
    for (let i = 0; i < 20; i++) { to = [90 + ((n * 337 + Math.random() * 1020) % 1020), 395 + Math.random() * 160]; if (!(wait && to[0] > 340 && to[0] < 870) && ![...at].some(([k, a]) => k !== id && [[a.x, a.y], a.to || [-999, 0]].some(([x, y]) => Math.abs(x - to[0]) < 95 && Math.abs(y - to[1]) < 90))) break; }
    return to;
  }
  function move(dt) {
    people.forEach((q, i) => {
      const [dx, dy] = SPOTS[i % SPOTS.length]; let a = at.get(q.id);
      if (!a) at.set(q.id, a = { x: dx - 46, y: dy, dir: 1, pause: 1 + i * 0.7, to: null });
      const goal = q.state === "work" ? [dx - 14, dy - 4] : q.state === "need" ? [440 + ((i * 97) % 330), 552] : a.to;
      a.walking = false;
      if (q.state === "rest" && !a.to && a.x > 340 && a.x < 870 && people.some((o) => o.state === "need")) a.pause = -1;      // make room
      if (q.state === "rest" && !a.to) { a.pause -= dt; if (a.pause < 0) a.to = free(i, q.id); }
      if (!goal) return;
      const gx = goal[0] - a.x, gy = goal[1] - a.y, d = Math.hypot(gx, gy), step = (q.state === "rest" ? 42 : 130) * dt;
      if (still.matches || d <= step) { [a.x, a.y] = goal; if (q.state === "rest") { a.to = null; a.pause = 2 + Math.random() * 6; } if (q.state === "work") a.dir = 1; return; }
      a.walking = true; a.x += (gx / d) * step; a.y += (gy / d) * step; if (Math.abs(gx) > 2) a.dir = gx > 0 ? 1 : -1;
    });
  }
  function paint(t) {
    fit(); g.drawImage(courtyard(), 0, 0); const names = [];
    const jobs = people.map((q, i) => ({ y: SPOTS[i % SPOTS.length][1] + 1, run: () => desk(g, Math.round(SPOTS[i % SPOTS.length][0] * Z), Math.round(SPOTS[i % SPOTS.length][1] * Z), q.state === "work" && !at.get(q.id)?.walking, t) }));
    people.forEach((q, i) => {
      const a = at.get(q.id); if (!a) return;
      jobs.push({ y: a.y, run: () => {
        const x = Math.round(a.x * Z), y = Math.round(a.y * Z); g.fillStyle = "rgba(35,26,53,.38)"; g.fillRect(x - 8, y - 1, 17, 2); g.fillRect(x - 6, y - 2, 13, 4);
        if (q.id === chosen) { g.fillStyle = HI; g.fillRect(x - 6, y + 3, 13, 1); g.fillRect(x - 10, y + 2, 4, 1); g.fillRect(x + 7, y + 2, 4, 1); g.fillRect(x - 11, y - 1, 1, 3); g.fillRect(x + 11, y - 1, 1, 3); }
        figure(g, q.look, a.walking ? "walk" : q.state, t + i * 1.3, x, y, a.dir);
        names.push([q.name, x, y, q.state === "need"]);
      } });
    });
    jobs.sort((a, b) => a.y - b.y).forEach((j) => j.run());
    c.imageSmoothingEnabled = false; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(pic.c, 0, 0, canvas.width, canvas.height);
    const z = canvas.width / Math.max(1, canvas.clientWidth), size = Math.max(11, Math.min(13, canvas.clientWidth / 74)); c.font = `500 ${size * z}px ` + font(); c.textAlign = "center"; c.textBaseline = "middle";
    names.sort((a, b) => a[3] - b[3]);      // whoever needs you is written last, so nothing covers it
    for (const [name, x, y] of names) { const w = c.measureText(name).width + 14 * z, h = (size + 7) * z, X = Math.max(w / 2 + 2, Math.min(canvas.width - w / 2 - 2, x * k)), Y = Math.min(canvas.height - h - 2, (y + 5) * k); c.fillStyle = "rgba(27,20,48,.82)"; c.beginPath(); c.roundRect(X - w / 2, Y, w, h, 5 * z); c.fill(); c.fillStyle = "#fff3dc"; c.fillText(name, X, Y + h / 2 + z * 0.5); }
    for (const [, x, y] of names.filter((n) => n[3])) { const v = y - 60 + (Math.floor(t * 2.4) % 2); for (const [a, b, w, h, col] of [[-5, -1, 11, 14, INK], [-4, 0, 9, 12, "#e5484d"], [-4, 0, 9, 1, "#ff8a7a"], [-1, 2, 3, 5, "#ffffff"], [-1, 8, 3, 2, "#ffffff"]]) { c.fillStyle = col; c.fillRect((x + a) * k, (v + b) * k, w * k, h * k); } }
  }
  function frame(ms) {
    if (!on) return; if (!canvas.isConnected) return stop();       // the page has moved on
    if (ms - last > 40) { const dt = Math.min(0.1, (ms - last) / 1000); last = ms; clock += dt; if (!document.hidden) { move(dt); paint(clock); } }
    if (!still.matches) requestAnimationFrame(frame);
  }
  const hit = (e) => { const r = canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H; return people.filter((q) => { const a = at.get(q.id); return a && Math.abs(a.x - x) < 30 && y < a.y + 34 && y > a.y - 112; }).sort((a, b) => at.get(b.id).y - at.get(a.id).y)[0]; };
  canvas.onclick = (e) => { const q = hit(e); if (q) onPick(q.id); };
  canvas.onpointermove = (e) => { canvas.style.cursor = hit(e) ? "pointer" : ""; };
  const now = () => { if (still.matches && on) { move(1); paint(1); } }, stop = () => { on = false; removeEventListener("resize", now); };
  still.onchange = () => { if (on) requestAnimationFrame(frame); };
  return {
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
