import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {defaultDial,defaultSlug,setExpanded,expandedEnabled} from "../web/js/defaults.js";
import {withSpecials} from "../web/js/specials.js";
import {LINK_CHANNELS} from "../web/js/linkout.js";
import {SECRET_STATIONS} from "../web/js/secrets.js";
import {chKey} from "../web/js/util.js";
import {validatePack,packChannelDef} from "../web/js/packs.js";
import {channelForDigits} from "../web/js/dial.js";
import {makeTimeline,slotAt} from "../web/js/schedule.js";

const read = file=>JSON.parse(readFileSync(new URL(file,import.meta.url)));
const DEFAULT_STATIONS = read("../web/data/expanded.json");
setExpanded(DEFAULT_STATIONS);
const base = withSpecials(read("../web/data/lineup.json"));
const builtins = base.channels.concat(LINK_CHANNELS,SECRET_STATIONS);
const specs = Object.values(read("../packs/defaults.json"));

test("default assignments are valid and protect every built-in remote key",()=>{
  const used = new Set(builtins.map(chKey).concat("219"));
  const sources = new Map();
  assert.ok(specs.length>=94);
  for(const pack of specs) {
    assert.deepEqual(validatePack(pack).errors,[]);
    for(const c of pack.channels) {
      assert.ok(!used.has(chKey(c)),c.name);
      used.add(chKey(c));
      const def=packChannelDef(pack.pack,c);
      sources.set(def.slug,def);
    }
  }
  assert.ok(sources.size>=125);
  const dial = builtins.concat(defaultDial(builtins,[]));
  assert.equal(dial.length,builtins.length+DEFAULT_STATIONS.length);
  assert.equal(new Set(dial.map(c=>c.slug)).size,dial.length);
  for(const c of DEFAULT_STATIONS) {
    assert.deepEqual(channelForDigits(dial,chKey(c),false),{...c,expanded:true});
    const def=sources.get(c.slug);
    assert.equal(c.name,def.name);
    assert.ok(c.items.length>0 && c.items.length<=def.maxItems);
    for(const p of c.items) {
      assert.ok(def.items.includes(p.id) && p.d>0 && p.f && p.t);
      assert.match(p.f,c.kind==="audio"?/\.mp3$/i:/\.mp4$/i);
      assert.doesNotMatch([p.id,p.t,p.e,p.f].join(" "),/mad[\W_]*bull[\W_]*34|genocyber|zeorymer|demon[\W_]*city[\W_]*shinjuku|\bakira\b/i);
    }
    assert.ok(slotAt(makeTimeline(c,{epoch:Date.parse(base.epoch),gap:base.gap}),0).item);
  }
});
test("upgrading an imported pack keeps its programs and old slug, without a second copy",()=>{
  for(const [old,n] of [[111,151],[155,167],[172,170],[202,182],[203,183],[204,199]]) {
    const station=DEFAULT_STATIONS.find(c=>c.number===n);
    assert.ok(station,String(n));
    const slug=station.slug.replace(/-\d+$/,"-"+old);
    const saved=Object.freeze({slug,number:old,items:[{t:"Local edit"}]});
    const rows=defaultDial(builtins,[saved]);
    assert.equal(rows.filter(c=>defaultSlug(c.slug)===station.slug).length,1);
    const kept=rows.find(c=>c.slug===slug);
    assert.equal(kept.number,n);
    assert.equal(kept.items,saved.items);
    assert.equal(saved.number,old);
    assert.equal(defaultDial(builtins,rows.filter(c=>c.custom)).find(c=>c.slug===slug).number,n);
  }
});
test("unrelated local channels survive collisions and future built-ins win",()=>{
  const orig=DEFAULT_STATIONS[0];
  const extra={slug:"local",number:orig.number};
  const rows=defaultDial(builtins,[extra,{slug:"other",number:30}]);
  assert.ok(rows.some(c=>c.slug===orig.slug));
  assert.equal(rows.find(c=>c.slug==="other").number,30);
  const dial=builtins.concat(rows);
  assert.equal(new Set(dial.map(chKey)).size,dial.length);
  assert.ok(!dial.some(c=>c.number===219));
  assert.ok(!defaultDial(builtins.concat(extra),[]).some(c=>c.slug===orig.slug));
});

test("switching back to standard removes expanded stations but keeps viewer imports",()=>{
  const local={slug:"own",number:33,items:[]};
  try {
    setExpanded([]);
    assert.equal(expandedEnabled(),false);
    assert.deepEqual(defaultDial(builtins,[local]),[{...local,custom:true}]);
    setExpanded(DEFAULT_STATIONS);
    assert.equal(expandedEnabled(),true);
    assert.equal(defaultDial(builtins,[]).length,125);
  } finally { setExpanded(DEFAULT_STATIONS); }
});
