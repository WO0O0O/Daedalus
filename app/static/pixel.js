// The brushes for every pixel picture in the app. All of it is drawn by code; nothing is loaded.
export const HI = "#fff3c4", INK = "#231a35";
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
/** The same "random" number every time for the same place, so that a picture never changes between visits. */
export const rnd = (x, y = 0, s = 1) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 982451653); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), f = (t) => t * t * (3 - 2 * t), l = (p, q, t) => p + (q - p) * f(t); return l(l(rnd(a, b, s), rnd(a + 1, b, s), x - a), l(rnd(a, b + 1, s), rnd(a + 1, b + 1, s), x - a), y - b); };
/** A colour between the steps of a ramp, mixed with a chequer pattern as on an old computer. */
export const ramp = (list, t, x, y) => { t = Math.max(0, Math.min(0.9999, t)) * (list.length - 1); const i = t | 0; return list[i + (t - i > bay(x, y) ? 1 : 0)]; };
/** Lighter (k above 0, towards warm light) or darker (below 0, towards purple shadow). */
export const tone = (h, k) => { const to = k > 0 ? [255, 236, 190] : [42, 26, 66], n = Math.abs(k); return "#" + [1, 3, 5].map((i, j) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - n) + to[j] * n).toString(16).padStart(2, "0")).join(""); };
export function sheet(w, h) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  const box = (x, y, w_, h_, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w_ | 0, h_ | 0); };
  return { c, g, box, dot: (x, y, col) => box(x, y, 1, 1, col) };
}
/** Calls draw(frame) about 14 times a second while the canvas is on the page and in sight. Once only, for less motion. */
export function film(canvas, draw) {
  const still = matchMedia("(prefers-reduced-motion:reduce)"); let f = 330, last = 0, was = false;
  draw(f);
  const step = (ms) => {
    if (canvas.isConnected) was = true; else if (was) return;      // the page has moved on
    if (ms - last > 70 && !document.hidden && !still.matches) { last = ms; draw(++f); }
    requestAnimationFrame(step);
  };
  if (!still.matches) requestAnimationFrame(step);
}
export const SKY = ["#1b1838", "#2a2150", "#472a63", "#74386d", "#a84a6c", "#d56a5f", "#ef9458", "#f9bf6b", "#fde2a0"];
export const CLOUD = ["#8a3f6c", "#bd5667", "#e47f5b", "#f9b868", "#ffe09a"], HIGH = ["#3a2759", "#5a3167", "#8a3f6c", "#c25a66", "#f0905a"];
export function cloud(p, cx, cy, w, h, s, list) {      // a long flat bank, lit from below
  for (let x = -w; x <= w; x++) {
    const e = 1 - (x / w) ** 2, top = Math.round(h * e * (0.35 + noise((x + w) / 7, s, s) * 0.95)), low = Math.round(2 * e + noise((x + w) / 5, s + 9, s) * 1.6);
    for (let y = -top; y <= low; y++) { const v = (y + top) / (top + low + 1) + (noise((x + w) / 6, y / 3, s) - 0.5) * 0.35; p.dot(cx + x, cy + y, list[Math.max(0, Math.min(list.length - 1, Math.floor(v * list.length)))]); }
  }
}
export function cypress(p, x, y, h, w, s) {
  const list = ["#141a2c", "#1d2a35", "#2d413d", "#4d5f43", "#93894e", "#dba558"];
  for (let j = 0; j < h; j++) { const u = j / h, r = w * Math.sin(Math.min(1, u * 1.12) * Math.PI * 0.86 + 0.12) * (0.86 + rnd(j >> 1, s) * 0.3); for (let i = -Math.ceil(r); i <= r; i++) p.dot(x + i, y - h + j, ramp(list, 0.3 + (i / r) * 0.33 + (noise((x + i) / 2, (j + i * 0.6) / 3, s) - 0.5) * 0.75, x + i, j)); }
  p.box(x - 1, y - 2, 2, 4, "#2c2047");
}
export const STONE = { hi: "#ffe6b0", lt: "#f2bf8a", md: "#c98a78", sh: "#855a74", dk: "#4d3760" };
