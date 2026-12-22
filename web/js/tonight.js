// Use the same clock, regional lineup and skipped files as the guide.
import { programsBetween, slotAt, programKey } from "./schedule.js";
import { chLabel } from "./util.js";
import { load, save } from "./store.js";

const HOUR = 3600000;
export function evening(now) {
  const start = new Date(now);
  if (start.getHours() >= 23) start.setDate(start.getDate() + 1);
  start.setHours(19, 0, 0, 0);
  return [Math.max(now, start.getTime()), start.getTime() + 4 * HOUR];
}

export function bill(channels, timeline, now, mode) {
  const range = mode === "evening" ? evening(now) : [now, now + HOUR];
  const rows = [];
  channels.forEach(function (ch) {
    const tl = timeline(ch);
    if (!tl || !tl.items.length) return;
    const programs = programsBetween(tl, range[0], range[1], mode === "now" ? 1 : 400);
    // One pick per station. Prefer the longest program starting in the evening window.
    let pick = null;
    programs.forEach(function (p) {
      if (mode === "now") {
        if (p.startMs <= now && now < p.endMs) pick = p;
      } else if (!p.item.live && p.startMs >= range[0] && p.startMs > now &&
          (!pick || (mode === "evening" && p.endMs - p.startMs > pick.endMs - pick.startMs))) pick = p;
    });
    if (pick) rows.push({ ch: ch, p: pick });
  });
  if (mode !== "now") rows.sort(function (a, b) { return a.p.startMs - b.p.startMs; });
  return rows;
}

export function ticket(ch, p) {
  return { slug: ch.slug, at: Math.round(p.startMs), key: programKey(p.item), title: p.item.t };
}

function same(a, b) {
  return a.slug === b.slug && a.at === b.at && a.key === b.key;
}

export function resolveTicket(t, channels, timeline) {
  const ch = channels.find(function (c) { return c.slug === t.slug; });
  if (!ch) return null;
  const p = slotAt(timeline(ch), t.at + 1);
  return p && same(t, ticket(ch, p)) ? { ch: ch, p: p } : null;
}

export function createTonight(d) {
  const stored = load("reminders", []);
  let saved = Array.isArray(stored) ? stored.filter(function (t) {
    return t && Number.isFinite(t.at) && typeof t.slug === "string" && typeof t.title === "string";
  }).sort(function (a, b) { return a.at - b.at; }).slice(0, 64) : [];
  function persist() {
    if (!save("reminders", saved)) d.toast("Reminders are available for this session only.");
  }
  function tick(now) {
    if (!saved.length || saved[0].at > now) return;
    const alerts = [];
    while (saved.length && saved[0].at <= now) {
      const t = saved.shift();
      const r = resolveTicket(t, d.channels(), d.timeline);
      if (r && now < Math.min(r.p.endMs, t.at + 120000)) alerts.push("CH " + chLabel(r.ch) + " · " + t.title);
    }
    persist();
    if (alerts.length) d.toast("Starting now  •  " + alerts.slice(0, 2).join("   /   ") +
      (alerts.length > 2 ? " +" + (alerts.length - 2) : ""), 12000);
  }
  function page(title, sub, items) {
    return { title: title, sub: sub, items: items, wide: true, place: "tonight" };
  }
  function details(t, open) {
    const r = resolveTicket(t, d.channels(), d.timeline);
    const caption = r ? "CH " + chLabel(r.ch) + " · " + r.ch.name + " · " + d.time(r.p) : "Schedule changed";
    (open || d.push)(page(t.title, caption, function () {
      const items = [];
      const marked = saved.some(function (s) { return same(s, t); });
      if (r && r.p.startMs <= Date.now() && Date.now() < r.p.endMs)
        items.push({ label: "Join live", ok: function () { d.tune(r.ch); return "close"; } });
      if (r && !r.p.item.live)
        items.push({ label: "Watch from the start", ok: function () { d.play(r.ch, r.p.item); return "close"; } });
      if (marked || (r && t.at > Date.now())) items.push({
        label: marked ? "Cancel reminder" : "Remind me when it starts",
        value: marked ? "★ Saved" : "While TV is on",
        ok: function () {
          if (marked) saved = saved.filter(function (s) { return !same(s, t); });
          else {
            if (saved.length >= 64) return d.toast("Your reminder list is full.");
            saved.push(t);
            saved.sort(function (a, b) { return a.at - b.at; });
          }
          persist();
          d.pop();
        },
      });
      items.push({ label: "Back", ok: d.pop });
      return items;
    }));
  }
  function guideOptions(ch, programs) {
    const remaining = programs.filter(function (p) { return p.endMs > Date.now(); });
    if (remaining.length <= 1) {
      details(ticket(ch, remaining[0] || programs[programs.length - 1]), d.open);
      return;
    }
    d.open(page("CH " + chLabel(ch) + " · " + ch.name, "Shorts  /  Select a program", function () {
      return remaining.map(function (p) {
        return { label: p.item.t, sub: true, value: p.startMs <= Date.now() ? "On now" : d.time(p),
          ok: function () { details(ticket(ch, p)); } };
      });
    }));
  }
  function listing(mode, title) {
    let nextRefresh = 0;
    let rows = null;
    d.push(page(title, "Select a title for playback and reminders", function () {
      const now = Date.now();
      if (mode !== "saved" && now >= nextRefresh) {
        rows = bill(d.channels(), d.timeline, now, mode);
        nextRefresh = now + 15000;
      }
      const list = rows ? rows.map(function (r) {
        const t = ticket(r.ch, r.p);
        return {
          sub: true,
          label: (saved.some(function (s) { return same(t, s); }) ? "★ " : "") + t.title,
          value: "CH " + chLabel(r.ch) + " · " + (mode === "now" ? r.ch.name : d.time(r.p)),
          ok: function () { details(t); },
        };
      }) : saved.map(function (t) {
        return { label: t.title, sub: true, value: d.time({ startMs: t.at }), ok: function () { details(t); } };
      });
      return list.length ? list : [{ label: mode === "saved" ? "No reminders yet" : "No shows in this time slot", value: "Back", ok: d.pop }];
    }));
  }
  function home() {
    return page("Tonight", "Your local schedule  /  Reminders appear while the set is on", function () {
      function row(mode, title, value) {
        return { label: title, sub: true, value: value, ok: function () { listing(mode, title); } };
      }
      return [
        row("now", "On now", "Join or restart"),
        row("soon", "Starting soon", "Next 60 min"),
        row("evening", new Date().getHours() >= 23 ? "Tomorrow evening" : "Evening picks", "7–11 PM"),
        row("saved", "My reminders", saved.length + " saved"),
      ];
    });
  }
  function removeStation(slug) {
    saved = saved.filter(function (t) { return t.slug !== slug; });
    persist();
  }
  return { home: home, tick: tick, guideOptions: guideOptions, removeStation: removeStation };
}
