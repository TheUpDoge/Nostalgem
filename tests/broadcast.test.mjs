import { test } from "node:test";
import assert from "node:assert/strict";
import { localNumber, accepts, ordered, station, measure, homeBroadcast } from "../web/js/broadcast.js";
import { makeTimeline, slotAt } from "../web/js/schedule.js";
import { channelForDigits } from "../web/js/dial.js";
import { isFilm } from "../web/js/library.js";

const tracks = ["Show_10.MP4", "Show_2.mp4", "Show_1.mp4"].map(path => ({path: "C:/Private/" + path, duration: 3600}));
const saved = { id: "abc", audio: false, name: "Movie Night", epoch: 10000, number: 300, tracks };
const convertFileSrc = path => "https://asset.localhost/" + encodeURIComponent(path);

test("local dial skips exact numbers, subchannel shortcuts and the pack range", () => {
  assert.equal(localNumber([{number: 299}]), 300);
  assert.equal(localNumber([{number: 300}, {number: 30, sub: 1}]), 302);
  assert.equal(localNumber(Array.from({length: 100}, (_,i) => ({number: i+300}))), null);
});

test("media filtering distinguishes radio, TV and disguised extensions", () => {
  assert.ok(accepts("radio.FLAC", true));
  assert.ok(accepts("video.WEBM", false));
  assert.ok(!accepts("video.webm", true));
  assert.ok(!accepts("foo.mp4.exe", false));
  assert.ok(!accepts("foo.wav", false));
});

test("numeric order and seeded shuffle are reproducible and leave the source intact", () => {
  assert.deepEqual(ordered(tracks, false).map(t => t.path), [tracks[2].path, tracks[1].path, tracks[0].path]);
  assert.deepEqual(ordered(tracks, true, "test"), ordered(tracks.slice().reverse(), true, "test"));
  assert.ok(tracks[0].path.endsWith("10.MP4"));
});

test("new station joins its first show, follows the clock and survives a desktop reload", async () => {
  const source = { ...saved, tracks: ordered(tracks, false) };
  const ch = station(source, convertFileSrc);
  assert.equal(ch.items[0].t, "Show 1");
  assert.ok(!isFilm(ch.items[0]));
  assert.ok(ch.items.every(it => !it.id.includes("Private") && !it.f.includes("Private")));
  const tl = makeTimeline(ch, {epoch: ch.epoch});
  assert.equal(slotAt(tl, ch.epoch).into, 0);
  assert.ok(slotAt(tl, ch.epoch + 3601000).inGap);
  const library = homeBroadcast({ core: { convertFileSrc, invoke: async cmd => {
    assert.equal(cmd, "stations");
    return [source, {...source, id:"offline", number:301, tracks:[]}];
  }}});
  await library.restore();
  assert.equal(library.channels().length, 1);
  const restored = channelForDigits(library.channels(), "300");
  assert.deepEqual(restored, ch);
  assert.equal(slotAt(makeTimeline(restored, {epoch: restored.epoch}), ch.epoch + 3609000).item.t, "Show 2");
});

test("metadata scans cap concurrency, reject broken media and retain input order", async () => {
  let busy = 0, peak = 0;
  const files = [8, 0, NaN, 0.2, 2, Infinity, 6].map(url => ({url}));
  const good = await measure(files, false, async n => {
    busy++; peak = Math.max(peak, busy);
    await new Promise(r => setImmediate(r)); busy--; return n;
  }, () => true, () => {});
  assert.equal(peak, 3);
  assert.deepEqual(good.map(t => t.duration), [8,2,6]);
});

test("cancelling stops scheduling probes", async () => {
  let active = true, calls = 0;
  await measure(Array.from({length: 100}, () => ({})), true, async () => {
    calls++; active = false; return 0;
  }, () => active, assert.fail);
  assert.equal(calls, 1);
});
