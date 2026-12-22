import test from "node:test";
import assert from "node:assert/strict";
import { makeTimeline } from "../web/js/schedule.js";
import { bill, evening, ticket, resolveTicket, createTonight } from "../web/js/tonight.js";
import { desktopControls } from "../web/js/desktop.js";

const epoch = new Date(2026, 11, 21, 18, 59).getTime();
const show = (t, d) => ({ t, d, id: t, f: t + ".mp4" });
const ch = { slug: "night", name: "Night", number: 7, offset: 0,
  items: [show("Intro", 52), show("Short", 300), show("Feature", 7200)] };
const timeline = c => makeTimeline(c, { epoch, gap: 8 });
const soon = bill([ch], timeline, epoch, "soon")[0];

test("station breaks never appear as live shows, and the evening includes 7 PM", () => {
  assert.equal(bill([ch], timeline, epoch, "now")[0].p.item.t, "Intro");
  assert.deepEqual(bill([ch], timeline, epoch + 53000, "now"), []);
  assert.equal(soon.p.startMs, epoch + 60000);
  assert.equal(bill([ch], timeline, epoch, "evening")[0].p.item.t, "Feature");
  const late = new Date(2026, 11, 31, 23, 30);
  assert.equal(evening(+late)[0], +new Date(2027, 0, 1, 19));
});

test("upcoming listings skip empty channels, live loops and starts outside the hour", () => {
  const live = { ...ch, items: [{ ...show("Stream", 60), live: true }] };
  assert.deepEqual(bill([live, { ...ch, items: [] }, { ...ch, items: [show("Long", 3600)] }], timeline, epoch, "soon"), []);
});

test("a removed station, renamed file or shifted schedule invalidates its reminder", () => {
  const t = ticket(ch, soon.p);
  assert.equal(resolveTicket(t, [ch], timeline).p.item.t, "Short");
  assert.equal(resolveTicket(t, [], timeline), null);
  assert.equal(resolveTicket(t, [{ ...ch, offset: 20 }], timeline), null);
  assert.equal(resolveTicket(t, [{ ...ch, items: [ch.items[0], show("Replacement", 300)] }], timeline), null);
});

test("set, reload, cancel and fire reminders once without tuning away", t => {
  t.mock.method(Date, "now", () => epoch);
  const store = new Map();
  globalThis.window = { localStorage: { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) } };
  t.after(() => { delete globalThis.window; });
  const pages = [], notices = [];
  const deps = { timeline, channels: () => [ch], time: () => "7 PM", toast: msg => notices.push(msg),
    push: p => pages.push(p), pop: () => { pages.pop(); }, tune: assert.fail, play: assert.fail };
  const open = (app, i) => { app.home().items()[i].ok(); pages.at(-1).items()[0].ok(); };
  let app = createTonight(deps);
  open(app, 1);
  pages.at(-1).items().find(i => /Remind me/.test(i.label)).ok();
  app = createTonight(deps);
  open(app, 3);
  pages.at(-1).items().find(i => /Cancel/.test(i.label)).ok();
  assert.equal(app.home().items()[3].value, "0 saved");
  open(app, 1);
  pages.at(-1).items().find(i => /Remind me/.test(i.label)).ok();
  app.tick(soon.p.startMs - 1);
  assert.equal(notices.length, 0);
  app.tick(soon.p.startMs);
  createTonight(deps).tick(soon.p.startMs + 1);
  assert.equal(notices.length, 1);
  assert.match(notices[0], /CH 07.*Short/);
});

test("desktop controls are absent in browsers and use the current native window state", async () => {
  assert.deepEqual(desktopControls(undefined), []);
  let pinned = true, full = false;
  const win = { isAlwaysOnTop: async () => pinned, setAlwaysOnTop: async v => { pinned = v; },
    isFullscreen: async () => full, setFullscreen: async v => { full = v; } };
  const controls = desktopControls({ window: { getCurrentWindow: () => win } }, assert.fail);
  controls.forEach(i => i.ok());
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(pinned, false);
  assert.equal(full, true);
  assert.equal(controls[1].value(), "On");
});

test("guide options expand remaining shorts and give each one its own actions", t => {
  t.mock.method(Date, "now", () => epoch);
  let page, played;
  const open = p => { page = p; };
  const app = createTonight({ open, push: open, channels: () => [ch], timeline, time: () => "7 PM",
    play: (c, item) => { played = item.t; } });
  const programs = [bill([ch], timeline, epoch, "now")[0].p, soon.p];
  app.guideOptions(ch, programs);
  assert.deepEqual(page.items().map(i => i.label), ["Intro", "Short"]);
  page.items()[1].ok();
  assert.ok(page.items().some(i => /Remind me/.test(i.label)));
  page.items()[0].ok();
  assert.equal(played, "Short");
});
