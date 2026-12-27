// The files in me/: small pictures of them, and the page that lists them. Nothing from a file ever becomes part of the page except as text.
import { markdown } from "/markdown.js";

export const size = (n) => n < 1000 ? n + " bytes" : n < 1e6 ? Math.round(n / 1000) + " KB" : (n / 1e6).toFixed(1) + " MB";
/** A picture drawn on a canvas, or null if this browser cannot read it. most: the longest side on the page. cut: fill a square. */
export async function drawn(blob, most, cut) {
  let b; try { b = await createImageBitmap(blob); } catch { return null; }
  const c = document.createElement("canvas"), k = Math.min(2, devicePixelRatio || 1), s = cut ? Math.max(most / b.width, most / b.height) : Math.min(1, most / Math.max(b.width, b.height)), w = cut ? most : b.width * s, h = cut ? most : b.height * s;
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); if (cut) c.style.width = c.style.height = most + "px"; else c.style.width = Math.round(w) + "px";
  c.getContext("2d").drawImage(b, ((w - b.width * s) / 2) * k, ((h - b.height * s) / 2) * k, b.width * s * k, b.height * s * k); b.close(); return c;
}

const GROUPS = [["made", "Made by your team"], ["added", "Added by you"], ["notes", "What your team knows and remembers"]];
const TEXT_MAX = 200000;
/** kit: { el, button, icon, post, get(path) -> Response, ask(file) }. Returns { open(path) }. */
export function filesPage(root, kit) {
  const { el, button, icon } = kit; let list = [], now = null, find = "", turn = 0;
  const when = (at) => { const d = new Date(at * 1000), today = new Date().setHours(0, 0, 0, 0); return d >= today ? "Today" : d >= today - 864e5 ? "Yesterday" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" }); };
  let notes = false;     // the last group starts folded
  const search = el("input", "find"), rows = el("div", "filelist"), pane = el("div", "filepane"); search.type = "search"; search.placeholder = "Find a file"; search.setAttribute("aria-label", "Find a file"); search.oninput = () => { find = search.value; draw(); };
  const FOLDER = /Mac/.test(navigator.platform) ? "Show in Finder" : "Show in folder";

  function draw() {
    const words = find.toLowerCase().split(/\s+/).filter(Boolean), seen = list.filter((f) => words.every((w) => f.path.toLowerCase().includes(w))), at = document.activeElement?.dataset?.file;
    rows.replaceChildren(...GROUPS.flatMap(([g, title]) => { const some = seen.filter((f) => f.group === g); if (!some.length) return []; const lines = some.map((f) => {
      const b = button("it", [icon(f.kind === "picture" ? "photo" : "page"), el("span", "", f.name, el("small", "", when(f.at) + (f.path.split("/").length > 2 && f.group !== "added" ? " · " + f.path.split("/").slice(1, -1).join("/") : "")))], () => pick(f.path)); b.dataset.file = f.path; b.setAttribute("aria-pressed", f.path === now); return b;
    });
    if (g !== "notes") return [el("h2", "", title), ...lines];
    const fold = el("details", "", el("summary", "", title + " (" + some.length + ")"), ...lines); fold.open = notes || words.length > 0 || some.some((f) => f.path === now); fold.ontoggle = () => { if (!words.length) notes = fold.open; }; return [fold]; }), ...(seen.length ? [] : [el("p", "soft", list.length ? "No file with that name." : "Nothing here yet. When your team makes a file, or you add one to a chat, it appears here.")]));
    if (at) [...rows.querySelectorAll("button")].find((b) => b.dataset.file === at)?.focus();
  }
  async function pick(path) {
    now = path; const mine = ++turn, f = list.find((x) => x.path === path); draw();
    if (!f) return void pane.replaceChildren(el("p", "soft", path ? "That file is not there any more." : list.length ? "Choose a file to see what is in it." : ""));
    const wrong = el("p", "warn"), body = el("div", "filebody", el("p", "soft", "Opening…")), run = (what, bad) => async () => { wrong.textContent = ""; const r = await kit.post(what, { path }); if (!r.ok) wrong.textContent = bad; };
    pane.replaceChildren(el("h2", "", f.name), el("p", "soft sm", size(f.size) + " · " + f.path), el("div", "go", button("b k", "Ask about this", () => kit.ask(f)), f.opens ? button("b", "Open", run("open", "That did not open. Try " + FOLDER + ".")) : null, button("b", FOLDER, run("reveal", "That did not work."))), wrong, body);
    pane.scrollIntoView({ block: "nearest" });
    const plain = (t) => body.replaceChildren(el("p", "soft", t));
    if (f.kind === "document") return void plain("Press Open to see it in its own app.");
    if (f.kind === "text" && f.size > 2e6) return void plain("It is too long to show here.");
    let blob; try { const r = await kit.get("file?path=" + encodeURIComponent(path)); if (!r.ok) throw 0; blob = await r.blob(); } catch { if (mine === turn) plain("That file could not be read."); return; }
    if (f.kind === "picture") { const c = await drawn(blob, 720); if (mine === turn) c ? (c.setAttribute("role", "img"), c.setAttribute("aria-label", f.name), body.replaceChildren(c)) : plain("This picture cannot be shown here."); return; }
    const text = await blob.text(); if (mine !== turn) return;
    if (!text.trim()) return void plain("It is empty.");
    const cut = text.length > TEXT_MAX ? el("p", "soft", "The rest is not shown here.") : null, part = text.slice(0, TEXT_MAX);
    body.replaceChildren(...[/\.(md|markdown)$/i.test(f.name) ? el("div", "a", ...markdown(part)) : el("pre", "", part), cut].filter(Boolean));
  }
  root.replaceChildren(el("div", "wide", el("h1", "", "Your files"), el("p", "soft", "Everything here is in the me folder on this computer."), el("div", "two", el("div", "", search, rows), pane)));
  return { async open(path = now) { const r = await kit.get("files"); if (!r.ok) throw new Error(); list = (await r.json()).files; await pick(list.some((f) => f.path === path) || path !== now ? path : null); } };
}
