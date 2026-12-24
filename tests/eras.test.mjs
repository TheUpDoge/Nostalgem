import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ERAS, eraById, eraPage} from "../web/js/eras.js";
import {SPECIALS, withSpecials} from "../web/js/specials.js";
import {makeTimeline,slotAt,programKey} from "../web/js/schedule.js";
import {channelForDigits} from "../web/js/dial.js";
import {chKey} from "../web/js/util.js";
import {compileExclude} from "../web/js/archive.js";
const base = JSON.parse(readFileSync(new URL("../web/data/lineup.json", import.meta.url)));
test("seven receiver choices, independent cabinet switch and safe fallback", () => {
  const prefs = {era:"old-value",cabinet:true,fit:"contain",crt:"heavy"};
  const page = eraPage(prefs, () => {});
  assert.equal(eraById(prefs.era).id, "original");
  assert.equal(new Set(ERAS.map(e=>e.id)).size,7);
  ERAS.forEach((era,i) => {
    page.items()[i].ok();
    assert.equal(prefs.era, era.id);
    assert.equal(page.sub(),era.detail);
  });
  page.items().find(i=>i.label==="Cabinet").left();
  assert.deepEqual(prefs,{era:"sodium",cabinet:false,fit:"contain",crt:"heavy"});
});
test("special stations merge once and defer to refreshed numbers or slugs", () => {
  const one = withSpecials(base), two = withSpecials(one);
  assert.equal(one.channels.length,base.channels.length+SPECIALS.length);
  assert.equal(two.channels.length,one.channels.length);
  assert.equal(new Set(one.channels.map(chKey)).size,one.channels.length);
  const replacement = {number:6,sub:2,slug:"future"};
  const other = withSpecials({channels:[replacement]});
  assert.equal(other.channels.filter(c=>chKey(c)==="062").length,1);
  assert.equal(other.channels[0],replacement);
});
test("every special has unique films or episodes, a dial key, running times and a looping schedule", () => {
  const lineup = withSpecials(base);
  const used = new Set(base.channels.flatMap(c=>c.items.map(programKey)));
  const words=compileExclude(base.exclude), files=compileExclude(base.excludeFiles);
  for (const c of SPECIALS) {
    assert.equal(channelForDigits(lineup.channels,chKey(c),false),c);
    const timeline=makeTimeline(c,{gap:base.gap,epoch:0});
    assert.ok(timeline.total >= 3 * 3600);
    for(const p of c.items) {
      assert.ok(!used.has(programKey(p)),p.id);
      used.add(programKey(p));
      assert.ok(p.t && p.id && p.d>0 && !p.u);
      assert.ok(!words.test(p.t+" "+(p.e||"")) && !files.test(p.f),p.t);
      assert.match(p.f,c.kind==="audio"?/\.mp3$/i:/\.mp4$/i);
      if(c.kind==="video" && p.y) assert.ok(p.y<=1977);
    }
    assert.equal(slotAt(timeline,2500).item,slotAt(timeline,timeline.total*1000+2500).item);
  }
  const book = SPECIALS.find(c=>c.slug==="carpathia");
  assert.equal(book.items.length,27);
  book.items.forEach((p,i)=>assert.equal(Number(p.f.split("_")[1]),i+1));
});

import {reconcileFocus} from "../web/js/ui/menu.js";

test("a station break keeps the same menu control under the remote", () => {
  const entry = label => ({label});
  const watching = ["Pause","Restart","Television eras","Filter quality","Ambience"].map(entry);
  const gap = watching.slice(2);
  const t = {page:{stableLabels:true},focus:3,rows:watching};
  assert.equal(reconcileFocus(t,gap),true);
  assert.equal(gap[t.focus].label,"Filter quality");
  assert.equal(reconcileFocus(t,watching),true);
  assert.equal(watching[t.focus].label,"Filter quality");
  t.focus = 0;
  assert.equal(reconcileFocus(t,gap),false);
});
