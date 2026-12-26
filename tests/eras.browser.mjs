// Test the receiver controls and new dial positions with local media fixtures.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { extname } from "node:path";

const base = "http://127.0.0.1:8080/";
const fixture = name => fileURLToPath(new URL("./fixtures/" + name, import.meta.url));
const root = new URL("../web/", import.meta.url);
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".woff2": "font/woff2" };
const browser = await chromium.launch({args: ["--autoplay-policy=no-user-gesture-required"]});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => {
    window.NostalGemRelayBrokers = [];
    localStorage.setItem("nostalgem:seenVersion", JSON.stringify("999.0.0"));
  });
  const lineup = JSON.parse(await readFile(new URL("data/lineup.json",root),"utf8"));
  lineup.channels.find(ch=>ch.slug==="high-noon").offset = 0;
  await page.clock.setFixedTime(new Date(Date.parse(lineup.epoch)+3000));
  let requests = 0, failCatalog = false;
  await page.route(/^https?:/, async r => {
    const url = r.request().url();
    if (url.startsWith("https://archive.org/")) return r.fulfill({path:fixture("long.mp4"), contentType:"video/mp4"});
    if (!url.startsWith(base)) return r.abort();
    if (url === base+"data/expanded.json") {
      requests++;
      if (failCatalog) return r.fulfill({status:503,body:"offline"});
    }
    if (url === base+"data/lineup.json") return r.fulfill({json:lineup});
    const path = new URL(url).pathname.slice(1) || "index.html";
    try {
      return await r.fulfill({body: await readFile(new URL(path,root)), contentType:types[extname(path)] || "application/octet-stream"});
    } catch { return r.abort(); }
  });
  async function boot() {
    await page.goto(base + "?ch=1");
    await page.waitForFunction(() => window.NP && window.NP.state().app === "on");
    await page.waitForSelector("#boot", {state:"hidden"});
  }
  async function select(label) {
    await page.evaluate(label => {
      const row = Array.from(document.querySelectorAll("#menu .m-item[data-i]")).find(el => el.querySelector(".l").textContent.trim().startsWith(label));
      if (!row) throw Error("Missing " + label + " in " + document.querySelector("#menu").textContent);
      row.click();
    }, label);
  }
  const key = "nostalgem:expandedCatalog.v1";
  const prompt = page.locator('#dialog [aria-label="Enable the expanded catalog?"]');
  const hasStation = () => page.evaluate(() => !!window.NP.programs(167));
  const settings = async () => {
    await page.keyboard.press("o");
    await select("Expanded catalog");
    await prompt.waitFor({timeout:4000});
  };
  await boot();
  await prompt.waitFor({timeout:5000});
  assert.equal(await hasStation(),false);
  assert.equal(requests,0);
  assert.equal(await prompt.locator("button.focus").textContent(),"No");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),"false");
  await boot();
  await page.waitForTimeout(1400);
  assert.equal(await prompt.isVisible(),false);
  assert.equal(requests,0);
  await settings();
  failCatalog = true;
  await prompt.getByRole("button",{name:"Yes",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("#dialog .d-status").textContent.includes("unavailable"));
  assert.equal(await hasStation(),false);
  failCatalog = false;
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),"false");
  await settings();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.waitForFunction(()=>!!window.NP.programs(167));
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),"true");
  await boot();
  assert.equal(await hasStation(),true);
  for (const n of "167") await page.keyboard.press(n);
  await page.waitForFunction(()=>window.NP.state().channel===167);
  await settings();
  await prompt.getByRole("button",{name:"No",exact:true}).click();
  assert.equal(await hasStation(),false);
  assert.equal(await page.evaluate(()=>window.NP.state().channel),1);
  await settings();
  await prompt.getByRole("button",{name:"Yes",exact:true}).click();
  await page.waitForFunction(()=>!!window.NP.programs(167));
  console.log("Catalog consent, decline, retry, reload and revocation passed.");
  await boot();
  await page.waitForFunction(()=>window.NP.state().mode==="playing");
  await page.keyboard.press("o");
  await select("🎨 Mix with");
  await select("Sin City colors");
  for (const label of ["red + blue", "yellow + cyan", "green", "Clear both filters"]) {
    await select(label);
    const key = await page.evaluate(() => window.NP.state().look.key);
    assert.equal(key, label.startsWith("Clear") ? "off" : label.split(" + ").map(c => "pop-" + c).join("+"));
  }
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  const focus = await page.evaluate(() => {
    const label = () => document.querySelector(".m-item.focus .l").textContent;
    for (let i=0; i<45 && !label().includes("Filter quality"); i++) window.NP.remote("down");
    const before = label();
    document.getElementById("screen").dispatchEvent(new Event("ended"));
    window.NP.remote("right");
    return [before,label(),window.NP.state().mode,window.NP.state().look.quality];
  });
  assert.match(focus[0],/Filter quality/);
  assert.deepEqual(focus.slice(1),[focus[0],"gap","full"]);
  await page.keyboard.press("Escape");
  console.log("Filter quality retained focus when playback controls disappeared.");
  await page.keyboard.press("e");
  await page.waitForSelector(".menu.place-eras");
  for (const id of ["walnut","silver","cable","orbit","neon","sodium"]) {
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal(await page.getAttribute("#tv","data-era"),id);
    const [screen,deck] = await Promise.all(["#screen",".cabinet"].map(s => page.locator(s).boundingBox()));
    assert.ok(screen.width > 0 && screen.height > 0);
    assert.ok(screen.x + screen.width <= deck.x + 1 || screen.y + screen.height <= deck.y + 1,id);
  }
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  assert.ok(await page.isHidden(".cabinet"));
  await page.keyboard.press("Escape");
  await boot();
  assert.equal(await page.getAttribute("#tv","data-era"),"sodium");
  assert.ok(await page.isHidden(".cabinet"));
  await page.keyboard.press("e");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await select("Cabinet");
  await select("Watch TV");
  await page.locator(".cabinet [data-set=chup]").click();
  await page.waitForFunction(() => window.NP.state().channel === 2);
  assert.equal(await page.textContent(".dial-number"),"02");
  for (const [key,name] of [["062","Case Files"],["063","Marquee Matinee"],["064","The Locked Room"],["072","After Midnight"],["092","Slapstick Cinema"],["033","Frontier Justice"],["034","Saddle Classics"],["052","Sherwood Forest"],["053","Flash Gordon TV"],["065","Baker Street"],["066","Mr. Wong Mysteries"],["073","Monster Matinee"],["074","Future Reel"],["153","Shop Class"],["154","Gulf Wire"],["155","Open Water"],["203","The Raven"],["204","Carpathia"]]) {
    for (const n of key) await page.keyboard.press(n);
    await page.waitForFunction(want => window.NP.state().name === want,name,{timeout:4500});
    console.log("Tuned " + key + " " + name);
  }
  await page.keyboard.press("g");
  await page.waitForSelector(".g-cell.focus");
  assert.match(await page.textContent("#guide"),/Carpathia/);
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:390,height:844});
  await page.keyboard.press("e");
  await select("Watch TV");
  assert.ok(await page.evaluate(() => Array.from(document.querySelectorAll(".cabinet button")).every(el=>el.getBoundingClientRect().right<=innerWidth)));
  await page.setViewportSize({width:1280,height:720});
  await page.keyboard.press("e");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  assert.equal(await page.getAttribute("#tv","data-era"),"original");
  for (const [key,name] of [["151","Nickelodeon: SNICK Night"],["167","Saturday Night Live"],["170","Dragon Ball Z Kai"],["182","The Addams Family"],["183","The Munsters"],["199","Dick Van Dyke"]]) {
    for (const digit of key) await page.keyboard.press(digit);
    await page.waitForFunction(expected=>window.NP.state().name===expected,name,{timeout:4500});
  }
  await page.keyboard.press("o");
  await select("Recent channels");
  await select("CH 183");
  await page.waitForFunction(()=>window.NP.state().name==="The Munsters");
  await boot();
  await page.waitForFunction(()=>window.NP.state().mode==="playing");
  await page.keyboard.press("o");
  await select("Program source");
  await page.waitForSelector("#dialog .link-qr svg",{timeout:5000});
  assert.match(await page.getAttribute("#dialog a","href"),/^https:\/\/archive\.org\/details\//);
  assert.deepEqual(errors, []);
  console.log("Receiver controls, built-ins, default packs, recent channels and source QR passed.");
} finally { await browser.close(); }
