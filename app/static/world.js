// Your team as small paper figures, drawn by code. They only show what is true: see STATE_WORDS.
// A figure stands with its feet at 0,0 and is about 78 high. Nothing here is loaded from anywhere.
export const SKIN = ["#f6d7bd", "#e3b48c", "#c68b5e", "#99633f", "#6a4229", "#9cc07f"];
export const HAIR = ["#1f1a1a", "#4a3022", "#8a5a34", "#b5532b", "#dcb865", "#c9c9c9", "#5b7fa6"];
export const COLOUR = ["#3f6b46", "#2f6f8f", "#a63d3a", "#5a4b8a", "#c9812f", "#34476b", "#8b6b4a", "#c26a86", "#e8e0d0", "#59636e"];
// body: tunic, robe, suit, robot. cut: how the hair falls. size: 1 is an ordinary person.
export const COSTUMES = {
  builder: { world: "myth", name: "Master builder", body: "tunic", hat: "band", beard: 1, prop: "compass", colour: 8, trim: "#2f6f8f", hair: 1, skin: 1, apron: "#a9794f" },
  wisdom: { world: "myth", name: "Goddess of wisdom", body: "robe", hat: "crest", cut: "long", prop: "shield", colour: 8, trim: "#d2a23c", hair: 1, skin: 1 },
  messenger: { world: "myth", name: "Winged messenger", body: "tunic", hat: "wings", prop: "scroll", colour: 1, trim: "#e6c15a", hair: 4, skin: 0, cape: "#24566f" },
  sea: { world: "myth", name: "God of the sea", body: "robe", hat: "crown", beard: 2, prop: "trident", colour: 5, trim: "#7fc3c9", hair: 5, skin: 2 },
  hunter: { world: "myth", name: "Huntress", body: "tunic", hat: "wreath", cut: "bun", prop: "bow", colour: 0, trim: "#e6c15a", hair: 2, skin: 3 },
  hero: { world: "myth", name: "Lion hero", body: "tunic", hat: "lion", prop: "club", colour: 6, trim: "#6a4a2c", hair: 1, skin: 2, cape: "#c08a3e" },
  poet: { world: "myth", name: "God of music", body: "robe", hat: "wreath", cut: "long", prop: "lyre", colour: 4, trim: "#fff1c4", hair: 4, skin: 1 },
  gorgon: { world: "myth", name: "Snake-haired one", body: "robe", hat: "snakes", prop: "scroll", colour: 3, trim: "#8fbf6a", hair: 0, skin: 5 },
  mage: { world: "quest", name: "Old wizard", body: "robe", hat: "point", beard: 3, prop: "staff", colour: 9, trim: "#c9ccd2", hair: 5, skin: 0 },
  warden: { world: "quest", name: "Gate warden", body: "tunic", hat: "hood", beard: 1, prop: "sword", colour: 0, trim: "#8a6a3a", hair: 0, skin: 1, cape: "#2f4d37" },
  archer: { world: "quest", name: "Forest archer", body: "tunic", hat: "circlet", cut: "long", ears: 1, prop: "bow", colour: 1, trim: "#c9ccd2", hair: 4, skin: 0, cape: "#5d7f78" },
  smith: { world: "quest", name: "Mountain smith", body: "tunic", hat: "iron", beard: 3, prop: "axe", colour: 2, trim: "#b98a4b", hair: 3, skin: 1, size: 0.82 },
  small: { world: "quest", name: "Little traveller", body: "tunic", cut: "curls", prop: "lantern", colour: 4, trim: "#5b4632", hair: 2, skin: 1, size: 0.74, apron: "#4f7a4a" },
  queen: { world: "quest", name: "Shield queen", body: "robe", hat: "crown", cut: "long", prop: "sword", colour: 8, trim: "#d2a23c", hair: 3, skin: 0, cape: "#7a2f3a" },
  engineer: { world: "space", name: "Engineer", body: "suit", hat: "helmet", prop: "spanner", colour: 4, trim: "#f2f2f2", hair: 0, skin: 3 },
  captain: { world: "space", name: "Captain", body: "suit", hat: "cap", prop: "tablet", colour: 5, trim: "#e6c15a", hair: 1, skin: 2 },
  medic: { world: "space", name: "Medic", body: "suit", cut: "bun", prop: "tablet", colour: 8, trim: "#4fa08b", hair: 3, skin: 0 },
  robot: { world: "space", name: "Robot", body: "robot", hat: "aerial", prop: "spanner", colour: 1, trim: "#e2774f", hair: 0, skin: 0 },
  visitor: { world: "space", name: "Visitor", body: "suit", hat: "stalks", prop: "orb", colour: 3, trim: "#9cc07f", hair: 0, skin: 5, bald: 1, size: 0.9 },
  pilot: { world: "space", name: "Pilot", body: "suit", hat: "goggles", cut: "curls", prop: "tablet", colour: 6, trim: "#e8e0d0", hair: 0, skin: 4 },
};
export const WORLDS = { myth: "Greek myths", quest: "Fantasy quest", space: "Space crew" };
export const STATE_WORDS = { work: "Working", need: "Needs you", rest: "Free" };

export const shade = (h, k) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))).toString(16).padStart(2, "0")).join("");
const TAU = Math.PI * 2;

// ---- paper: each shape has a soft edge below it, as if it were cut out and laid on top
export function pen(c) {
  const cut = (fill, d, lift = 1.5) => {
    if (lift) { c.save(); c.translate(lift * 0.7, lift); c.fillStyle = "rgba(50,34,20,.2)"; c.beginPath(); d(); c.fill(); c.restore(); }
    c.fillStyle = fill; c.beginPath(); d(); c.fill();
  };
  const line = (col, w, d) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); d(); c.stroke(); };
  const oval = (fill, x, y, rx, ry = rx, a = 0, lift) => cut(fill, () => c.ellipse(x, y, rx, ry, a, 0, TAU), lift);
  const poly = (fill, pts, lift) => cut(fill, () => { pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }, lift);
  const box = (fill, x, y, w, h, r = 2, lift) => cut(fill, () => c.roundRect(x, y, w, h, r), lift);
  return { c, cut, line, oval, poly, box };
}

const PROPS = {
  scroll: (p) => { p.box("#efe0bd", -3, -5, 15, 9); p.line("#8b7348", 1, () => { p.c.moveTo(1, -2); p.c.lineTo(9, -2); p.c.moveTo(1, 1); p.c.lineTo(7, 1); }); },
  compass: (p) => { p.line("#b98a4b", 2.4, () => { p.c.moveTo(2, -10); p.c.lineTo(-4, 9); p.c.moveTo(2, -10); p.c.lineTo(9, 8); }); p.oval("#e6c15a", 2, -11, 2.6); },
  shield: (p) => { p.oval("#d2a23c", 3, 0, 11); p.oval("#a97c26", 3, 0, 7.5, 7.5, 0, 0); p.oval("#e8cd80", 3, 0, 3, 3, 0, 0); },
  trident: (p) => { p.box("#c9a04a", -1.4, -36, 2.8, 56, 1.4); p.line("#c9a04a", 2.6, () => { p.c.moveTo(-7, -46); p.c.lineTo(-7, -38); p.c.quadraticCurveTo(0, -31, 7, -38); p.c.lineTo(7, -46); p.c.moveTo(0, -48); p.c.lineTo(0, -34); }); },
  bow: (p) => { p.line("#8a5a34", 2.8, () => { p.c.moveTo(1, -21); p.c.quadraticCurveTo(15, 0, 1, 21); }); p.line("#efe0bd", 0.9, () => { p.c.moveTo(1, -21); p.c.lineTo(1, 21); }); },
  club: (p) => p.poly("#7a5130", [[-2, 6], [2, 6], [7, -24], [1, -29], [-5, -24]]),
  lyre: (p) => { p.line("#d2a23c", 2.8, () => { p.c.moveTo(-4, -13); p.c.quadraticCurveTo(-7, 4, 3, 5); p.c.quadraticCurveTo(13, 4, 10, -13); p.c.moveTo(-6, -10); p.c.lineTo(12, -10); }); p.line("#fff1c4", 0.8, () => { for (const x of [0, 3, 6]) { p.c.moveTo(x, -10); p.c.lineTo(x, 4); } }); },
  staff: (p) => { p.box("#7a5130", -1.7, -40, 3.4, 60, 1.7); p.line("#7a5130", 3, () => { p.c.moveTo(0, -39); p.c.quadraticCurveTo(-7, -46, 0, -52); p.c.quadraticCurveTo(7, -51, 5, -45); }); p.oval("#bfe3ea", 1, -46, 3.2); },
  sword: (p) => { p.poly("#cfd6db", [[-2, -5], [2, -5], [2, -32], [0, -37], [-2, -32]]); p.box("#d2a23c", -6, -6, 12, 2.8, 1.4); p.box("#6a4a2c", -1.5, -3.5, 3, 8, 1.5); },
  axe: (p) => { p.box("#7a5130", -1.6, -30, 3.2, 46, 1.6); p.cut("#aeb8bf", () => { p.c.moveTo(1, -30); p.c.quadraticCurveTo(13, -33, 14, -21); p.c.quadraticCurveTo(12, -11, 1, -17); }); },
  lantern: (p) => { p.line("#5b4632", 1.6, () => p.c.arc(2, 2, 4, Math.PI, 0)); p.box("#5b4632", -4, 2, 12, 14, 3); p.box("#ffd97a", -1.6, 5, 7.2, 8, 2, 0); },
  spanner: (p) => { p.box("#b9c2c9", -1.7, -19, 3.4, 26, 1.7); p.line("#b9c2c9", 3.2, () => p.c.arc(0, -22, 4.4, 0.9, Math.PI - 0.9, true)); },
  tablet: (p) => { p.box("#2c3440", -4, -9, 16, 13); p.box("#7fd3e6", -2, -7, 12, 9, 1, 0); },
  orb: (p) => { p.oval("#b59be0", 3, -4, 6); p.oval("#e6dbff", 1, -6, 2, 2, 0, 0); },
};

const HATS = {
  band: (p, l) => p.line(l.trim, 3, () => { p.c.moveTo(-12, -5); p.c.quadraticCurveTo(0, -11, 12, -5); }),
  crest: (p, l) => { p.cut("#a63d3a", () => { p.c.moveTo(-15, 2); p.c.quadraticCurveTo(-22, -26, 4, -25); p.c.quadraticCurveTo(12, -23, 9, -15); p.c.lineTo(-10, -8); }); p.cut(l.trim, () => { p.c.moveTo(-13, 4); p.c.quadraticCurveTo(-14, -18, 1, -18); p.c.quadraticCurveTo(13, -17, 13, -4); p.c.quadraticCurveTo(2, -9, -6, -2); p.c.lineTo(-7, 5); }); },
  wings: (p, l) => { p.cut(l.trim, () => { p.c.moveTo(-13, -5); p.c.quadraticCurveTo(-10, -18, 1, -18); p.c.quadraticCurveTo(12, -17, 13, -5); }); p.oval(l.trim, 0, -5, 16, 2.6); p.cut("#fbf7ee", () => { p.c.moveTo(-9, -9); p.c.quadraticCurveTo(-26, -13, -23, -26); p.c.quadraticCurveTo(-12, -24, -5, -13); }); },
  crown: (p) => { p.poly("#e6c15a", [[-11, -7], [-13, -19], [-6, -13], [0, -21], [6, -13], [13, -19], [11, -7]]); p.oval("#a63d3a", 0, -11, 1.7, 1.7, 0, 0); },
  wreath: (p) => { for (let i = 0; i < 8; i++) p.oval(i % 2 ? "#5f8f4a" : "#7dab5c", -11 + i * 3.2, -7 - Math.sin((i / 7) * Math.PI) * 4, 3.1, 1.8, -0.7 + i * 0.2, 0.8); },
  lion: (p) => {
    p.cut("#9a6428", () => { p.c.moveTo(-12, 13); p.c.quadraticCurveTo(-22, 2, -17, -13); p.c.quadraticCurveTo(-8, -27, 6, -23); p.c.quadraticCurveTo(17, -19, 15, -8); p.c.quadraticCurveTo(3, -12, -6, -3); p.c.quadraticCurveTo(-9, 5, -6, 13); });
    p.oval("#d09a48", -9, -20, 4); p.oval("#d09a48", 7, -22, 4);
    p.cut("#d9a856", () => { p.c.moveTo(-9, -8); p.c.quadraticCurveTo(-8, -20, 3, -20); p.c.quadraticCurveTo(16, -19, 17, -9); p.c.quadraticCurveTo(4, -12, -9, -8); });
    p.oval("#3a2618", 3, -14.5, 1.3, 1.3, 0, 0); p.oval("#3a2618", 9.5, -14, 1.3, 1.3, 0, 0); p.oval("#3a2618", 15, -11, 1.8, 1.4, 0, 0);
  },
  snakes: (p, l) => { for (const [x, y, e, f] of [[-9, -4, -21, -10], [-7, -9, -17, -23], [-1, -12, -4, -28], [5, -11, 10, -26], [9, -7, 20, -16]]) { p.line("#5f8f4a", 4, () => { p.c.moveTo(x, y); p.c.quadraticCurveTo((x + e) / 2 + 5, (y + f) / 2, e, f); }); p.oval(l.trim, e, f, 3.3, 2.7); p.oval("#20301a", e + 1, f - 0.6, 0.8, 0.8, 0, 0); } },
  point: (p, l) => { p.cut(l.top, () => { p.c.moveTo(-12, -6); p.c.quadraticCurveTo(-7, -24, -10, -40); p.c.quadraticCurveTo(4, -30, 12, -6); }); p.oval(shade(l.top, 0.82), 0, -6, 20, 4.2); p.line(l.trim, 2, () => { p.c.moveTo(-10, -11); p.c.quadraticCurveTo(0, -8, 10, -11); }); },
  hood: (p, l) => p.cut(l.cape || l.top, () => { p.c.moveTo(-15, 11); p.c.quadraticCurveTo(-19, -18, 0, -19); p.c.quadraticCurveTo(14, -18, 13, -6); p.c.quadraticCurveTo(2, -13, -6, -3); p.c.lineTo(-7, 11); }),
  circlet: (p, l) => { p.line(l.trim, 2, () => { p.c.moveTo(-12, -4); p.c.quadraticCurveTo(0, -10, 12, -5); }); p.oval("#7fc3c9", 4, -8, 1.8, 1.8, 0, 0); },
  iron: (p, l) => { p.cut("#8f9ba3", () => { p.c.moveTo(-13, -3); p.c.quadraticCurveTo(-12, -20, 1, -21); p.c.quadraticCurveTo(13, -19, 13, -4); }); p.box(l.trim, -14, -7, 28, 4, 2); p.box(l.trim, 4, -5, 3, 7, 1.2); },
  helmet: (p, l) => { p.box(l.trim, -18, -4, 5, 9, 2); p.c.save(); p.c.globalAlpha *= 0.25; p.oval("#bfe9f5", 0, -1, 17, 17, 0, 0); p.c.restore(); p.line("#e4e9ed", 2.8, () => p.c.arc(0, -1, 17, 0, TAU)); p.line("rgba(255,255,255,.75)", 2, () => p.c.arc(0, -1, 13.5, -1.3, -0.5)); },
  cap: (p, l) => { p.cut(l.top, () => { p.c.moveTo(-13, -6); p.c.quadraticCurveTo(-15, -18, 0, -18); p.c.quadraticCurveTo(15, -18, 13, -7); }); p.box(l.trim, -13, -9, 26, 3.4, 1); p.oval("#20242c", 10, -5, 8, 2.2, 0.1); },
  goggles: (p, l) => { p.line("#4a3a2c", 3, () => { p.c.moveTo(-13, -5); p.c.quadraticCurveTo(0, -12, 12, -7); }); p.oval(l.trim, 0, -10, 4.6); p.oval("#7fd3e6", 0, -10, 2.9, 2.9, 0, 0); p.oval(l.trim, 9, -8.5, 4.2); p.oval("#7fd3e6", 9, -8.5, 2.6, 2.6, 0, 0); },
  aerial: (p, l) => { p.line("#8f9ba3", 2, () => { p.c.moveTo(0, -11); p.c.lineTo(0, -21); }); p.oval(l.trim, 0, -23, 3.4); },
  stalks: (p, l) => { for (const [x, e] of [[-5, -10], [6, 11]]) { p.line(l.skin, 2.4, () => { p.c.moveTo(x, -10); p.c.quadraticCurveTo(x, -20, e, -23); }); p.oval(l.trim, e, -24, 3.4); } },
};

export function look(choice) {      // a saved choice, made safe and complete
  const k = COSTUMES[choice?.costume] || COSTUMES.builder, pick = (list, n, d) => list[Number.isInteger(n) && list[n] ? n : d];
  return { ...k, skin: pick(SKIN, choice?.skin, k.skin), hair: pick(HAIR, choice?.hair, k.hair), top: pick(COLOUR, choice?.colour, k.colour) };
}

/** doing: walk, work, need or rest. t: seconds. */
export function figure(c, l, doing, t) {
  const p = pen(c), walk = doing === "walk", s = walk ? Math.sin(t * 7.5) : 0, up = walk ? Math.abs(Math.cos(t * 7.5)) * 2 : Math.sin(t * 1.8) * 0.6;
  const robot = l.body === "robot", robe = l.body === "robe", legs = robot ? "#7d8890" : l.body === "suit" ? shade(l.top, 0.84) : robe ? l.skin : "#5b4a3c", metal = "#c3ccd2";
  c.save(); c.scale(l.size || 1, l.size || 1); c.translate(0, -up);
  if (l.cape) p.cut(l.cape, () => { c.moveTo(-9, -45); c.quadraticCurveTo(-21 - s * 2, -24, -18 - s * 4, -7); c.quadraticCurveTo(-4, -3, 9, -8); c.lineTo(9, -45); });
  for (const f of [-1, 1]) {
    const k = f * s * 7;
    p.poly(f < 0 ? shade(legs, 0.82) : legs, [[f * 5 - 4.4, -21], [f * 5 + 4.4, -21], [f * 5 + 3.8 + k, up - 2], [f * 5 - 3.8 + k, up - 2]], 1);
    p.box(robot ? "#59636e" : "#3a2c22", f * 5 - 4.6 + k, up - 5, 12, 5.4, 2.7, 1);
  }
  const arm = (f, a, front) => {
    c.save(); c.translate(f * 10, -42); c.rotate(a);
    p.box(robot ? metal : front ? l.top : shade(l.top, 0.82), -3.8, -3, 7.6, 18, 3.8);
    p.oval(robot ? "#8f9ba3" : l.skin, 0, 17, 4.1);
    if (front) { c.translate(0, 17); c.rotate(-a); if (doing !== "work" || !["staff", "trident", "bow", "axe", "sword", "club"].includes(l.prop)) PROPS[l.prop]?.(p); }
    c.restore();
  };
  arm(-1, doing === "need" ? 2.8 + Math.sin(t * 6) * 0.22 : 0.14 + s * 0.55, false);
  const sway = s * 1.4;
  if (robe) p.cut(l.top, () => { c.moveTo(-10, -46); c.quadraticCurveTo(0, -49, 10, -46); c.lineTo(15 + sway, -6); c.quadraticCurveTo(0, -2, -15 + sway, -6); });
  else if (robot) p.box(metal, -12.5, -46, 25, 27, 6);
  else p.cut(l.top, () => { c.moveTo(-10, -46); c.quadraticCurveTo(0, -49, 10, -46); c.lineTo(l.body === "suit" ? 10.5 : 13 + sway, -17); c.lineTo(l.body === "suit" ? -10.5 : -13 + sway, -17); });
  if (l.apron) p.box(l.apron, -7.5, -40, 15, 20, 3, 0.8);
  if (robot) { p.box(l.top, -7.5, -41, 15, 10, 2, 0); p.oval(l.trim, -3, -25, 2, 2, 0, 0); p.oval("#e6c15a", 4, -25, 2, 2, 0, 0); }
  else if (l.body === "suit") { p.box(l.trim, -10.5, -29, 21, 3, 1, 0); p.box(l.trim, 2, -42, 5, 4, 1, 0); p.line(shade(l.top, 0.72), 1.2, () => { c.moveTo(0, -46); c.lineTo(0, -30); }); }
  else { p.box(l.trim, robe ? -12 : -11.4, -30, robe ? 24 : 22.8, 3.8, 1.5, 0.8); p.line(shade(l.top, 0.74), 1.2, () => { c.moveTo(-5, -25); c.lineTo(-6 + sway, -12); c.moveTo(4, -25); c.lineTo(5 + sway, -13); }); }
  arm(1, doing === "work" ? -1.15 + Math.sin(t * 9) * 0.16 : -0.12 - s * 0.55, true);
  // ---- head
  c.translate(0, -58); if (doing === "rest") c.rotate(Math.sin(t * 0.9) * 0.04);
  if (robot) { p.box(metal, -13, -12, 26, 23, 7); p.box("#26303a", -8, -6, 19, 10, 5, 0); p.oval("#8fe6f2", -1, -1, 2.1, 2.1, 0, 0); p.oval("#8fe6f2", 6.5, -1, 2.1, 2.1, 0, 0); }
  else {
    if (!l.bald && l.cut === "long") p.cut(l.hair, () => { c.moveTo(-13, -4); c.quadraticCurveTo(-18, 14, -13, 22); c.quadraticCurveTo(-3, 25, 3, 18); c.lineTo(4, -4); });
    if (!l.bald && l.cut === "bun") p.oval(l.hair, -11, -11, 6.5);
    if (!l.bald) p.oval(l.hair, -1.2, -2, 13.4, 13);
    if (l.cut === "curls") for (const [x, y] of [[-12, 1], [-12, -7], [-6, -13], [2, -14], [9, -10]]) p.oval(l.hair, x, y, 5.2, 5.2, 0, 0.8);
    if (l.ears) p.poly(l.skin, [[-7, 1], [-18, -7], [-6, -6]], 0.8);
    p.oval(l.skin, 1.8, 0.4, 11.4, 11.2, 0, 1);
    if (!l.bald) p.cut(l.hair, () => { c.moveTo(-11, 0); c.quadraticCurveTo(-11, -15, 3, -13.5); c.quadraticCurveTo(13, -12, 12.6, -4); c.quadraticCurveTo(3, -9, -5, -3); }, 0);
    if (l.beard) p.cut(l.hair, () => { const d = 9 + l.beard * 6; c.moveTo(-6, 3); c.quadraticCurveTo(-7, d - 2, 4, d + 2); c.quadraticCurveTo(13, d - 4, 12.4, 2); c.quadraticCurveTo(7, 6, 4, 5); c.quadraticCurveTo(-1, 6, -6, 3); }, 1);
    const blink = t % 4.3 < 0.13;
    p.line("#2a1d16", blink ? 1.6 : 3, () => { for (const x of [4, 10]) { c.moveTo(x - (blink ? 1.4 : 0), -0.6); c.lineTo(x + (blink ? 1.4 : 0.01), -0.6); } });
    if (!l.beard) p.line("#9a5a44", 1.3, () => { c.moveTo(4.6, 5.4); c.quadraticCurveTo(7, 7.2, 9.4, 5.2); });
    p.oval("rgba(214,104,84,.22)", 1.4, 4, 2.2, 1.6, 0, 0);
  }
  if (HATS[l.hat]) HATS[l.hat](p, l);
  c.restore();
}

// ---- places. The floor starts at 330 of 600. Desks stand at SPOTS.
export const W = 1200, H = 600;
export const ROOM = 12;     // how many people fit in the picture
const SPOTS = [[190, 415], [430, 395], [770, 395], [1010, 415], [310, 520], [890, 520], [600, 410], [600, 545], [90, 530], [1110, 530], [480, 560], [730, 560]];
const hill = (p, col, y, amp, n, off = 0) => p.cut(col, () => { p.c.moveTo(-10, H); p.c.lineTo(-10, y); for (let x = 0; x <= W + 60; x += 20) p.c.lineTo(x, y - Math.sin((x / W) * Math.PI * n + off) * amp); p.c.lineTo(W + 60, H); }, 3);
const tree = (p, x, y, k, col, tall) => { p.box("#7a5a3c", x - 4 * k, y - 30 * k, 8 * k, 32 * k, 2); tall ? p.oval(col, x, y - 78 * k, 15 * k, 54 * k, 0, 3) : [[-15, -48, 22], [15, -50, 22], [0, -68, 25]].forEach(([a, b, r]) => p.oval(col, x + a * k, y + b * k, r * k, r * k, 0, 2)); };
const PLACES = {
  myth(p) {
    p.box("#cfe6ea", 0, 0, W, H, 0, 0); p.oval("#fbe3a1", 960, 92, 42, 42, 0, 2);
    for (const [x, y, k] of [[180, 80, 1], [520, 120, 0.8], [760, 60, 0.7]]) for (const [a, b, r] of [[0, 0, 26], [28, 6, 20], [-28, 7, 18]]) p.oval("#f7fafa", x + a * k, y + b * k, r * 1.5 * k, r * 0.7 * k, 0, 0);
    p.box("#5fa7b5", 0, 210, W, 130, 0, 0); for (let i = 0; i < 26; i++) p.line("rgba(255,255,255,.35)", 2, () => { const x = (i * 173) % W, y = 226 + ((i * 47) % 90); p.c.moveTo(x, y); p.c.lineTo(x + 26, y); });
    p.poly("#8aa89a", [[620, 212], [700, 168], [760, 186], [830, 150], [920, 212]], 2);
    hill(p, "#e8d6ab", 326, 9, 3); hill(p, "#dcc794", 440, 7, 4, 1);
    p.poly("#f3ead9", [[60, 160], [215, 100], [370, 160]], 3); p.box("#e9dcc4", 66, 160, 298, 18, 2, 3);
    for (let i = 0; i < 6; i++) { p.box("#f6efe1", 82 + i * 50, 178, 22, 150, 3, 3); p.line("#dccfb5", 1.6, () => { for (const d of [6, 11, 16]) { p.c.moveTo(82 + i * 50 + d, 186); p.c.lineTo(82 + i * 50 + d, 320); } }); }
    p.box("#e9dcc4", 56, 326, 318, 14, 2, 3);
    tree(p, 1090, 350, 1.1, "#6f8f63", 1); tree(p, 1150, 372, 1.3, "#5d7f55", 1); tree(p, 460, 342, 0.9, "#93a877");
    p.poly("#fbf7ee", [[868, 262], [868, 196], [918, 256]], 2); p.cut("#8a5a34", () => { p.c.moveTo(826, 264); p.c.quadraticCurveTo(870, 300, 924, 262); }, 2);
  },
  quest(p) {
    p.box("#f1e3c8", 0, 0, W, H, 0, 0); p.oval("#f6c776", 250, 120, 46, 46, 0, 2);
    p.poly("#b9b4bd", [[560, 330], [700, 96], [770, 180], [860, 60], [1060, 330]], 4); p.poly("#fbf8f2", [[666, 152], [700, 96], [733, 135], [712, 146], [694, 138]], 0); p.poly("#fbf8f2", [[826, 112], [860, 60], [896, 108], [872, 122], [850, 110]], 0);
    hill(p, "#c3cb9a", 290, 34, 3); hill(p, "#a3b87c", 336, 20, 2, 1.2); hill(p, "#8fa96b", 452, 9, 4);
    p.box("#9a6b4b", 262, 246, 18, 44, 2, 2);
    p.cut("#7f9b5c", () => { p.c.moveTo(60, 352); p.c.quadraticCurveTo(210, 190, 370, 352); }, 4);
    const arch = (col, w, top, lift) => p.cut(col, () => { p.c.moveTo(214 - w, 352); p.c.lineTo(214 - w, top + w); p.c.arc(214, top + w, w, Math.PI, 0); p.c.lineTo(214 + w, 352); }, lift);
    arch("#b9b4a6", 31, 276, 2); arch("#8a5a34", 24, 284, 0); p.line("#6d4526", 1.6, () => { for (const x of [202, 214, 226]) { p.c.moveTo(x, 292); p.c.lineTo(x, 351); } }); p.oval("#e6c15a", 231, 326, 2.8, 2.8, 0, 0);
    for (const x of [132, 296]) { p.oval("#c7a067", x, 324, 15, 15, 0, 2); p.oval("#ffe39c", x, 324, 11, 11, 0, 0); p.line("#c7a067", 2, () => { p.c.moveTo(x - 11, 324); p.c.lineTo(x + 11, 324); p.c.moveTo(x, 313); p.c.lineTo(x, 335); }); }
    for (const [x, y, k] of [[1000, 352, 1.3], [1080, 372, 1.6], [1160, 348, 1.4], [500, 346, 0.9]]) tree(p, x, y, k, k > 1.35 ? "#4f7350" : "#5f8659");
    p.cut("#d8c193", () => { p.c.moveTo(196, 352); p.c.quadraticCurveTo(260, 420, 560, 440); p.c.quadraticCurveTo(900, 460, 980, 600); p.c.lineTo(860, 600); p.c.quadraticCurveTo(800, 500, 540, 474); p.c.quadraticCurveTo(230, 440, 232, 352); }, 0);
  },
  space(p) {
    p.box("#d9dfe5", 0, 0, W, H, 0, 0); p.box("#c4cdd6", 0, 0, W, 46, 0, 3);
    for (let i = 0; i < 3; i++) {
      const x = 70 + i * 370; p.box("#aab6c1", x - 12, 72, 344, 208, 40, 4); p.box("#1d2740", x, 84, 320, 184, 30, 0);
      p.c.save(); p.c.beginPath(); p.c.roundRect(x, 84, 320, 184, 30); p.c.clip();
      for (let k = 0; k < 34; k++) p.oval("#f3f0dc", x + ((k * 89 + i * 31) % 320), 84 + ((k * 53) % 184), k % 5 ? 1.1 : 2, undefined, 0, 0);
      if (i === 0) { p.oval("#d98a5a", x + 230, 236, 78, 78, 0, 3); p.oval("#e8a677", x + 208, 214, 30, 9, -0.3, 0); p.oval("#c4764a", x + 252, 246, 40, 9, -0.3, 0); }
      if (i === 1) { p.oval("#7fb0c9", x + 90, 150, 34, 34, 0, 2); p.line("#e6d9a8", 5, () => p.c.ellipse(x + 90, 150, 58, 13, -0.3, 0, TAU)); }
      if (i === 2) { p.oval("#e9e6da", x + 220, 146, 26, 26, 0, 2); p.oval("#cfcbbb", x + 212, 140, 6, 6, 0, 0); p.oval("#cfcbbb", x + 230, 154, 4, 4, 0, 0); }
      p.c.restore();
    }
    p.box("#b4bfc9", 0, 300, W, 40, 0, 3); for (let x = 30; x < W; x += 60) p.oval(["#e2774f", "#4fa08b", "#e6c15a"][(x / 60 | 0) % 3], x, 320, 4.4, 4.4, 0, 0);
    p.box("#eef1f4", 0, 340, W, 260, 0, 0); p.line("#d5dce2", 2, () => { for (const y of [390, 460, 545]) { p.c.moveTo(0, y); p.c.lineTo(W, y); } for (let i = -6; i < 18; i++) { p.c.moveTo(600 + (i - 6) * 70, 340); p.c.lineTo(600 + (i - 6) * 150, 600); } });
  },
};
const TABLE = { myth: ["#b98a5a", "#efe0bd"], quest: ["#8a5f3c", "#e8d3a2"], space: ["#8f9ba3", "#7fd3e6"] };
export function desk(c, world, busy, t) {      // drawn in front of whoever works at it
  const p = pen(c), [wood, sheet] = TABLE[world];
  p.box(shade(wood, 0.82), 20, -20, 6, 22, 1); p.box(shade(wood, 0.82), 68, -20, 6, 22, 1); p.box(wood, 12, -28, 70, 8, 3, 2);
  if (world === "space") { p.box("#2c3440", 34, -50, 32, 22, 3); p.box(busy ? sheet : "#465564", 37, -47, 26, 15, 1, 0); if (busy) p.line("#fff", 1.6, () => { for (let i = 0; i < 3; i++) { p.c.moveTo(40, -43 + i * 4); p.c.lineTo(44 + ((t * 9 + i * 7) % 16), -43 + i * 4); } }); }
  else { p.box(sheet, 34, -32, 28, 5, 1, 1); if (busy) p.box("#fff", 40, -36, 20, 4, 1, 1); }
}

/** A stage on a canvas. people: [{id, name, look, state}]. onPick(id) when one is clicked. */
export function stage(canvas, onPick) {
  const c = canvas.getContext("2d"), back = document.createElement("canvas"), still = matchMedia("(prefers-reduced-motion:reduce)");
  let world = "myth", people = [], on = false, at = new Map(), last = 0, k = 1, chosen = null, clock = 0, drawn = "";
  const names = () => getComputedStyle(canvas).fontFamily;
  function fit() {
    const w = canvas.clientWidth; if (!w) return;
    k = (w / W) * Math.min(2, devicePixelRatio || 1);
    const key = world + Math.round(W * k); if (key === drawn) return;
    drawn = key; canvas.width = back.width = Math.round(W * k); canvas.height = back.height = Math.round(H * k);
    const b = back.getContext("2d"); b.setTransform(k, 0, 0, k, 0, 0); PLACES[world](pen(b));
  }
  const free = (n) => [90 + ((n * 337 + Math.random() * 500) % 1020), 380 + Math.random() * 172];
  function move(dt) {
    people.forEach((q, i) => {
      const [dx, dy] = SPOTS[i % SPOTS.length]; let a = at.get(q.id);
      if (!a) at.set(q.id, a = { x: dx - 46, y: dy, dir: 1, pause: 1 + i * 0.7, to: null });
      const goal = q.state === "work" ? [dx - 6, dy - 3] : q.state === "need" ? [440 + ((i * 97) % 330), 552] : a.to;
      a.walking = false;
      if (q.state === "rest" && !a.to) { a.pause -= dt; if (a.pause < 0) a.to = free(i); }
      if (!goal) return;
      const gx = goal[0] - a.x, gy = goal[1] - a.y, d = Math.hypot(gx, gy), step = (q.state === "rest" ? 42 : 130) * dt;
      if (still.matches || d <= step) { [a.x, a.y] = goal; if (q.state === "rest") { a.to = null; a.pause = 2 + Math.random() * 6; } if (q.state === "work") a.dir = 1; return; }
      a.walking = true; a.x += (gx / d) * step; a.y += (gy / d) * step; if (Math.abs(gx) > 2) a.dir = gx > 0 ? 1 : -1;
    });
  }
  function paint(t) {
    fit(); if (!canvas.width) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0);
    const jobs = people.map((q, i) => ({ y: SPOTS[i % SPOTS.length][1] + 1, run: () => { c.setTransform(k, 0, 0, k, SPOTS[i % SPOTS.length][0] * k, SPOTS[i % SPOTS.length][1] * k); desk(c, world, q.state === "work" && !at.get(q.id)?.walking, t); } }));
    people.forEach((q, i) => {
      const a = at.get(q.id); if (!a) return;
      jobs.push({ y: a.y, run: () => {
        c.setTransform(k, 0, 0, k, a.x * k, a.y * k); c.fillStyle = "rgba(40,30,20,.17)"; c.beginPath(); c.ellipse(0, 1, 23, 5.5, 0, 0, TAU); c.fill();
        if (q.id === chosen) { c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 1, 29, 8, 0, 0, TAU); c.stroke(); }
        const z = 1.05 + (a.y - 380) / 700; c.save(); c.scale(z * a.dir, z); figure(c, q.look, a.walking ? "walk" : q.state, t + i * 1.3); c.restore();
        const tall = 92 * z * (q.look.size || 1) + (q.look.hat === "point" || q.look.hat === "snakes" ? 14 : 0);
        if (q.state === "need") { const p = pen(c), y = -tall - 16 + Math.sin(t * 4) * 2.5; p.box("#c8552d", -13, y - 15, 26, 30, 9, 2); c.fillStyle = "#fff"; c.fillRect(-2.2, y - 9, 4.4, 11); c.fillRect(-2.2, y + 5, 4.4, 4.4); }
        c.font = "500 15px " + names(); c.textAlign = "center"; const w = c.measureText(q.name).width + 16;
        c.fillStyle = "rgba(255,255,255,.88)"; c.beginPath(); c.roundRect(-w / 2, 9, w, 21, 10); c.fill(); c.fillStyle = "#1d1d1d"; c.fillText(q.name, 0, 24.5);
      } });
    });
    jobs.sort((a, b) => a.y - b.y).forEach((j) => j.run());
  }
  function frame(ms) {
    if (!on) return;
    if (ms - last > 30) { const dt = Math.min(0.1, (ms - last) / 1000); last = ms; clock += dt; if (!document.hidden) { move(dt); paint(clock); } }
    if (!still.matches) requestAnimationFrame(frame);
  }
  const hit = (e) => { const r = canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H; return people.filter((q) => { const a = at.get(q.id); return a && Math.abs(a.x - x) < 32 && y < a.y + 32 && y > a.y - 100; }).sort((a, b) => at.get(b.id).y - at.get(a.id).y)[0]; };
  canvas.onclick = (e) => { const q = hit(e); if (q) onPick(q.id); };
  canvas.onpointermove = (e) => { canvas.style.cursor = hit(e) ? "pointer" : ""; };
  const now = () => { if (still.matches && on) { move(1); paint(1); } };
  addEventListener("resize", now); still.onchange = () => { if (on) requestAnimationFrame(frame); };
  return {
    show(w, list, pick) { world = PLACES[w] ? w : "myth"; people = list.slice(0, ROOM); chosen = pick; now(); },
    play(yes) { if (yes === on) return; on = yes; if (on) { last = performance.now(); move(0.01); paint(clock); requestAnimationFrame(frame); } },
    where: (id) => at.get(id),
  };
}
