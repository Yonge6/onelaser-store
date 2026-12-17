/* The machine product pages (templates kept in theme-patches/, written by scripts/pdp-templates.py).
   Stops: a card that opens nothing, a page that grows long again, a wrong machine's picture, a second buy bar,
   and a ship date that has gone by. Run by npm run theme. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const fails = [];
const read = (f) => readFileSync(f, "utf8");
const names = readdirSync("theme-patches").filter((f) => /^product\..+\.json$/.test(f));
if (names.length < 13) fails.push(`theme-patches holds ${names.length} machine templates, expected 13: run scripts/pdp-templates.py`);

for (const name of names) {
  const say = (m) => fails.push(`${name}: ${m}`);
  const text = read(`theme-patches/${name}`);
  const { sections, order } = JSON.parse(text.replace(/^\s*\/\*[\s\S]*?\*\//, ""));
  if (order.length > 25) say(`${order.length} sections, Shopify allows 25: switch one off and drop it in pdp-templates.py`);
  if (new Set(order).size !== order.length) say("the order names a section twice, which Shopify refuses");
  for (const k of order) if (!sections[k]) say(`the order names "${k}", which is not in the file`);
  const hl = sections.os26_highlights;
  if (!hl || !order.includes("os26_highlights")) { say("the highlight cards (os26_highlights) are missing, so every long section shows on the page"); continue; }
  const cards = hl.block_order.map((k) => hl.blocks[k].settings);
  if (cards.length !== 8) say(`${cards.length} cards; two rows of four need 8`);
  if (hl.disabled || hl.block_order.some((k) => hl.blocks[k].disabled)) say("the highlight cards, or one of them, are switched off: their sections would be out of reach");
  const opened = new Set();
  for (const c of cards) {
    if (!c.image?.startsWith("shopify://shop_images/")) say(`card "${c.title}" has no picture`);
    if (c.title.length > 27) say(`card title "${c.title}" is over 27 characters and breaks into three lines on a phone`);
    for (const k of c.sections.split(",")) {
      if (!sections[k] || !order.includes(k)) say(`card "${c.title}" opens "${k}", which this page does not have`);
      else if (sections[k].disabled) say(`card "${c.title}" opens "${k}", which is switched off`);
      if (opened.has(k)) say(`"${k}" is opened by two cards; the sheet can hold it once`);
      opened.add(k);
    }
  }
  const main = Object.values(sections.main.blocks);
  if (main.some((b) => b.type === "product_configuration" && !b.disabled)) say("the configuration box is on again; it repeats the choice and price of the buy bar");
  if (/Expected dispatch|Dispatch timing/.test(text)) say('says "dispatch": American buyers read "ship date"');
  if (/through-feed/.test(text)) say('says "through-feed": the word used on every other page is "pass-through"');
}
if (/Hydra-PC__20\.jpg/.test(read("theme-patches/product.hydra-16-new.json"))) fails.push("product.hydra-16-new.json shows the Hydra 9 (Hydra-PC__20.jpg): use hydra-16-gen1-features.jpg");

const css = read("src/shopify/pdp.css");
if (!/:has\(\.os26-bar\) :is\(\.sticky-cart-bar, \.ewck-s-atc-w\) \{ display: none !important/.test(css)) fails.push("pdp.css no longer hides the other two buy bars (.sticky-cart-bar, .ewck-s-atc-w)");
if (!css.includes(".official-package__monthly")) fails.push("pdp.css no longer hides the monthly price without interest (.official-package__monthly)");
const ship = read("theme-patches/onelaser-delivery-estimate.liquid");
if (!/os26_ship_day/.test(ship) || !/os26_today/.test(ship)) fails.push("onelaser-delivery-estimate.liquid shows a ship date that has gone by again (os26_ship_day / os26_today are gone)");

const script = read("src/shopify/pdp.js") + read("shopify-theme/snippets/os26-chrome.liquid");
const section = read("shopify-theme/sections/os26-pdp-highlights.liquid");
if ((script.match(/os26-pdp-off/g) || []).length < 2 || !section.includes("html:not(.os26-pdp-off)") || !section.includes("{%- if product.type == 'Laser' or request.design_mode -%}"))
  fails.push("sections may be hidden only where the script that opens them runs (product.type == 'Laser', class os26-pdp-off when it fails)");

/* Run on its own output the generator must change nothing: the draft's templates are its output already. */
const dir = mkdtempSync(join(tmpdir(), "os26-pdp-"));
try {
  execFileSync("python3", ["-I", "scripts/pdp-templates.py", "theme-patches", dir], { stdio: "pipe" });
  for (const n of names) if (readFileSync(join(dir, n), "utf8") !== read(`theme-patches/${n}`)) fails.push(`${n}: scripts/pdp-templates.py makes something else of it when run again; run it and keep its output`);
} catch (e) {
  fails.push(`scripts/pdp-templates.py stops when run on its own output: ${e.stderr || e.message}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

if (fails.length) { console.error("Machine product pages:\n  " + fails.join("\n  ")); process.exit(1); }
console.log(`machine product pages: ${names.length} templates fine`);
