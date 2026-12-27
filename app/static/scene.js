// The opening scene: a temple above the sea at sunset. Daedalus flies past on the wings he made, with Ariadne's red thread behind him.
import { CLOUD, HI, HIGH, INK, SKY, STONE, cloud, cypress, film, noise, ramp, rnd, sheet } from "/pixel.js";

const W = 360, H = 225, SEA0 = 140, SUN = 214;
function sky() {
  const p = sheet(W, H);
  for (let y = 0; y < SEA0; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - SUN) * 0.62, y - SEA0 + 8); p.dot(x, y, ramp(SKY, Math.pow(y / SEA0, 1.25) * 0.86 + Math.max(0, 1 - d / 92) * 0.3, x, y)); }
  for (let i = 0; i < 70; i++) { const x = rnd(i, 1) * W, y = rnd(i, 2) ** 1.6 * 70; if (x < 118 || y < 14) p.dot(x, y, i % 6 ? "#8f7fae" : "#fdeccb"); }      // the words need a calm sky
  for (let y = -17; y < 9; y++) for (let x = -17; x <= 17; x++) if (x * x + y * y <= 302) p.dot(SUN + x, SEA0 - 9 + y, y > 7 ? "#ffedb8" : "#fff8dc");
  for (const [x, y, w, h, s, list] of [[66, 26, 46, 9, 3, HIGH], [150, 66, 46, 8, 7, HIGH], [300, 91, 58, 8, 11, CLOUD], [150, 104, 38, 5, 13, CLOUD], [330, 108, 40, 5, 17, CLOUD], [196, 96, 20, 3, 19, CLOUD]]) cloud(p, x, y, w, h, s, list);
  for (const [x0, x1, h, s, a, b] of [[258, 350, 22, 31, "#7b4470", "#a8586b"], [296, 372, 14, 37, "#5c3868", "#8a4a6c"], [120, 176, 10, 41, "#8a4a6c", "#bd6768"]])
    for (let x = x0; x < x1; x++) { const top = SEA0 - Math.round(h * Math.sin(((x - x0) / (x1 - x0)) * Math.PI) ** 0.8 * (0.45 + noise(x / 11, s, s) * 0.75)); for (let y = top; y < SEA0; y++) p.dot(x, y, noise(x / 3, y / 3, s) + (x < SUN ? 0.12 : -0.12) + (y - top < 2 ? 0.35 : 0) > 0.78 ? b : a); }
  return p.c;
}
function land() {
  const p = sheet(W, H), list = ["#1c1735", "#2c2047", "#46305a", "#6b4262", "#a05f62", "#d98f66"], S = STONE;
  const edge = (y) => 128 + ((y - 122) / (H - 122)) * 34 + noise(y / 9, 3, 5) * 13 + noise(y / 3, 8, 6) * 4 - (y < 128 ? (128 - y) * 2 : 0), top = (x) => 122 + Math.round(noise(x / 17, 2, 9) * 3 - Math.min(4, x / 40));
  const rock = (x, y) => {      // blocks of stone: which one is this, is it a gap, and does the sun reach it
    let a = 1e9, b = 1e9, m = null;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cy = Math.floor(y / 11) + j, cx = Math.floor((x + cy * 7) / 17) + i, px = (cx + 0.15 + rnd(cx, cy, 81) * 0.7) * 17 - cy * 7, py = (cy + 0.15 + rnd(cx, cy, 82) * 0.7) * 11, d = Math.abs(x - px) * 0.62 + Math.abs(y - py); if (d < a) { b = a; a = d; m = [px, py, cx, cy]; } else if (d < b) b = d; }
    return { v: rnd(m[2], m[3], 83), gap: b - a < 1.3, lit: (x - m[0]) * 0.62 - (y - m[1]) > 2.5 };
  };
  for (let y = 118; y < H; y++) { const e = edge(y); for (let x = 0; x < e; x++) if (y >= top(x)) { const near = Math.max(0, 1 - (e - x) / 80), q = rock(x, y); p.dot(x, y, ramp(list, 0.1 + near * 0.42 + (q.v - 0.5) * 0.34 + (q.lit ? 0.16 + near * 0.3 : 0) - (q.gap ? 0.3 : 0) - (y - 122) / 420 + (x > e - 2 ? 0.3 : 0), x, y)); } }
  for (let x = 0; x < 140; x++) { const y = top(x), n = 2 + rnd(x, 4) * 3; if (x >= edge(y + 3)) continue; if (rnd(x, 5) > 0.5) p.dot(x, y - 1, "#8f8a4e"); for (let k = 0; k < n; k++) p.dot(x, y + k, k === 0 ? (x > 96 ? "#c9a552" : "#7d7f49") : k === 1 ? "#55603f" : "#37433a"); }
  // the temple
  const T = p.box, x0 = 20, y0 = top(60) - 1, b = y0 - 7;
  for (let i = 0; i < 3; i++) { T(x0 - 3 + i * 2, y0 - 3 * i, 92 - i * 4, 3, S.md); T(x0 - 3 + i * 2, y0 - 3 * i, 92 - i * 4, 1, S.lt); T(x0 + 86 - i * 2, y0 - 3 * i, 3, 3, S.hi); }
  T(x0 + 6, b - 39, 74, 39, S.dk); T(x0 + 30, b - 33, 26, 33, "#2c2047"); T(x0 + 33, b - 30, 20, 30, "#7a3f55"); T(x0 + 36, b - 26, 14, 26, "#c96a50"); T(x0 + 39, b - 20, 8, 20, "#f7a95a");
  for (let i = 0; i < 6; i++) { const x = x0 + 4 + i * 14; T(x, b - 36, 7, 34, S.md); T(x, b - 36, 1, 34, S.sh); T(x + 2, b - 36, 1, 34, S.sh); T(x + 3, b - 36, 2, 34, S.lt); T(x + 5, b - 36, 2, 34, S.hi); T(x - 1, b - 2, 9, 2, S.md); T(x + 6, b - 2, 2, 2, S.hi); T(x - 1, b - 39, 9, 2, S.lt); T(x, b - 37, 7, 1, S.sh); T(x + 6, b - 39, 2, 2, S.hi); }
  T(x0, b - 46, 86, 7, S.md); T(x0, b - 46, 86, 1, S.lt); T(x0, b - 40, 86, 1, S.sh); for (let i = 0; i < 14; i++) { T(x0 + 3 + i * 6, b - 44, 2, 3, S.sh); T(x0 + 5 + i * 6, b - 44, 1, 3, S.lt); } T(x0 + 83, b - 46, 3, 7, S.hi);
  for (let i = 0; i < 17; i++) { const l = x0 - 3 + Math.round(i * 2.7), r = x0 + 89 - Math.round(i * 2.7), y = b - 47 - i; T(l, y, r - l, 1, S.md); T(l, y, 4, 1, S.lt); T(r - 5, y, 5, 1, S.hi); if (i > 2 && i < 13) T(l + 9, y, r - l - 18, 1, S.sh); }
  T(x0 + 40, b - 57, 6, 6, "#e0a24e"); T(x0 + 42, b - 57, 4, 3, "#ffe08a"); T(x0 + 41, b - 68, 4, 4, "#e0a24e"); T(x0 + 43, b - 68, 2, 3, "#ffe9a8"); T(x0 - 4, b - 50, 3, 3, S.md); T(x0 + 87, b - 50, 3, 3, S.hi);
  cypress(p, 8, top(8) + 2, 66, 6, 51); cypress(p, 114, top(114) + 2, 48, 5, 53); cypress(p, 124, top(120) + 3, 30, 4, 57); cypress(p, -1, top(1) + 3, 46, 6, 59);
  const dim = ["#100e22", "#17142d", "#231c3b", "#3a2a4c"];
  for (let x = 0; x < W; x++) { const y = H - 10 - Math.round(Math.max(0, 1 - x / 250) * 20 + noise(x / 19, 6, 71) * 7); for (let j = y; j < H; j++) p.dot(x, j, ramp(dim, 0.85 - (j - y) / 16 + (noise(x / 3, j / 3, 72) - 0.5) * 0.5, x, j)); if (rnd(x, 7) > 0.45) { const h = 2 + (rnd(x, 8) * 5 | 0); for (let k = 1; k <= h; k++) p.dot(x + (k > 2 ? (rnd(x, 9) > 0.5 ? 1 : -1) : 0), y - k, k === h && x > 70 ? "#6b4262" : "#17142d"); } }
  return p.c;
}
const rgb = (h) => 0xff000000 | (parseInt(h.slice(5, 7), 16) << 16) | (parseInt(h.slice(3, 5), 16) << 8) | parseInt(h.slice(1, 3), 16);
const DEEP = ["#f0a062", "#b9626a", "#74406f", "#46305f", "#2b2450", "#1d1a3c"], C = Object.fromEntries([...DEEP, HI, "#fbc873", "#e98a5a", "#d8806a", "#6b4a7c"].map((h) => [h, rgb(h)]));
function sea(g, img, f) {
  const d = new Uint32Array(img.data.buffer);
  for (let y = SEA0; y < H; y++) {
    const v = y - SEA0, t = Math.sqrt(v / (H - SEA0)), wide = 5 + v * 0.42, long = 5 + ((v / 11) | 0) * 2, push = rnd(y, 3) * 40 + Math.sin(f * 0.12 + y * 1.7) * 1.4, tick = ((f / 9 + rnd(y, 1) * 9) | 0) % 5; let was = NaN, k = 0;
    for (let x = 100; x < W; x++) {
      const part = Math.floor(x / long + push), far = Math.abs(x - SUN); if (part !== was) { was = part; k = rnd(part, y, 61 + tick); }
      d[v * W + x] = C[far < wide * (0.35 + k * 0.9) && k > 0.34 ? (k > 0.72 ? HI : k > 0.5 ? "#fbc873" : "#e98a5a") : k > 0.93 ? (t < 0.5 ? "#d8806a" : "#6b4a7c") : k < 0.06 && v > 14 ? "#1d1a3c" : ramp(DEEP, t * 1.02 - Math.max(0, 1 - far / 150) * 0.12, x, y)];
    }
  }
  g.putImageData(img, 0, SEA0); g.fillStyle = "#ffe9ae"; g.fillRect(SUN - 26, SEA0, 52, 1);
}
function boat(g, f) {
  const x = 300 + Math.round(Math.sin(f * 0.006) * 14), y = 163 + (Math.sin(f * 0.05) > 0 ? 1 : 0), r = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(x + a, y + b, w, h); };
  for (let i = 0; i < 6; i++) r(-12 + i * 4 + (((f >> 4) + i) & 1), 6 + (i % 3), 5, 1, i & 1 ? "#2b2450" : "#8a4a6c");
  for (const q of [[-13, -1, 28, 1, "#d98f66"], [-12, 0, 26, 2, "#6b3345"], [-10, 2, 22, 2, "#46213a"], [-7, 4, 16, 1, "#2c1730"], [-15, -5, 2, 5, "#6b3345"], [-14, -7, 3, 2, "#d98f66"], [14, -4, 2, 4, "#6b3345"], [0, -27, 1, 26, "#46213a"], [-10, -26, 21, 1, "#46213a"]]) r(...q);
  for (let i = 0; i < 18; i++) { const b = Math.round(Math.sin((i / 17) * Math.PI) * 3), red = i > 6 && i < 11; r(-9 + b, -25 + i, 19, 1, red ? "#c2414b" : "#f2c58c"); r(6 + b, -25 + i, 4, 1, red ? "#e8705a" : "#ffedbf"); r(-9 + b, -25 + i, 3, 1, red ? "#8f2f45" : "#cf9276"); }
  for (let i = 0; i < 4; i++) r(-6 + i * 5, 0, 1, 1, "#ffdf95");
}
const WING = [[[2, -1], [4, -3], [7, -6], [10, -9], [13, -11], [17, -13], [22, -13]], [[2, -1], [5, -2], [8, -3], [11, -4], [14, -5], [19, -4], [24, -1]], [[2, 0], [4, 2], [7, 4], [10, 6], [12, 8], [14, 10], [15, 13]]];
const MAN = ["....hhhh......", "...hhhhhh.....", "...uuuuuuu....", "...hhsssss....", "...hhsskss....", "...bbsssss....", "....bbbbbs....", "....bbbbb.....", "...ttttttl....", "..atttttttaa..", "..a.tttttl.aas", ".aa.ttttll....", ".s..ggggg.....", "....tttttl....", "....ttttttl...", "....ttttttl...", "....aa..aaa...", "....aa...aa...", "...aa.....aa..", "...kk.....kkk.", "..kk.......kk."];
const DYE = { h: "#4a2b2f", b: "#5b3532", u: "#3f8fa0", s: "#f0b68c", k: "#3a2349", t: "#e9d3b0", l: "#fff6dc", a: "#d99a78", g: "#a8643c" };
/** How high Daedalus flies at x. He glides down past the sun, clear of the words on the right: sooner in a narrow window. */
export const flight = (x, tall, narrow) => { const k = Math.max(0, Math.min(1, (x - (narrow ? 50 : 112)) / 80)); return tall ? 92 : 62 + 58 * k * k * (3 - 2 * k); };
function flyer(g, f, tall, narrow) {
  const x = Math.round(((f * 0.45) % (W + 90)) - 40), sway = (n) => Math.sin(n * 0.042) * (tall ? 7 : 5), high = (at, n) => flight(at, tall, narrow) + sway(n), y = Math.round(high(x, f)), k = [0, 1, 2, 1][((f / 5) | 0) % 4], P = (a, b, col) => { g.fillStyle = col; g.fillRect(x + a, y + b, 1, 1); };
  for (let i = 0; i < 150 && x - 9 - i >= 0; i++) P(-9 - i, Math.round(4 + high(x - 9 - i, f - i / 0.45) - high(x, f) + Math.sin(i * 0.11 - f * 0.07) * Math.min(4, i * 0.05)), i % 9 === 8 && i > 60 ? "#8a2f45" : "#e5484d");
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const [a, b] = WING[k][i], [c, d] = WING[k][i + 1], len = Math.round((k === 2 ? 7 : 9) * (1 - Math.abs(i / 6 - 0.35) * 0.7));
    for (let q = a; q <= c; q++) for (let l = 0, yy = Math.round(b + ((d - b) * (q - a)) / (c - a)); l < len; l++) if (l <= len - 3 || q % 3) P(s * (q + 3) - (l >> 2), yy + l - 1, l === 0 ? "#e0a24e" : l < 3 ? (s > 0 ? "#fff6dc" : "#f2d5ae") : q % 3 === 1 ? "#a8728a" : s > 0 ? "#f7dcb0" : "#d6a596");
  }
  MAN.forEach((row, j) => [...row].forEach((q, i) => DYE[q] && P(i - 6, j - 9, DYE[q])));
}
export function opening(canvas) {
  canvas.width = W; canvas.height = H; const g = canvas.getContext("2d", { willReadFrequently: true }), back = sky(), front = land(), img = g.createImageData(W, H - SEA0);
  film(canvas, (f) => {
    g.drawImage(back, 0, 0);
    for (let i = 0; i < 4; i++) { const x = 196 + i * 8 - ((f * 0.07) % 50 | 0), y = 106 + ((i * 4) % 9) + (i & 1) * 5, u = ((f / 8 + i) | 0) % 2; g.fillStyle = INK; g.fillRect(x, y, 1, 1); for (const a of [-2, -1, 1, 2]) g.fillRect(x + a, y - u, 1, 1); }
    sea(g, img, f); boat(g, f); flyer(g, f, canvas.clientWidth < canvas.clientHeight, canvas.clientWidth < 1300); g.drawImage(front, 0, 0);
    const h = 9 + ((f >> 2) % 3); g.fillStyle = "#fff1b8"; g.fillRect(62, 105 - h + 5, 2, h);
  });
}
