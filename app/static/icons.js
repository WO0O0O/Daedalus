// Our own line icons. Fixed text from this file only: nothing from a chat ever reaches innerHTML.
const PATHS = {
  edit: '<path d="M11 4H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9"/><path d="M15.2 2.8a1.4 1.4 0 0 1 2 2L10.5 11.5 8 12l.5-2.5z"/>',
  side: '<rect x="2.500" y="3.500" width="15" height="13" rx="3"/><path d="M7.500 3.500v13"/>',
  down: '<path d="M5.500 8l4.500 4.500L14.500 8"/>',
  team: '<circle cx="7" cy="7" r="3"/><path d="M1.800 16c.4-3.200 2.400-4.800 5.200-4.800s4.800 1.600 5.200 4.800M13 4.300a3 3 0 0 1 0 5.500M14.600 11.700c2 .5 3.300 2 3.600 4.300"/>',
  clip: '<path d="M16 9.500l-6 6a3.700 3.700 0 0 1-5.200-5.200l6.500-6.500a2.500 2.500 0 0 1 3.500 3.500L8.500 13.500a1.200 1.200 0 0 1-1.700-1.700l5.700-5.700"/>',
  page: '<path d="M5 2.500h6.500L15.500 6.500v11H5zM11.500 2.500v4h4"/>',
  photo: '<rect x="3" y="3.500" width="14" height="13" rx="2.500"/><circle cx="7.500" cy="8" r="1.300"/><path d="M3.500 14.500l4-3.500 3 2.500 3-3.500 3.500 3.500"/>',
  off: '<path d="M6 5a6.500 6.500 0 1 0 8 0M10 2.500V9"/>',
  plus: '<rect x="3" y="3" width="14" height="14" rx="4"/><path d="M10 7v6M7 10h6"/>',
  mic: '<rect x="7" y="2.500" width="6" height="9.500" rx="3"/><path d="M4 9.500a6 6 0 0 0 12 0M10 15.500v2.500"/>',
  ask: '<circle cx="10" cy="10" r="7.500"/><path d="M7.800 7.900a2.300 2.300 0 1 1 3.200 2.100c-.7.300-1 .8-1 1.500M10 13.800v.2"/>',
  key: '<circle cx="7" cy="13" r="3.500"/><path d="M9.500 10.500L16 4M13.500 6.500l2 2"/>',
  up: '<path d="M10 16V4.500M5 9l5-5 5 5"/>',
  stop: '<rect x="6" y="6" width="8" height="8" rx="1.500" fill="currentColor"/>',
  right: '<path d="M8 5.500l4.500 4.500L8 14.500"/>',
  x: '<path d="M5.500 5.500l9 9M14.500 5.500l-9 9"/>',
  ok: '<path d="M4.500 10.500l3.500 3.500 7.500-8"/>',
  mark: '<circle cx="48" cy="26" r="6"/><path d="M45 32L28 74M51 32l17 42M35 58q13 9 26 0"/>',
};
export function icon(name) {
  const t = document.createElement("template");
  const box = name === "mark" ? "16 16 64 64" : "0 0 20 20";
  t.innerHTML = '<svg class="i ' + (name === "mark" ? "thick" : "") + '" viewBox="' + box + '" aria-hidden="true">' + PATHS[name] + "</svg>";
  return t.content.firstChild;
}
