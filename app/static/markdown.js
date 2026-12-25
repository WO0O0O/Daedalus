// Turns a reply into page elements. Every piece of text goes in as text, never as HTML, so a reply cannot run
// anything. Pictures are not loaded: a remote picture could carry your words to someone else's server.
const make = (tag, ...kids) => { const e = document.createElement(tag); e.append(...kids); return e; };

function link(label, url) {
  let u;
  try { u = new URL(url); } catch { return [label]; }
  if (!["https:", "http:"].includes(u.protocol) || u.username || u.password) return [label];
  const a = make("a", label);
  a.href = u.href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = u.href;
  a.replaceChildren(make("bdi", label));      // keeps right-to-left characters from reordering what follows
  return label === u.host || ([url, u.href].includes(label) && label.startsWith(u.origin)) ? [a] : [a, " (" + u.host + ")"];       // always say where it goes
}

const INLINE = /(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)|\*\*(?=\S)([\s\S]*?\S)\*\*|(?<![\w*])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![\w*])|(?<!\w)_(?=[^\s_])([^_\n]*?[^\s_])_(?!\w)|!?\[([^\]\n]*)\]\(([^()\s]+(?:\([^()\s]*\)[^()\s]*)*)\)|(https?:\/\/[^\s<>"'`)\]]*[^\s<>"'`)\].,;:!?])/;

export function inline(text, depth = 0) {
  const out = [];
  while (text) {
    const m = depth < 6 ? INLINE.exec(text) : null;
    if (!m) { out.push(text); break; }
    if (m.index) out.push(text.slice(0, m.index));
    if (m[2] !== undefined) out.push(make("code", m[2]));
    else if (m[3] !== undefined) out.push(make("strong", ...inline(m[3], depth + 1)));
    else if (m[4] !== undefined) out.push(make("em", ...inline(m[4], depth + 1)));
    else if (m[5] !== undefined) out.push(make("em", ...inline(m[5], depth + 1)));
    else if (m[7] !== undefined) out.push(...link(m[6] || m[7], m[7]));
    else out.push(...link(m[8], m[8]));
    text = text.slice(m.index + m[0].length);
  }
  return out;
}

const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const cells = (l) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));

function list(lines) {
  const [, indent, sign] = ITEM.exec(lines[0]);
  const box = make(/\d/.test(sign) ? "ol" : "ul");
  if (/\d/.test(sign) && parseInt(sign, 10) !== 1) box.start = parseInt(sign, 10);
  let item = null, inner = [];
  const close = () => { if (item) { if (inner.length) item.append(...blocks(inner)); box.append(item); } inner = []; };
  for (const l of lines) {
    const m = ITEM.exec(l);
    if (m && m[1].length <= indent.length) { close(); item = make("li", ...inline(m[3])); } else inner.push(l.replace(/^( {1,4}|\t)/, ""));
  }
  close();
  return box;
}

function blocks(lines) {
  const out = [];
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    let m;
    if (!l.trim()) { i++; continue; }
    if ((m = /^\s*(`{3,}|~{3,})/.exec(l))) {
      const body = [];
      for (i++; i < lines.length && !lines[i].trim().startsWith(m[1]); i++) body.push(lines[i]);
      i++; out.push(make("pre", make("code", body.join("\n")))); continue;
    }
    if ((m = /^(#{1,6})\s+(.*?)\s*#*$/.exec(l))) { out.push(make(m[1].length < 3 ? "h3" : "h4", ...inline(m[2]))); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push(make("hr")); i++; continue; }
    if (l.includes("|") && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(lines[i + 1] || "") && lines[i + 1].includes("|")) {
      const table = make("table", make("tr", ...cells(l).map((c) => make("th", ...inline(c)))));
      for (i += 2; i < lines.length && lines[i].includes("|"); i++) table.append(make("tr", ...cells(lines[i]).map((c) => make("td", ...inline(c)))));
      const wrap = make("div", table); wrap.className = "scroll"; out.push(wrap); continue;
    }
    if (/^\s*>/.test(l)) {
      const body = [];
      for (; i < lines.length && /^\s*>/.test(lines[i]); i++) body.push(lines[i].replace(/^\s*> ?/, ""));
      out.push(make("blockquote", ...blocks(body))); continue;
    }
    if (ITEM.test(l)) {
      const body = [];
      for (; i < lines.length && (ITEM.test(lines[i]) || /^\s{2,}\S/.test(lines[i]) || (!lines[i].trim() && (ITEM.test(lines[i + 1] || "") || /^\s{2,}\S/.test(lines[i + 1] || "")))); i++) body.push(lines[i]);
      out.push(list(body)); continue;
    }
    const body = [];
    do body.push(lines[i++]); while (i < lines.length && lines[i].trim() && !/^\s*(`{3,}|~{3,}|>|#{1,6}\s)/.test(lines[i]) && !ITEM.test(lines[i]));
    const p = make("p");
    body.forEach((t, n) => { if (n) p.append(make("br")); p.append(...inline(t.trim())); });
    out.push(p);
  }
  return out;
}

export const markdown = (text) => blocks(text.replace(/\r\n?/g, "\n").split("\n"));
