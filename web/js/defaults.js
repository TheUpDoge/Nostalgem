import { fetchJsonTimed } from "./lineup.js";
import { chKey } from "./util.js";
import { packNumberFor } from "./dial.js";

// v1.22 used the requested number in the slug even when the dial moved it.
// Recognize both versions without rewriting saved stations or favorites.
const previous = {151:111, 167:155, 170:172, 182:202, 183:203, 199:204};
function oldSlug(c) {
  return previous[c.number] ? c.slug.replace(/-\d+$/, "-" + previous[c.number]) : c.slug;
}
const canonical = new Map();
// Keep the optional schedule outside the base lineup and the offline shell.
// An explicit Yes is the only path that requests it.
let stations = [];
export function expandedEnabled() {
  return stations.length > 0;
}

export function setExpanded(rows) {
  stations = rows;
  canonical.clear();
  stations.forEach(function (c) { canonical.set(oldSlug(c), c.slug); });
}

export async function fetchExpanded() {
  const rows = await fetchJsonTimed("data/expanded.json", 8000);
  if (!Array.isArray(rows) || !rows.length || !rows.every(c =>
    c && typeof c.slug === "string" && Number.isInteger(c.number) &&
    Array.isArray(c.items) && c.items.length && c.items.every(p => p && p.id && p.f && p.d > 0)
  )) throw Error("Invalid expanded catalog");
  return rows;
}

export function defaultSlug(slug) {
  return canonical.get(slug) || slug;
}

// Keep a viewer's own copy when a pack is already installed. Assign the
// published numbers first, then place unrelated local conflicts in free gaps.
export function defaultDial(builtins, customs) {
  const keys = new Set(builtins.map(chKey));
  const slugs = new Set(builtins.map(c=>c.slug));
  const positions = new Map();
  const added = [];
  const local = new Set(customs.map(c=>defaultSlug(c.slug)));
  for (const c of stations) {
    if (keys.has(chKey(c)) || slugs.has(c.slug)) continue;
    positions.set(c.slug, c.number);
    if (!local.has(c.slug)) added.push(Object.assign({}, c, {expanded:true}));
  }
  const occupied = builtins.concat(added, [{number:219}]);
  const saved = customs.map(c=>Object.assign({}, c, {custom:true}));
  const move = [];
  // Give previously imported editions their new slots before allocating gaps.
  for (const c of saved) {
    const n = positions.get(defaultSlug(c.slug));
    if (n) { c.number = n; occupied.push(c); }
  }
  for (const c of saved) {
    if (positions.has(defaultSlug(c.slug))) continue;
    if (occupied.some(d=>chKey(d)===chKey(c))) move.push(c);
    else occupied.push(c);
  }
  for (const c of move) {
    const n = packNumberFor(occupied, c.number);
    if (n !== null) c.number = n;
    else {
      // A completely full dial still gives a local station priority.
      const i = added.findIndex(d=>d.number === c.number);
      if (i>=0) added.splice(i,1);
    }
    occupied.push(c);
  }
  return added.concat(saved);
}
