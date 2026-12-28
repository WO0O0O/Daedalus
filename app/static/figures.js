// The gods themselves, drawn by code, pixel by pixel. Each has a build, a face, hair, clothes and signs of their own,
// after the way that Greek vases and statues show them. 0,0 is between the feet, up is minus; all look right, and the light comes from there.
import { HI, INK, sheet, tone } from "/pixel.js";

// New colours go at the end: a saved look keeps the number of its colour.
export const SKIN = ["#f6d0b0", "#e3ad84", "#c4865a", "#96603f", "#6b432d", "#8fb56f", "#dcd8d6"];
export const HAIR = ["#2a2028", "#54352a", "#8a5a34", "#b5532b", "#dcb865", "#cfc8c4", "#5b7fa6", "#f4efe6", "#f0b93e", "#3f8f96"];
export const COLOUR = ["#4a7a4c", "#2f7f96", "#b0413e", "#66509a", "#cf8636", "#3b5287", "#94704a", "#c26a86", "#ecdcc0", "#667080", "#352c44", "#f2ede2", "#6b2f2c"];
// build: strong, man, woman. wear: kilt, himation (a cloth round the waist and over one shoulder), chiton (long), tunic (short), exomis (one shoulder bare), armour, tail.
export const COSTUMES = {
  builder: { build: "man", wear: "exomis", mane: "short", beard: "short", hat: "band", prop: "compass", back: "wings", colour: 6, trim: "#2f7f96", hair: 2, skin: 1, apron: "#7a4a2c" },
  wisdom: { build: "woman", wear: "armour", mane: "long", hat: "corinth", prop: "shield", off: "spear", owl: 1, colour: 11, trim: "#e0a840", hair: 1, skin: 0 },
  messenger: { build: "man", wear: "tunic", mane: "curls", hat: "petasos", prop: "caduceus", cape: "#b0413e", ankle: 1, colour: 11, trim: "#e8b84a", hair: 4, skin: 0 },
  thunder: { build: "strong", wear: "himation", mane: "flow", beard: "full", hat: "laurel", prop: "bolt", colour: 11, trim: "#e8b84a", hair: 7, skin: 1, stern: 1 },
  sea: { build: "strong", wear: "himation", mane: "flow", beard: "full", hat: "coral", prop: "trident", colour: 1, trim: "#7fe0d4", hair: 9, skin: 2, stern: 1, bracer: "#e8b84a" },
  hunter: { build: "woman", wear: "tunic", mane: "tail", hat: "moon", prop: "bow", back: "quiver", boots: 1, colour: 0, trim: "#dfe6ff", hair: 3, skin: 0, bracer: "#7a4a2c" },
  under: { build: "man", wear: "chiton", mane: "flow", beard: "point", hat: "iron", prop: "bident", cape: "#1d1829", colour: 10, trim: "#8a6bd0", hair: 0, skin: 6, stern: 1 },
  health: { build: "woman", wear: "chiton", mane: "bun", hat: "band", prop: "bowl", serpent: 1, colour: 11, trim: "#5f9f5a", hair: 1, skin: 1 },
  memory: { build: "woman", wear: "chiton", mane: "long", hat: "veil", prop: "tablet", colour: 3, trim: "#c9d8ff", hair: 5, skin: 0, veil: "#8f86d0" },
  strength: { build: "strong", wear: "kilt", mane: "short", hat: "guard", prop: "column", plate: 1, colour: 5, trim: "#e8b84a", hair: 0, skin: 1, stern: 1, bracer: "#c98a3c" },
  love: { build: "woman", wear: "chiton", mane: "long", hat: "roses", prop: "mirror", shell: 1, colour: 7, trim: "#ffe6b0", hair: 8, skin: 0 },
  rainbow: { build: "woman", wear: "chiton", mane: "bun", hat: "band", prop: "jug", back: "rainbow", colour: 11, trim: "#e8b84a", hair: 1, skin: 1 },
  fire: { build: "strong", wear: "kilt", mane: "curls", beard: "short", prop: "torch", chain: 1, colour: 4, trim: "#8a3b2c", hair: 3, skin: 1 },
  stars: { build: "woman", wear: "chiton", mane: "bun", hat: "stars", prop: "globe", night: 1, colour: 5, trim: "#ffe27a", hair: 0, skin: 1 },
  hero: { build: "strong", wear: "kilt", mane: "curls", beard: "short", hat: "lion", prop: "club", cape: "#c08a3e", colour: 6, trim: "#5d4030", hair: 1, skin: 2 },
  poet: { build: "man", wear: "himation", mane: "long", hat: "laurel", prop: "lyre", halo: 1, colour: 4, trim: "#ffe27a", hair: 8, skin: 0 },
  gorgon: { build: "woman", wear: "tail", mane: "snakes", prop: "", colour: 3, trim: "#e8b84a", hair: 0, skin: 5, stern: 1 },
  forge: { build: "strong", wear: "exomis", mane: "curls", beard: "full", hat: "pilos", prop: "hammer", brace: 1, colour: 2, trim: "#5d4030", hair: 1, skin: 2, apron: "#5d4030", bracer: "#5d4030" },
  hearth: { build: "woman", wear: "chiton", mane: "long", hat: "veil", prop: "flame", colour: 8, trim: "#b0413e", hair: 1, skin: 1, veil: "#b0413e" },
  oracle: { build: "woman", wear: "chiton", mane: "long", hat: "hood", prop: "smoke", off: "branch", colour: 11, trim: "#8a6bb5", hair: 0, skin: 1, veil: "#66509a" },
  thread: { build: "woman", wear: "chiton", mane: "braid", hat: "tiara", prop: "yarn", colour: 2, trim: "#e8b84a", hair: 1, skin: 1 },
  bull: { build: "strong", wear: "kilt", mane: "bull", prop: "axe", colour: 9, trim: "#e0a840", hair: 1, skin: 3, bracer: "#e0a840" },
};
const GOLD = "#e8b84a", WOOD = "#8a5a3c", WLT = "#c08a58", STEEL = "#aab2c0", BOW = ["#e5484d", "#ff9a3c", "#ffe27a", "#7cc46a", "#5aa9e0", "#8a6bd0"];
const BUILD = { strong: { s: 10, w: 6, h: 6, a: 5, leg: 5 }, man: { s: 8, w: 5, h: 5, a: 4, leg: 4 }, woman: { s: 6, w: 4, h: 6, a: 3, leg: 4 } };
const SW = 104, SH = 96, FX = 48, FY = 88, made = new Map();

function sprite(l, pose, n) {
  const key = [l.id, l.skin, l.hair, l.top, l.prop, pose, n].join(); if (made.has(key)) return made.get(key);
  if (made.size > 500) made.clear();
  const s = sheet(SW, SH), R = (x, y, w, h, c) => s.box(FX + Math.round(x), FY + Math.round(y), w, h, c), P = (x, y, c) => R(x, y, 1, 1, c);
  const line = (x0, y0, x1, y1, c, w = 1) => { const d = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= d; i++) R(x0 + ((x1 - x0) * i) / d, y0 + ((y1 - y0) * i) / d, w, 1, c); };
  const limb = (x0, y0, x1, y1, w, c, end = w) => { const d = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= d; i++) { const u = i / d, k = Math.round(w + (end - w) * u), x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; R(x, y, k, 2, c); R(x, y, 1, 2, tone(c, -0.34)); if (k > 2) R(x + k - 1, y, 1, 2, tone(c, 0.3)); } };
  const ball = (cx, cy, rx, ry, c, f) => { for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d <= 1.02) P(cx + x, cy + y, f ? f(x, y, d) : d > 0.55 && x + y > 0 && x > 0 ? tone(c, 0.25) : d > 0.5 && x < 0 ? tone(c, -0.32) : c); } };
  const B = BUILD[l.build], skin = l.skin, sd = tone(skin, -0.2), sdd = tone(skin, -0.42), sl = tone(skin, 0.38), top = l.top, hair = l.hair, hd = tone(hair, -0.34), hl = tone(hair, 0.4), trim = l.trim, girl = l.build === "woman";
  const step = pose === "walk" ? [3, 0, -3, 0][n] : 0, U = (pose === "walk" && n % 2) || (pose === "rest" && n) ? -1 : 0, NECK = -38 + U, low = l.wear === "himation" || l.wear === "chiton" || l.wear === "armour" || l.wear === "tail";
  const wide = (y) => { const u = (y + 38) / 18; return u < 0.05 ? B.s - 4 : u < 0.12 ? B.s - 1 : u < 0.3 ? B.s : u < 0.72 ? B.s + (B.w - B.s) * ((u - 0.3) / 0.42) : B.w + (B.h - B.w) * ((u - 0.72) / 0.28); };
  const cloth = (x, half, c, fold) => { const r = x / Math.max(1, half); return r < -0.78 ? tone(c, -0.42) : fold ? tone(c, -0.2) : r > 0.72 ? tone(c, 0.36) : r < -0.4 ? tone(c, -0.14) : c; };

  // ---- behind the body
  if (l.halo) { for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2; line(1 + Math.cos(a) * 13, -47 + U + Math.sin(a) * 13, 1 + Math.cos(a) * (i % 2 ? 16 : 18), -47 + U + Math.sin(a) * (i % 2 ? 16 : 18), i % 2 ? "#ffb84e" : "#ffe27a", 2); } ball(1, -47 + U, 12, 12, "#ffd35a", (x, y, d) => d > 0.82 ? "#ffb84e" : "#ffe27a"); }
  if (l.shell) for (let i = -5; i <= 5; i++) { const a = -Math.PI / 2 + i * 0.27, len = 25 - Math.abs(i) * 1.1; for (let r = 5; r < len; r++) R(Math.cos(a) * r, -25 + U + Math.sin(a) * r, 5, 3, r > len - 3 ? "#fff1ea" : i & 1 ? "#e9a6ae" : "#f8cdc8"); }
  if (l.back === "wings" || l.back === "rainbow") for (const side of [-1, 1]) for (let i = 0; i < 13; i++) { const v = i / 12, x = side * (6 + v * 20), y = -36 + U - Math.sin(v * 2.4) * 13, len = 8 + Math.sin(v * 2.7 + 0.35) * 19; for (let j = 0; j < len; j++) R(x - side * j * 0.16, y + j, 2, 1, l.back === "rainbow" ? BOW[Math.min(5, (j / len) * 6 | 0)] : j < 3 ? "#c98a5a" : i % 2 ? "#fff8e8" : "#e4d2bb"); R(x - side * len * 0.16, y + len, 2, 1, l.back === "rainbow" ? "#5a3f96" : "#b59a86"); }
  if (l.cape) for (let y = -37; y < -3; y++) { const u = (y + 37) / 34, a = -B.s - 1 - u * 5 - (step ? 2 * u : 0), b = B.s - 2 + u * 3; for (let x = Math.round(a); x <= b; x++) P(x, y + U, x < a + 2 ? tone(l.cape, -0.45) : (x + (y >> 2)) % 5 === 0 ? tone(l.cape, -0.34) : tone(l.cape, -0.16)); if (l.hat === "lion" && y > -8 && y % 2) P(a - 1, y, l.cape); }
  if (l.back === "quiver") { limb(-13, -42 + U, -5, -22 + U, 5, "#7a4a2c"); for (const [x, y] of [[-15, -46], [-12, -48], [-9, -47]]) { R(x, y + U, 2, 4, "#fff8e8"); P(x + 1, y + U - 1, "#e5484d"); line(x + 1, y + 4 + U, x + 2, y + 6 + U, WLT); } }
  if (l.mane === "long" || l.mane === "flow" || l.mane === "braid") { const end = l.mane === "flow" ? -33 : l.mane === "braid" ? -38 : -25; for (let y = -52; y < end; y++) { const w = Math.round(Math.sin(y * 0.8) * 1.2), a = -8 - (y > -46 ? 1 : 0) + w; for (let x = a; x < 0; x++) P(x, y + U, x === a ? tone(hair, -0.5) : (x + (y >> 1)) % 4 === 0 ? hd : (x + (y >> 1)) % 4 === 2 ? tone(hair, 0.16) : hair); } }
  if (l.mane === "braid") for (let i = 0; i < 6; i++) ball(-8 - (i & 1), -37 + i * 4 + U, 2.6, 2.4, i & 1 ? hair : tone(hair, 0.14));
  if (l.mane === "tail") { for (let i = 0; i < 16; i++) { const x = -8 - Math.sin(i / 5) * 5, w = i < 3 ? 3 : i > 12 ? 2 : 5; R(x - w / 2, -52 + i * 1.5 + U, w, 2, i % 3 ? hair : hd); P(x + w / 2 - 1, -52 + i * 1.5 + U, hl); } }

  // the arm behind, and what it holds
  const sx = -B.s, aw = B.a, bk = tone(skin, -0.3);
  const cuff = (x, y) => l.bracer && (R(x - 1, y, aw + 1, 4, l.bracer), R(x + aw - 1, y, 1, 4, tone(l.bracer, 0.4)));
  if (pose === "lift") { limb(sx, -35, sx - 3, -45, aw, bk); limb(sx - 3, -46, sx - 1, -56, aw, bk, aw - 1); cuff(sx - 2, -53); R(sx - 1, -59, 4, 3, skin); }
  else if (pose === "need") { limb(sx, -35 + U, sx - 5, -44, aw, bk); limb(sx - 5, -45, sx - 4 + n * 2, -56, aw, bk, aw - 1); cuff(sx - 5 + n, -53); R(sx - 4 + n * 2, -60, 4, 4, skin); }
  else if (l.off) { limb(sx, -35 + U, sx - 4, -27 + U, aw, bk); limb(sx - 4, -27 + U, sx - 5, -24 + U, aw, bk, aw - 1);
    if (l.off === "spear") { line(sx - 4, 0, sx - 4, -62 + U, WOOD, 2); for (let i = 0; i < 8; i++) R(sx - 3 - (i > 3 ? 8 - i : i + 1) / 2, -70 + i + U, Math.max(1, i > 3 ? 8 - i : i + 1), 1, i & 1 ? "#dfe5ee" : STEEL); }
    else { line(sx - 3, -20 + U, sx - 6, -44 + U, "#6e5a34", 1); for (let i = 0; i < 7; i++) { R(sx - 9 + (i & 1) * 5, -45 + i * 3 + U, 4, 2, i % 2 ? "#6d9f4a" : "#4f7f42"); } }
    R(sx - 5, -26 + U, 4, 4, skin); }
  else { const w = step / 1.5; limb(sx, -35 + U, sx - 2 - w / 2, -27 + U, aw, bk); limb(sx - 2 - w / 2, -27 + U, sx - 1 - w, -19 + U, aw, bk, aw - 1); cuff(sx - 1 - w, -22 + U); R(sx - 1 - w, -18 + U, 3, 3, sd); if (l.chain) for (let i = 0; i < 6; i++) R(sx + (i & 1) - w, -17 + i * 2 + U, 2, 1, i & 1 ? "#c9cfd8" : "#7f8794"); }

  // ---- legs, a robe to the feet, or a tail
  if (l.wear === "tail") {
    const g = skin, d = tone(g, -0.35), scale = (x, y, d2) => (x + y) % 4 === 0 ? tone(g, -0.24) : d2 > 0.72 ? (x > 0 ? tone(g, 0.2) : d) : y > 0 && Math.abs(x) < 12 ? "#d9d79a" : g;
    for (let i = 0; i < 26; i++) { const a = i / 25; ball(-14 - Math.sin(a * 3) * 9, -3 - a * 15 + Math.sin(a * 6) * 2, 3.4 - a * 2.4, 3 - a * 2, i % 3 ? g : d); }
    ball(-1, -4, 17, 5, g, scale); ball(1, -10, 12, 5, g, scale); for (let y = -21; y < -9; y++) { const w = 6 + (y + 21) * 0.22; for (let x = -Math.round(w); x <= w; x++) P(x + 1, y, x > -1 && x < w - 1 ? (y % 3 ? "#d9d79a" : "#b3b070") : (x + y) % 4 ? (x < -w + 2 ? d : g) : tone(g, -0.24)); }
  } else if (!low) {
    const leg = (x, d, c) => { limb(x, -20, x + d * 0.5, -11, B.leg, c, B.leg - 1); limb(x + d * 0.5, -11, x + d, -3, B.leg, c, B.leg - 1); P(x + d * 0.5 + 2, -11, tone(c, 0.25)); const boot = "#6e4630"; if (l.boots) { R(x + d - 1, -9, B.leg + 1, 7, "#8a5a3c"); R(x + d - 1, -9, B.leg + 1, 1, "#c08a58"); R(x + d + B.leg - 1, -8, 1, 6, "#c08a58"); } else for (const y of [-5, -8]) R(x + d, y, B.leg - 1, 1, boot); R(x + d - 1, -2, B.leg + 3, 2, boot); R(x + d + 1, -3, B.leg, 1, l.boots ? "#8a5a3c" : c); P(x + d + B.leg + 1, -2, "#a8693f"); };
    leg(-B.h, -step, tone(skin, -0.24)); if (l.brace) { R(1 + step, -17, 1, 15, STEEL); R(5 + step, -17, 1, 15, STEEL); } leg(B.h - B.leg, step, skin); if (l.brace) for (const y of [-16, -10, -5]) R(B.h - B.leg - 1 + step * 0.7, y, B.leg + 1, 1, "#e0a840");
    if (l.ankle) for (const x of [-B.h - step, B.h - B.leg + step]) { R(x - 3, -8, 4, 2, "#fff8e8"); R(x - 5, -10, 4, 2, "#fff8e8"); R(x - 4, -6, 3, 1, "#d9cfc6"); }
  } else { R(-5 - step, -2, 6, 2, "#6e4630"); R(1 + step, -2, 7, 2, "#a8693f"); R(3 + step, -3, 4, 1, skin); }

  // ---- body
  for (let y = -38; y < -19; y++) { const h = Math.round(wide(y)); for (let x = -h; x <= h; x++) { const r = x / h; P(x, y + U, r < -0.75 ? sdd : r < -0.45 ? sd : r > 0.78 ? sl : skin); } }
  if (!girl) {
    const m = tone(skin, l.build === "strong" ? -0.3 : -0.18), pec = B.s - 3; R(-pec, -30 + U, pec, 1, m); R(2, -30 + U, pec - 1, 1, m); P(-pec, -31 + U, m); P(pec, -31 + U, m); for (let y = -35; y < -21; y++) P(1, y + U, m); R(-3, -36 + U, 3, 1, m); R(3, -36 + U, 3, 1, m);
    if (l.build === "strong") { for (const y of [-27, -24]) { R(-3, y + U, 3, 1, m); R(2, y + U, 3, 1, m); } R(3, -34 + U, 4, 2, sl); R(-4, -34 + U, 2, 1, tone(skin, 0.15)); P(-5, -27 + U, m); P(5, -27 + U, m); P(5, -24 + U, m); }
  }
  const skirt = (from, to, flare) => { for (let y = from; y < to; y++) { const v = (y - from) / (to - from), h = Math.round(B.h + 1 + v * flare), off = v > 0.6 ? Math.sign(step) : 0; for (let x = -h; x <= h; x++) { const f = Math.round(x * (1 - v * 0.25)); P(x + off, y, y >= to - 2 ? tone(trim, x < 0 ? -0.24 : 0.1) : cloth(x, h, top, f % 4 === 0 && Math.abs(x) < h - 1)); } } };
  const shirt = (cut) => { for (let y = -38; y < -20; y++) { const h = Math.round(wide(y)) + (y > -30 ? 0 : 0); for (let x = -h; x <= h; x++) { if (cut(x, y)) continue; P(x, y + U, cloth(x, h, top, (x * 2 + y) % 7 === 0 && y > -29)); } } };
  if (l.wear === "chiton" || l.wear === "tail" || l.wear === "armour") {
    shirt((x, y) => y < -33 && Math.abs(x - 1) < (y + 34) * -1 + 1); R(-5, -29 + U, 5, 1, tone(top, -0.26)); R(2, -29 + U, 5, 1, tone(top, -0.26)); R(2, -32 + U, 3, 1, tone(top, 0.4)); P(-B.s + 1, -37 + U, trim); R(B.s - 2, -37 + U, 2, 2, GOLD); R(-B.s + 1, -37 + U, 2, 2, GOLD);
    if (l.wear !== "tail") skirt(-21, -2, 3); else R(-7, -22, 15, 3, trim);
    R(-B.w - 1, -24 + U, B.w * 2 + 3, 2, trim); R(1, -24 + U, 2, 2, tone(trim, 0.5));
  }
  if (l.wear === "tunic") { shirt((x, y) => y < -34 && Math.abs(x - 1) < 3); skirt(-21, -10, 2); R(-B.w - 1, -23 + U, B.w * 2 + 3, 2, trim); R(1, -23 + U, 2, 2, tone(trim, 0.5)); line(-B.s + 2, -37 + U, B.w, -25 + U, tone(top, -0.3)); }
  if (l.wear === "exomis") { shirt((x, y) => x > (y + 38) * 0.75 - 4 && y < -26); skirt(-21, -10, 2); R(-B.w - 1, -23 + U, B.w * 2 + 3, 2, trim); }
  if (l.wear === "kilt") { skirt(-21, -10, 3); R(-B.h - 1, -22 + U, B.h * 2 + 3, 3, trim); R(-B.h - 1, -20 + U, B.h * 2 + 3, 1, tone(trim, -0.4)); R(0, -22 + U, 4, 3, GOLD); R(0, -19, 4, 11, tone(top, 0.14)); R(3, -19, 1, 11, tone(top, 0.4)); R(0, -9, 4, 1, GOLD); }
  if (l.wear === "himation") { skirt(-22, -2, 3); for (let y = -38; y < -20; y++) { const u = (y + 38) / 18, a = Math.round(-B.s - 1 + u * 4), b = Math.round(-B.s + 5 + u * 13); for (let x = a; x <= b; x++) P(x, y + U, x === b ? trim : x === a ? tone(top, -0.42) : (x - y) % 4 === 0 ? tone(top, -0.2) : top); } R(-B.h - 2, -23 + U, B.h * 2 + 5, 3, tone(top, -0.12)); for (let i = 0; i < 6; i++) P(-B.h + i * 2, -22 + U, tone(top, -0.36)); }
  if (l.wear === "armour") { const g = trim; for (let y = -36; y < -24; y++) { const h = Math.round(wide(y)); for (let x = -h + 1; x < h; x++) P(x, y + U, x > h - 3 ? tone(g, 0.5) : x < -h + 3 ? tone(g, -0.4) : (x + (y & 1) * 2) % 4 === 0 ? tone(g, -0.24) : g); } R(-3, -38 + U, 7, 2, skin); ball(1, -30 + U, 3, 3, "#8fb56f"); P(0, -31 + U, INK); P(2, -31 + U, INK); R(0, -29 + U, 3, 1, "#fff8e8"); for (const x of [-3, 5]) { P(x, -31 + U, "#4f7f42"); P(x, -33 + U, "#4f7f42"); } for (let x = -6; x < 7; x += 2) R(x, -21, 1, 5, x > 2 ? tone(g, 0.3) : g); }
  if (l.apron) { R(-3, -28 + U, 8, 19, l.apron); R(4, -28 + U, 1, 19, tone(l.apron, 0.34)); R(-3, -28 + U, 1, 19, tone(l.apron, -0.35)); R(-1, -19, 4, 4, tone(l.apron, -0.25)); line(-3, -28 + U, -B.s + 2, -37 + U, l.apron); }
  if (l.strap) { for (let i = 0; i < 16; i++) R(-B.s + 2 + i * 0.8, -36 + i + U, 3, 1, i % 4 ? l.strap : GOLD); }
  if (l.night) for (const [x, y] of [[-4, -18], [3, -15], [-2, -11], [5, -8], [0, -6], [-6, -6], [4, -20], [-3, -31], [3, -28]]) { P(x, y, "#fffdf0"); if ((x + y) & 1) { P(x + 1, y, "#9fb4ff"); P(x - 1, y, "#9fb4ff"); } }
  if (l.cape) { R(-B.s, -38 + U, B.s, 3, l.cape); R(2, -38 + U, B.s - 3, 2, tone(l.cape, 0.2)); R(1, -37 + U, 3, 3, GOLD); }
  if (l.plate) { const g = "#c98a3c"; for (let y = -37; y < -25; y++) { const h = Math.round(wide(y)); for (let x = -h + 1; x < h; x++) P(x, y + U, x > h - 3 ? tone(g, 0.5) : x < -h + 3 ? tone(g, -0.4) : y === -30 || x === 1 ? tone(g, -0.3) : g); } ball(1, -31 + U, 3, 3, GOLD); for (const [x, k] of [[-B.s, -0.25], [B.s - 1, 0.1]]) { ball(x, -35 + U, 5, 4, tone(g, k)); R(x - 2, -38 + U, 4, 1, tone(g, 0.5)); } }

  // ---- head: the face looks to the right, and has room for real features
  const H = NECK, bull = l.mane === "bull";
  R(-3, H - 3, girl ? 5 : 7, 5, sd); R(girl ? 1 : 3, H - 3, 1, 4, skin); R(-3, H - 3, 1, 5, sdd);
  if (bull) {
    const f = "#6e4632", fl = "#96684a"; ball(-3, H - 4, 8, 7, "#4a2e26"); ball(0, H - 10, 7, 7, f); ball(6, H - 6, 6, 4.4, fl); R(9, H - 8, 2, 2, INK); R(5, H - 4, 7, 1, "#4a2e26"); R(10, H - 5, 3, 1, GOLD); R(12, H - 5, 1, 3, GOLD); R(10, H - 2, 3, 1, GOLD);
    R(2, H - 12, 3, 2, "#ffd35a"); P(4, H - 12, INK); P(4, H - 11, INK); line(1, H - 14, 6, H - 13, "#2c1a18", 2); for (const [a, b, c] of [[-5, -10, -8], [5, 11, 9]]) { line(a, H - 15, b, H - 19, "#e9d8b4", 3); line(b, H - 20, c, H - 27, "#fff3d6", 2); P(c, H - 28, HI); } R(-9, H - 13, 4, 3, f); R(-3, H - 18, 6, 4, "#4a2e26");
  } else {
    [3, 5, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 4, 3].forEach((w, i) => { const y = H - 15 + i; for (let x = 1 - w; x <= 1 + w; x++) P(x, y, x < 2 - w ? sdd : x < 4 - w ? sd : x > w - 1 ? sl : skin); });
    R(-3, H - 8, 2, 3, sd); P(-3, H - 7, sdd);      // ear
    const eye = l.wear === "tail" ? "#ffe27a" : "#ffffff", brow = hd;
    if (pose === "blink") { R(1, H - 7, 3, 1, sdd); R(5, H - 7, 2, 1, sdd); } else for (const [x, w] of [[1, 2], [5, 1]]) { const tall = girl ? 3 : 2; R(x, H - 6 - tall, w, tall, eye); R(x + w, H - 6 - tall, 1, tall, INK); if (girl) R(x, H - 10, w + 1, 1, hd); }
    if (l.stern) { R(0, H - 11, 2, 1, brow); R(2, H - 10, 2, 1, brow); R(5, H - 10, 2, 1, brow); } else if (!girl) { R(1, H - 10, 3, 1, brow); R(5, H - 10, 2, 1, brow); } else { R(1, H - 12, 3, 1, brow); R(5, H - 12, 2, 1, brow); }
    P(8, H - 6, skin); R(7, H - 5, 2, 1, sl); P(6, H - 5, sd); R(4, H - 3, girl ? 3 : 3, 1, girl ? "#c2505a" : tone(skin, -0.5)); if (girl) P(2, H - 5, tone("#e58a86", 0.1));
    if (l.beard === "full") { for (let y = -5; y < 8; y++) { const w = y < 0 ? 6 : 6 - y * 0.55, c = 1.6 + (y > 0 ? y * 0.12 : 0); for (let x = Math.round(c - w); x <= c + w; x++) { if (y < -1 && x > -1) continue; P(x, H + y, x <= c - w + 1 ? hd : x > c + w - 2 ? hl : (x + (y >> 1) * 2) % 4 === 0 ? tone(hair, -0.18) : hair); } } R(2, H - 4, 6, 2, hair); R(4, H - 4, 3, 1, hl); R(3, H - 2, 4, 1, tone(hair, -0.55)); }
    if (l.beard === "short") { R(-2, H - 5, 2, 4, hair); for (let y = -2; y < 3; y++) { const w = 5 - Math.max(0, y); R(2 - w, H + y, w * 2 + 1, 1, y & 1 ? hair : tone(hair, 0.1)); P(2 - w, H + y, hd); } R(2, H - 4, 5, 1, hair); R(4, H - 2, 3, 1, tone(skin, -0.5)); P(7, H - 1, hl); }
    if (l.beard === "point") { R(2, H - 4, 5, 1, hair); R(1, H - 2, 6, 2, hair); R(2, H, 5, 2, hair); R(3, H + 2, 3, 2, hair); R(4, H + 4, 1, 2, hair); R(4, H - 3, 2, 1, tone(skin, -0.5)); P(6, H, hl); }
    // hair on the head
    const cap = () => { [3, 5, 6, 7, 7, 7].forEach((w, i) => { const y = H - 17 + i; for (let x = 1 - w; x <= w + 1; x++) { if (i > 3 && x > 0) continue; P(x, y, x < 3 - w ? hd : (x * 2 + y) % 5 === 0 ? tone(hair, -0.18) : x > 2 && i < 2 ? hl : hair); } }); R(-6, H - 12, 4, 5, hair); R(-6, H - 12, 1, 6, hd); };
    if (["short", "long", "flow", "braid", "bun", "tail"].includes(l.mane)) { cap(); if (girl) { R(1, H - 13, 6, 1, hair); R(-3, H - 12, 3, 2, hair); R(-4, H - 7, 2, 5, hair); } else R(4, H - 13, 4, 1, hair); }
    if (l.mane === "long" || l.mane === "flow") { R(-7, H - 13, 3, 14, hair); R(-7, H - 13, 1, 14, hd); for (let y = -12; y < 1; y += 3) P(-5, H + y, hl); }
    if (l.mane === "bun") { ball(-9, H - 12, 4, 4, hair); R(-9, H - 15, 3, 1, hl); R(-7, H - 10, 2, 3, trim); }
    if (l.mane === "curls") { cap(); for (const [x, y] of [[-7, -9], [-7, -13], [-5, -16], [-1, -18], [3, -18], [6, -15], [-6, -6], [2, -15]]) { ball(x, H + y, 2.2, 2.2, hair); P(x + 1, H + y - 1, hl); } }
    if (l.mane === "snakes") { const g = "#4f8f4a", d = "#2f6640", w = n & 1; ball(-1, H - 12, 7, 5, d); for (const [x, y, a, b, e, f] of [[-6, -7, -13, -5, -15, 2], [-6, -10, -14, -12, -18, -7], [-5, -13, -11, -19, -17, -18], [-2, -16, -5, -24, -10, -27], [1, -16, 1, -25, -1, -30], [4, -16, 8, -23, 7, -28], [6, -14, 13, -18, 16, -22], [7, -12, 14, -12, 17, -8]]) { const k = f < -15 ? w : 0; limb(x, H + y, a + k, H + b, 3, g, 3); limb(a + k, H + b, e, H + f, 3, g, 2); R(e - 1, H + f - 2, 4, 3, "#8fd06a"); P(e + (e > 0 ? 2 : -1), H + f - 2, "#e5484d"); } R(-4, H - 13, 10, 2, g); R(1, H - 12, 6, 1, d); }
  }
  // ---- what they wear on the head
  const hats = {
    band() { R(-6, H - 13, 14, 2, trim); R(5, H - 13, 3, 1, tone(trim, 0.45)); if (l.id === "builder") { R(-9, H - 12, 3, 5, trim); R(-9, H - 12, 1, 5, tone(trim, -0.4)); } },
    tiara() { R(-6, H - 13, 14, 1, GOLD); for (const [x, h] of [[-1, 2], [2, 4], [5, 3], [7, 2]]) R(x, H - 13 - h, 1, h, tone(GOLD, 0.4)); P(2, H - 15, "#e5484d"); },
    laurel() { for (let i = 0; i < 8; i++) { const x = -7 + i * 2, y = H - 13 - (i > 1 ? 1 : 0) - (i & 1); R(x, y, 3, 1, i & 1 ? "#a9c85a" : "#5f8f42"); R(x + 1, y - 1, 2, 1, i & 1 ? "#5f8f42" : "#a9c85a"); } R(7, H - 14, 2, 2, "#e8c25a"); },
    corinth() { const g = trim, gd = tone(g, -0.38), gl = tone(g, 0.5), r = "#c2352f"; for (let i = 0; i < 26; i++) { const a = 0.35 + i * 0.118, x = -1 + Math.cos(a) * 12, y = H - 14 - Math.sin(a) * 11; R(x - 1, y - 2, 4, 6, i % 3 ? r : tone(r, -0.32)); P(x + 1, y - 3, tone(r, 0.35)); } for (let i = 0; i < 12; i++) R(-14 - (i > 6 ? 1 : 0), H - 13 + i, 4, 1, i % 3 ? r : tone(r, -0.32)); ball(1, H - 15, 8, 6, g); R(-7, H - 14, 5, 10, g); R(-7, H - 14, 1, 10, gd); R(-3, H - 9, 2, 6, gd); R(-2, H - 12, 11, 1, gd); R(3, H - 20, 4, 3, gl); R(1, H - 17, 2, 2, INK); R(5, H - 17, 2, 2, INK); R(4, H - 17, 1, 4, gl); },
    guard() { const g = "#c98a3c", gd = tone(g, -0.4), b = "#3b5fb0"; for (let i = 0; i < 15; i++) { R(-6 + i, H - 26 + Math.round(Math.abs(i - 7) * 0.5), 1, 7, i % 3 ? b : tone(b, -0.35)); P(-6 + i, H - 27 + Math.round(Math.abs(i - 7) * 0.5), tone(b, 0.4)); } ball(1, H - 14, 8, 7, g); R(-7, H - 13, 6, 12, g); R(-7, H - 13, 1, 12, gd); R(-2, H - 11, 11, 2, gd); R(3, H - 11, 2, 1, g); R(-1, H - 5, 3, 6, g); R(1, H - 5, 1, 6, gd); R(3, H - 19, 4, 2, tone(g, 0.5)); },
    petasos() { const g = "#c9a25a"; ball(1, H - 16, 6, 4, g); R(-9, H - 13, 21, 2, g); R(-9, H - 12, 21, 1, tone(g, -0.4)); R(3, H - 19, 3, 1, tone(g, 0.5)); for (const [x0, d] of [[-5, -1], [5, 1]]) for (let i = 0; i < 6; i++) { R(x0 + d * i * 1.4 - (d < 0 ? 4 : 0), H - 17 - i * 1.7, 5 - (i >> 1), 2, i & 1 ? "#e4d8d0" : "#ffffff"); } },
    coral() { R(-6, H - 14, 14, 3, GOLD); R(-6, H - 12, 14, 1, tone(GOLD, -0.4)); for (const [x, h] of [[-6, 5], [-2, 7], [2, 9], [6, 6]]) { R(x, H - 14 - h, 2, h, "#f07a5a"); R(x - 1, H - 13 - h, 4, 1, "#f07a5a"); P(x + 1, H - 14 - h, "#ffc0a0"); } ball(2, H - 13, 1.6, 1.6, "#dffaf4"); },
    iron() { const f = "#4a4060"; R(-7, H - 15, 16, 4, f); R(-7, H - 12, 16, 1, "#241d33"); for (const [x, h] of [[-7, 6], [-4, 9], [0, 7], [3, 11], [7, 7]]) { for (let i = 0; i < h; i++) R(x + i * 0.15, H - 15 - i, i > h - 3 ? 1 : 2, 1, i & 1 ? f : tone(f, 0.18)); } R(2, H - 14, 2, 2, "#b58aff"); P(-3, H - 14, "#b58aff"); P(7, H - 14, "#b58aff"); },
    moon() { R(-6, H - 13, 14, 1, "#dfe6ff"); for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y < 27 && (x - 3) ** 2 + (y + 1) ** 2 > 17) P(2 + x, H - 19 + y, x < -2 ? "#ffffff" : "#c9d4f6"); },
    veil() { const v = l.veil, d = tone(v, -0.34); for (let y = -18; y < 18; y++) { const a = y < -14 ? -3 - (y + 18) * 1.4 : -9 - (y > 0 ? 2 : 0), b = y < -13 ? 6 - (y < -16 ? 2 : 0) : y < -10 ? -1 : y < 0 ? -4 : -6; for (let x = Math.round(a); x <= b; x++) P(x, H + y, x < a + 1.5 ? tone(v, -0.5) : (x * 2 + (y >> 2)) % 5 === 0 ? d : v); if (b < 0) P(b + 1, H + y, trim === "#b0413e" ? GOLD : trim); } R(0, H - 18, 5, 1, tone(v, 0.4)); R(-1, H - 14, 8, 1, GOLD); },
    hood() { hats.veil(); const v = l.veil; R(1, H - 13, 7, 4, tone(v, -0.2)); R(1, H - 10, 7, 1, tone(v, -0.5)); },
    roses() { [[-7, -11], [-5, -14], [-2, -16], [1, -17], [4, -16], [7, -14]].forEach(([x, y], i) => { const c = i & 1 ? "#ffb3c4" : "#e0405e"; ball(x, H + y, 2.1, 2.1, c); P(x, H + y, tone(c, -0.4)); P(x + 1, H + y - 1, tone(c, 0.5)); if (i < 5) R(x + 2, H + y + 1, 2, 1, "#4f7f42"); }); },
    stars() { R(-6, H - 13, 14, 1, trim); for (const [x, y] of [[-10, -17], [-5, -22], [2, -24], [9, -22], [13, -17]]) { R(x - 1, H + y, 3, 1, "#ffe27a"); R(x, H + y - 1, 1, 3, "#ffe27a"); P(x, H + y, "#ffffff"); } R(0, H - 16, 5, 1, HI); R(2, H - 18, 1, 5, HI); },
    pilos() { const f = "#7a3f35"; [[2, 2], [3, 1], [4, 0], [5, 0], [6, 0], [7, 0], [7, 0]].forEach(([w], i) => { R(1 - w, H - 21 + i, w * 2 + 1, 1, f); R(1 - w, H - 21 + i, 2, 1, tone(f, -0.35)); R(w - 1, H - 21 + i, 2, 1, tone(f, 0.3)); }); R(-7, H - 14, 16, 2, tone(f, -0.4)); },
    lion() { const m = "#8a5024", g = "#d9a04a", gl = tone(g, 0.4); for (const [x, y, r] of [[-7, -14, 5], [-9, -7, 5], [-9, 0, 5], [-3, -19, 5], [4, -20, 4]]) ball(x, H + y, r, r, m); ball(1, H - 18, 8, 5, g); R(-6, H - 17, 4, 12, g); ball(8, H - 17, 4, 3, gl); R(11, H - 19, 2, 2, INK); R(3, H - 20, 2, 2, "#ffe27a"); P(4, H - 19, INK); ball(-3, H - 23, 2, 2, m); ball(3, H - 24, 2, 2, m); for (const x of [2, 5, 8, 10]) { R(x, H - 14, 1, 3, "#ffffff"); } R(-3, H - 2, 6, 3, g); R(0, H, 3, 4, g); R(0, H + 4, 3, 1, "#fff8e8"); },
  }; hats[l.hat]?.();
  if (l.owl && pose !== "need" && pose !== "lift") { const x = -B.s - 1, y = -45 + U; ball(x, y, 3, 4, "#a87a52"); R(x - 1, y, 3, 4, "#ecd6ae"); for (const e of [-2, 1]) { R(x + e, y - 3, 2, 2, "#ffe27a"); P(x + e + 1, y - 2, INK); } P(x, y - 1, "#e8842c"); P(x - 3, y - 5, "#a87a52"); P(x + 2, y - 5, "#a87a52"); }
  if (l.serpent) { const g = "#5f9f4a", gl = "#a8d86a"; for (let i = 0; i < 40; i++) { const u = i / 39, x = -9 + u * 20, y = -33 + Math.sin(u * 5.4) * 8 - u * 2; R(x, y + U, 3, 3, i % 4 ? g : tone(g, -0.35)); P(x + 1, y + U, gl); } }

  // ---- the arm in front, and what it holds
  const fx = B.s - aw + 1; let x, y;      // the hand
  if (pose === "lift") { limb(fx, -35, fx + 4, -45, aw, skin); limb(fx + 4, -46, fx + 1, -56, aw, skin, aw - 1); cuff(fx + 2, -53); R(fx + 1, -59, 4, 3, sl); }
  else if (pose === "work") { const j = n & 1; limb(fx, -35 + U, fx + 4, -28, aw, skin); limb(fx + 4, -28, fx + 11, -25 + j, aw, skin, aw - 1); cuff(fx + 7, -27 + j); R(fx + 12, -26 + j, 4, 3, sl); line(fx + 16, -31 + j, fx + 13, -25 + j, "#fff8e8", 2); P(fx + 13, -23 + j, INK); }
  else {
    const w = step / 1.5;
    if (pose === "cast") { limb(fx, -35 + U, fx + 5, -30 + U, aw, skin); limb(fx + 5, -30 + U, fx + 11, -31 + U, aw, skin, aw - 1); cuff(fx + 7, -32 + U); x = fx + 13; y = -30 + U; }
    else { limb(fx, -35 + U, fx + 2 + w / 2, -27 + U, aw, skin); limb(fx + 2 + w / 2, -27 + U, fx + 5 + w, -22 + U, aw, skin, aw - 1); cuff(fx + 3 + w, -25 + U); x = Math.round(fx + 7 + w); y = -20 + U; }
    const things = {
      compass() { line(x + 3, y - 12, x - 3, y + 8, "#5d6374", 2); line(x + 3, y - 12, x + 10, y + 8, STEEL, 2); ball(x + 4, y - 13, 3, 3, GOLD); R(x + 1, y - 2, 6, 1, "#5d6374"); P(x + 11, y + 9, HI); },
      shield() { ball(x + 1, y - 2, 10, 11, trim, (i, j, d) => d > 0.84 ? tone(trim, i > 0 ? 0.4 : -0.4) : d > 0.7 ? tone(trim, -0.35) : i + j > 5 ? tone(trim, 0.2) : i + j < -7 ? tone(trim, -0.16) : trim); ball(x + 1, y - 2, 4, 4, "#8fb56f"); for (const [i, j] of [[-5, -4], [-5, 0], [6, -4], [6, 0], [-2, -7], [3, -7]]) R(x + i, y + j, 2, 2, "#4f7f42"); R(x - 1, y - 3, 1, 2, INK); R(x + 2, y - 3, 1, 2, INK); R(x - 1, y, 4, 1, "#fff8e8"); },
      caduceus() { line(x + 1, y + 9, x + 1, y - 21, GOLD, 2); for (let i = 0; i < 20; i++) { const a = Math.sin(i / 2.7) * 4; R(x + 1 + a, y - 16 + i, 2, 1, "#6fae5a"); R(x + 1 - a, y - 16 + i, 2, 1, "#a8d86a"); } for (const d of [-1, 1]) for (let i = 0; i < 4; i++) R(x + 1 + (d > 0 ? 1 + i * 2 : -3 - i * 2), y - 21 - i, 3, 2, i & 1 ? "#e4d8d0" : "#ffffff"); ball(x + 1, y - 23, 2, 2, tone(GOLD, 0.3)); },
      bolt() { const b = "#ffe27a"; line(x + 9, y - 22, x + 1, y - 8, b, 4); R(x, y - 8, 10, 3, HI); line(x + 6, y - 6, x - 2, y + 11, b, 3); line(x + 10, y - 22, x + 3, y - 9, "#ffffff"); line(x + 6, y - 4, x, y + 8, "#ffffff"); for (const [i, j] of [[13, -18], [-3, -12], [10, 2], [-5, 5]]) { P(x + i, y + j, HI); P(x + i + 1, y + j - 1, b); } },
      trident() { line(x + 1, 0, x + 1, y - 26, GOLD, 2); R(x + 2, y - 26, 1, 46, tone(GOLD, 0.4)); R(x - 5, y - 27, 14, 2, GOLD); for (const i of [-5, 1, 7]) { R(x + i, y - 37, 2, 11, tone(GOLD, 0.25)); R(x + i - 1, y - 36, 4, 2, GOLD); P(x + i, y - 38, HI); P(x + i + 1, y - 38, HI); } },
      bident() { line(x + 1, 0, x + 1, y - 26, "#2c2638", 2); R(x + 2, y - 26, 1, 46, "#6b5a86"); R(x - 4, y - 27, 12, 2, "#7f739c"); for (const i of [-4, 6]) { R(x + i, y - 38, 2, 12, "#9d92b8"); P(x + i, y - 39, "#e6dcff"); } },
      bow() { for (let j = -20; j <= 20; j++) { const i = Math.cos((j / 20) * 1.5) * 9; R(x + i - 2, y + j - 2, 2, 1, Math.abs(j) > 17 ? "#ffffff" : "#b9c4e6"); P(x + i - 3, y + j - 2, "#7f8cb8"); } line(x - 2, y - 22, x - 2, y + 18, "#fff8e8"); R(x + 5, y - 5, 3, 6, WOOD); },
      bowl() { R(x - 3, y - 4, 11, 3, GOLD); R(x - 3, y - 4, 11, 1, tone(GOLD, 0.45)); R(x - 1, y - 1, 7, 2, tone(GOLD, -0.25)); R(x + 1, y + 1, 3, 4, GOLD); R(x - 1, y + 5, 7, 1, GOLD); limb(x + 6, y - 12, x + 3, y - 6, 3, "#5f9f4a", 2); ball(x + 6, y - 13, 3, 2, "#7cc46a"); P(x + 7, y - 14, INK); R(x + 3, y - 11 + (n & 1), 1, 2, "#e5484d"); },
      tablet() { R(x - 4, y - 14, 14, 17, WOOD); R(x - 3, y - 13, 12, 15, "#f0dcae"); for (let j = 0; j < 6; j++) R(x - 1, y - 11 + j * 2, j & 1 ? 6 : 8, 1, "#8a6a58"); R(x + 9, y - 14, 1, 17, WLT); },
      mirror() { ball(x + 1, y - 13, 7, 8, GOLD, (i, j, d) => d > 0.68 ? tone(GOLD, i > 0 ? 0.35 : -0.15) : i + j > 1 ? "#e6f8ff" : "#a9cfe6"); line(x - 1, y - 12, x + 2, y - 17, "#ffffff", 2); R(x, y - 5, 3, 11, GOLD); R(x + 2, y - 5, 1, 11, tone(GOLD, 0.4)); },
      jug() { ball(x + 2, y - 7, 6, 7, GOLD); R(x, y - 18, 5, 6, GOLD); R(x - 2, y - 19, 9, 2, tone(GOLD, 0.4)); R(x - 5, y - 16, 1, 8, GOLD); R(x - 5, y - 17, 4, 1, GOLD); R(x - 3, y - 8, 11, 2, "#5aa9e0"); R(x - 2, y - 6, 9, 1, "#fff8e8"); R(x, y, 5, 1, tone(GOLD, -0.4)); },
      torch() { line(x + 1, y + 10, x + 1, y - 9, WOOD, 3); R(x - 1, y - 12, 7, 4, "#5d4030"); R(x - 1, y - 12, 7, 1, GOLD); const f = n & 1; for (let j = 0; j < 14; j++) { const w = Math.max(1, Math.round(Math.sin((1 - j / 14) * 2.4) * 5)); R(x + 2 - w / 2 + Math.sin(j / 2 + f * 2) * 1.2, y - 13 - j, w + 1, 1, j < 4 ? "#fff3c4" : j < 8 ? "#ffcf5a" : "#ff8a3c"); } },
      globe() { ball(x + 2, y - 10, 8, 8, "#3f62a8", (i, j, d) => d > 0.8 ? (i > 0 ? "#7fa6e0" : "#2a3f78") : Math.abs(i * 0.5 + j) < 1 ? "#ffe27a" : (i * 7 + j * 5 + 90) % 13 === 0 ? "#ffffff" : i > 2 && j < -1 ? "#6f95d6" : "#3f62a8"); R(x, y - 2, 5, 3, GOLD); R(x + 1, y - 19, 3, 1, GOLD); },
      lyre() { for (const d of [-1, 1]) { limb(x + 2 + d * 5, y - 2, x + 2 + d * 7, y - 11, 2, GOLD); limb(x + 2 + d * 7, y - 11, x + 2 + d * 5, y - 19, 2, tone(GOLD, 0.25)); } R(x - 5, y - 18, 16, 2, GOLD); ball(x + 3, y, 7, 4, "#a8693f"); R(x, y - 1, 6, 1, "#5d3a28"); for (const i of [0, 2, 4, 6]) R(x + i, y - 16, 1, 14, "#fff8e8"); },
      hammer() { x += 5; line(x + 1, y + 8, x + 1, y - 14, WOOD, 3); R(x + 3, y - 14, 1, 22, WLT); R(x - 6, y - 22, 16, 9, "#7d8596"); R(x - 6, y - 22, 16, 2, "#c9cfd8"); R(x + 7, y - 22, 3, 9, "#b6bdc9"); R(x - 6, y - 14, 16, 1, "#4a4f60"); R(x - 6, y - 22, 2, 9, "#5d6374"); },
      flame() { ball(x + 2, y - 2, 7, 3, "#b9603c"); R(x - 4, y - 4, 13, 1, "#e08a5a"); for (let j = 0; j < 15; j++) { const w = Math.max(1, Math.round(Math.sin((1 - j / 15) * 2.4) * 6)); R(x + 2 - w / 2 + Math.sin(j / 2 + (n & 1) * 2) * 1.3, y - 5 - j, w + 1, 1, j < 5 ? "#fff3c4" : j < 9 ? "#ffcf5a" : "#ff8a3c"); } },
      smoke() { R(x - 3, y - 4, 11, 3, GOLD); R(x - 1, y - 1, 7, 2, tone(GOLD, -0.3)); for (const i of [-2, 2, 6]) line(x + i, y + 1, x + i + (i - 2) / 2, y + 10, GOLD); for (let j = 0; j < 9; j++) R(x + 1 + Math.sin(j * 0.9 + (n & 1)) * (2 + j * 0.35), y - 7 - j * 2, 3 + (j >> 2), 2, j & 1 ? "#c9a5e0" : "#a98ad0"); },
      yarn() { ball(x + 2, y - 3, 6, 6, "#d5303f", (i, j, d) => d > 0.85 ? "#8a1f30" : (i + j + 20) % 4 === 0 ? "#8a1f30" : (i - j + 20) % 5 === 0 ? "#ff8a80" : "#d5303f"); for (let i = 0; i < 26; i++) P(x - 1 - i * 0.7 + Math.sin(i / 2) * 1.5, y + 2 + i * 0.66, "#d5303f"); },
      club() { for (let j = 0; j < 30; j++) { const w = 3 + (j > 8 ? Math.min(5, (j - 8) * 0.4) : 0); R(x + 1 - w / 2 + j * 0.16, y + 6 - j, w, 1, j % 6 === 2 ? tone(WOOD, -0.4) : WOOD); P(x + 1 + w / 2 + j * 0.16 - 1, y + 6 - j, WLT); } for (const [i, j] of [[1, -8], [6, -14], [2, -18]]) R(x + i, y + j, 2, 2, tone(WOOD, -0.5)); },
      column() { for (let j = -34; j < 9; j++) for (let i = 0; i < 9; i++) R(x + 2 + i, y + j, 1, 1, i === 0 ? "#8f7f92" : i % 3 === 1 ? "#c9b8b4" : i > 6 ? "#ffffff" : "#efe4da"); R(x, y - 37, 13, 3, "#efe4da"); R(x, y - 35, 13, 1, "#a893a0"); R(x + 10, y - 37, 3, 3, "#ffffff"); for (const [i, j] of [[2, 9], [3, 10], [6, 9], [7, 10], [8, 9], [7, 9]]) R(x + i, y + j, 2, 1, "#c9b8b4"); },
      axe() { x += 2; line(x + 1, 0, x + 1, y - 26, WOOD, 3); for (const d of [-1, 1]) for (let i = 0; i < (d > 0 ? 10 : 4); i++) R(x + 2 + d * (i + 1), y - 23 - i * 0.7, 1, 9 + i * 1.4, i > 6 ? "#f2f6fb" : d > 0 ? "#c4cbd8" : "#8a91a3"); },
    }, hx = x; things[l.prop]?.(); x = hx;
    R(x - 1, y - 2, 4, 4, skin); R(x + 2, y - 2, 1, 4, sl); if (!l.prop) { R(x - 1, y - 2, 5, 5, skin); R(x - 1, y + 2, 5, 1, sd); R(x + 3, y - 2, 1, 4, sl); if (l.mane === "snakes") for (const i of [0, 2, 4]) P(x + i - 1, y + 3, "#fff8e8"); }
    if (l.chain && pose === "cast") for (let i = 0; i < 5; i++) R(x - 4 + (i & 1), y + 2 + i * 2, 2, 1, i & 1 ? "#c9cfd8" : "#7f8794");
    if (l.chain) R(x - 4, y - 4, 2, 5, STEEL);
  }
  // a dark edge, so that everybody stands out from any background
  const d = s.g.getImageData(0, 0, SW, SH).data, solid = (a, b) => a >= 0 && b >= 0 && a < SW && b < SH && d[(b * SW + a) * 4 + 3] > 0, edge = [];
  for (let b = 0; b < SH; b++) for (let a = 0; a < SW; a++) if (!solid(a, b) && (solid(a - 1, b) || solid(a + 1, b) || solid(a, b - 1) || solid(a, b + 1))) edge.push([a, b]);
  for (const [a, b] of edge) s.dot(a, b, INK);
  made.set(key, s.c); return s.c;
}
export function look(choice) {      // a saved choice, made safe and complete
  const id = Object.hasOwn(COSTUMES, choice?.costume || "") ? choice.costume : "builder", k = COSTUMES[id], pick = (list, n, d) => list[Number.isInteger(n) && list[n] ? n : d];
  return { ...k, id, skin: pick(SKIN, choice?.skin, k.skin), hair: pick(HAIR, choice?.hair, k.hair), top: pick(COLOUR, choice?.colour, k.colour) };
}
/** doing: walk, work, need, rest, cast or lift. t: seconds. Feet at x, y. dir: 1 looks right. */
export function figure(c, l, doing, t, x, y, dir = 1) {
  const n = doing === "walk" ? Math.floor(t * 7) % 4 : Math.floor(t * (doing === "rest" ? 1.1 : 3.4)) % 2, pose = doing === "rest" && t % 4.3 < 0.16 ? "blink" : doing;
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(dir, 1); c.drawImage(sprite(l, pose, n), -FX, -FY); c.restore();
}
/** A small picture of one person. face: head and shoulders only. */
export function portrait(l, size, face) {
  const w = face ? 34 : 78, k = face ? 5 : 3, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = w * k; c.style.width = c.style.height = size + "px";
  g.imageSmoothingEnabled = false; g.scale(k, k); figure(g, face ? { ...l, prop: "", off: "" } : l, "rest", 0.5, face ? 16 : 34, face ? 63 : 74); return c;
}
