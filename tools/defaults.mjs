// Build a static schedule once. No item lookups at TV startup.
// node tools/defaults.mjs <metadata-cache-directory> [--offline]
import {readFileSync, writeFileSync, mkdirSync, existsSync} from "node:fs";
import {join} from "node:path";
import {validatePack, packChannelDef, buildItemsChannel} from "../web/js/packs.js";
import {metadataUrl,compileExclude} from "../web/js/archive.js";
import {withSpecials} from "../web/js/specials.js";
import {SECRET_STATIONS} from "../web/js/secrets.js";
import {LINK_CHANNELS} from "../web/js/linkout.js";
import {chKey} from "../web/js/util.js";

const cache = process.argv[2];
if (!cache) throw Error("Supply a directory for cached Archive metadata outside web/");
mkdirSync(cache,{recursive:true});
const read = path => JSON.parse(readFileSync(path,"utf8"));
const base = withSpecials(read("web/data/lineup.json"));
const packs = read("packs/defaults.json");
const used = new Set(base.channels.concat(SECRET_STATIONS,LINK_CHANNELS).map(chKey));
used.add("219");
const specs = [];
for (const [file,pack] of Object.entries(packs)) {
  const check = validatePack(pack);
  if (!check.ok) throw Error(file + ": " + check.errors.join(", "));
  for (const c of pack.channels) {
    if (used.has(String(c.number))) throw Error("Reserved or duplicate digits " + c.number);
    used.add(String(c.number));
    const def = packChannelDef(pack.pack,c);
    if (!def.items || def.urls || def.sources) throw Error("Expected explicit Archive IDs in " + file);
    specs.push({file,def,number:c.number});
  }
}
specs.sort((a,b)=>a.number-b.number);
const ids = [...new Set(specs.flatMap(s=>s.def.items))];
// Files in this item were labeled MP4 but returned Matroska headers.
// Keep the original ID in the catalog for future rechecks.
const incompatible = new Set(["s-01-e-02-babysitter-blues-vall-hallens-room-dream-machine"]);
const licenses = new Set(), aired = new Set();
const missing = new Set(), unavailable = new Set();
async function metadata(url) {
  const id = decodeURIComponent(url.split("/").pop());
  if (!/^[a-zA-Z0-9_.-]+$/.test(id) || id.startsWith(".")) throw Error("Invalid Archive ID");
  const local = join(cache,id);
  if (!existsSync(local)) {
    if (process.argv.includes("--offline")) { missing.add(id); return null; }
    const res = await fetch(metadataUrl(id), {signal:AbortSignal.timeout(30000)});
    if (!res.ok && res.status !== 404) throw Error(id+" HTTP "+res.status);
    writeFileSync(local,JSON.stringify(res.ok ? await res.json() : {}));
  }
  const meta = read(local);
  if (meta.is_dark || !meta.metadata || !meta.files || String(meta.metadata["access-restricted-item"])==="true") {
    unavailable.add(id);
    return null;
  }
  if (incompatible.has(id)) return null;
  if (meta.metadata.licenseurl) licenses.add(id);
  return meta;
}
// A curated ID list has its own years and may name complete series or
// editions. Keep content exclusions separate from discovery heuristics.
const formats = new Set(["rarbg","yify","yts","brrip","bdrip","webrip","web-dl","hdrip","dvdrip","dvd rip","bluray","blu-ray","bd rip","x265","hevc","complete series","full series","torrent"]);
const exclude = base.exclude.filter(x=>!formats.has(x)).concat(["mad bull 34","mad-bull-34","genocyber","zeorymer","demon city shinjuku","akira"]);
const reject = compileExclude(exclude.concat(base.excludeDescription));
const stations = [], index = [], failures = [];
for (const {file,number,def} of specs) {
  const {slug,name,tagline,icon,color,kind} = def;
  const result = await buildItemsChannel(def.items,def,{
    fetchJson:metadata,exclude,excludeDescription:base.excludeDescription,
    maxYear:null,concurrency:4,log:msg=>failures.push(msg)
  });
  const items = result.items.filter(p=>!reject.test([p.t,p.e,p.f].join(" ")));
  const scheduled = [...new Set(items.map(p=>p.id))];
  scheduled.forEach(id=>aired.add(id));
  index.push([number,name,file,items.length, scheduled.filter(id=>licenses.has(id)).length+"/"+scheduled.length]);
  if (items.length) stations.push({slug,number,name,tagline,icon,color,kind,items});
}
if(failures.length) throw Error(failures.join("\n"));
console.log({ids:ids.length, missing:missing.size, unavailable:unavailable.size, stations:stations.length, programs:stations.reduce((n,c)=>n+c.items.length,0)});
console.log("No programs",index.filter(row=>!row[3]).map(row=>row[0]));
if(missing.size) process.exit(1);
const rows = index.map(([n,name,file,count,rights])=>"| "+[n,name.replaceAll("|","&#124;"),file,count,rights].join(" | ")+" |");
writeFileSync("packs/PACK-INDEX.md",[
  "# Default channel packs","",
  Object.keys(packs).length+" packs · "+index.length+" dial assignments · "+stations.length+" scheduled stations · "+ids.length+" distinct Archive IDs.",
  "", "CH 219 is reserved. Home Broadcast uses 300–399. Zero-program entries retain their assignments for source repair and stay off the dial.",
  "", "Edit defaults.json and run `node tools/defaults.mjs /path/to/fresh-cache` from the repository root. Review the diff and run `npm test`. The daily YouTube job is independent.",
  "", "## Source review","",
  "The last column counts distinct scheduled Archive items with a license URL over total scheduled items. Across all stations, "+[...aired].filter(id=>licenses.has(id)).length+" of "+aired.size+" items include this field. Metadata alone cannot confirm rights or suitability. Check the original listing from Menu → Program source.",
  "", "The original 94 packs used 1,266 unique IDs. Additional sources cover G.I. Joe, MacGyver, Jem and the Holograms, The Golden Girls and Dexter’s Laboratory. Personal notes are omitted.",
  "", "| CH | Station | Source pack | Programs | License URLs |","|---:|---|---|---:|---:|",...rows,"",
  "## Incompatible media containers","",...[...incompatible].map(id=>"- \`"+id+"\`"),"",
  "## Unavailable or restricted Archive items","",...[...unavailable].sort().map(id=>"- `"+id+"`"),""
].join("\n"));
writeFileSync("web/js/default-stations.js","// Generated by tools/defaults.mjs from packs/defaults.json. Metadata only.\nexport const DEFAULT_STATIONS = [\n"+stations.map(c=>JSON.stringify(c)).join(",\n")+"\n];\n");
