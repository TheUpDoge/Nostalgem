// Exercise the real file picker, object URLs, metadata probe, tuner and removal without any external network.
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
    localStorage.setItem("nostalgem:expandedCatalog.v1", "true");
    localStorage.setItem("nostalgem:seenVersion", JSON.stringify("999.0.0"));
  });
  await page.route(/^https?:/, async r => {
    const url = r.request().url();
    if (url.startsWith("https://archive.org/")) return r.fulfill({path:fixture("long.mp4"), contentType:"video/mp4"});
    if (!url.startsWith(base)) return r.abort();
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
  async function home() {
    await page.keyboard.press("ArrowRight");
    await page.waitForSelector("#menu .m-item");
    await select("Home Broadcast");
  }
  async function add(kind, files, name, channel) {
    await home();
    const chooser = page.waitForEvent("filechooser");
    await select(kind + " from files");
    await (await chooser).setFiles(files.map(fixture));
    await page.fill("#dialog input", name);
    await page.getByRole("button", {name:"In order", exact:true}).click();
    await page.waitForFunction(n => window.NP.state().channel === n && window.NP.state().mode === "playing", channel);
    assert.equal(await page.evaluate(() => window.NP.state().name), name);
    assert.ok(await page.evaluate(() => document.getElementById("screen").currentSrc.startsWith("blob:")));
  }
  await boot();
  await add("TV", ["test.mp4","long.mp4"], "Family TV", 300);
  assert.deepEqual(await page.evaluate(() => window.NP.programs(300).map(i => i.t)), ["long","test"]);
  await page.keyboard.press("ArrowLeft");
  await page.waitForSelector("#guide .g-cell.focus");
  assert.match(await page.textContent("#guide"), /Family TV/);
  await page.keyboard.press("Escape");
  await add("Radio", ["test.mp3"], "Home FM", 301);
  await home();
  await select("CH 301");
  await select("Remove station");
  await page.getByRole("button", {name:"Remove", exact:true}).click();
  assert.equal(await page.evaluate(() => window.NP.programs(301)), null);
  assert.ok(await page.evaluate(() => !JSON.stringify(localStorage).includes("blob:")));
  await boot();
  assert.equal(await page.evaluate(() => window.NP.programs(300)), null);
  assert.deepEqual(errors, []);
  console.log("Home Broadcast passed TV, guide, radio, removal and session lifetime checks.");
} finally { await browser.close(); }
