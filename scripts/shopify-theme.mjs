/* Builds the files of the redesign for the 1laser.com Shopify theme into shopify-theme/ (npm run theme):
   the page script and stylesheet (vite.shopify.config.mjs) plus the pictures in public/assets, all named "os26-…". */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { transformSync } from "esbuild";
import postcss from "postcss";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { PLACES, scopeChromeCss, tied } from "./scope-chrome-css.mjs";
import { firstCss, wordsOf } from "./first-css.mjs";
import { cartSnippets } from "./cart-drawer-snippets.mjs";
import { COMING_SOON } from "../src/data/site.js";
import { SISTERS } from "../src/data/supplies.js";
import { ROW_GROUPS, SPEC_WORDS } from "../src/data/compare.js";
import { REFURB_LIST_POINTS, REFURB_NOT, REFURB_MODELS, REFURB_POINTS, REFURB_WORDS } from "../src/data/refurb.js";

const out = "shopify-theme/assets";
// a picture put straight into the theme's folder is lost here, and the page that names it stays without: it is told at the end
const dropped = execFileSync("git", ["ls-files", "--others", "--", out], { encoding: "utf8" }).split("\n").map((f) => f.split("/").pop()).filter((f) => /^os26-.*\.(jpe?g|png|webp|svg|mp4)$/.test(f));
for (const f of readdirSync(out)) if (f.startsWith("os26-")) rmSync(join(out, f));
execFileSync("npx", ["vite", "build", "-c", "vite.shopify.config.mjs"], { stdio: "inherit" });

/* The page script's parts (src/shopify/boot.js). Shopify adds "?v=…" only to addresses written in Liquid, and visitors' browsers keep
   a file without one: each part is asked for by the others with this build's own mark, so nobody mixes two builds. Every
   request for a part must be the same address (the browser runs a second address as a second copy), hence one mark for all. */
const PARTS = readdirSync(out).filter((f) => /^os26-(app|core|part-[\w-]+)\.js$/.test(f));
{
  const text = Object.fromEntries(PARTS.map((f) => [f, readFileSync(join(out, f), "utf8")]));
  const mark = createHash("sha256").update(PARTS.map((f) => text[f]).join("\n")).digest("hex").slice(0, 12);
  for (const f of PARTS) {
    const code = text[f].replace(/(["'`])\.\/(os26-[\w-]+\.js)\1/g, (_, q, to) => {
      if (to === "os26-app.js") throw new Error(`theme build: assets/${f} imports os26-app.js. Its address on the page carries Shopify's own version, so the page script would start twice. Move what ${f} needs out of src/shopify/boot.js.`);
      if (!PARTS.includes(to)) throw new Error(`theme build: assets/${f} asks for ${to}, which the build did not make.`);
      return `"./${to}?v=${mark}"`;
    });
    writeFileSync(join(out, f), code);
  }
  {
    // what boot.js fetches before it runs a part (FILES there): the part, and everything it imports at its top
    const tops = (f) => [...text[f].matchAll(/(?:from|import)\s*["'`]\.\/(os26-[\w-]+\.js)["'`]/g)].map((m) => m[1]);
    const all = (f, seen = new Set()) => { if (!seen.has(f)) { seen.add(f); tops(f).forEach((x) => all(x, seen)); } return [...seen]; };
    const asked = [...text["os26-app.js"].matchAll(/import\(["'`]\.\/(os26-[\w-]+\.js)["'`]\)/g)].map((m) => m[1]);
    const lists = JSON.stringify(Object.fromEntries([...new Set(asked)].map((f) => [f, all(f).map((x) => `${x}?v=${mark}`)])));
    const app = readFileSync(join(out, "os26-app.js"), "utf8"), cut = app.split(/["'`]@@27@@["'`]/);
    if (cut.length !== 2 || !asked.length) throw new Error("theme build: src/shopify/boot.js has no single place for its parts' files (FILES).");
    writeFileSync(join(out, "os26-app.js"), cut.join(JSON.stringify(lists)));
  }
  const at = (f) => `{{ '${f}' | asset_url | split: '?' | first }}?v=${mark}`;
  const small = (f, loader) => transformSync(readFileSync(`src/shopify/${f}`, "utf8"), { loader, minify: true, target: ["es2017", "safari15"], legalComments: "none" }).code.trim();
  writeFileSync("shopify-theme/snippets/os26-waiting.liquid", `{% doc %}
  Written by scripts/shopify-theme.mjs (npm run theme) from src/shopify/waiting.css and waiting.js. Do not edit by hand.
  In <head> of every page: a picture on its way shows as a block of colour with a light passing over it, then fades in.
{% enddoc %}
<style>${small("waiting.css", "css")}</style>
<script>${small("waiting.js", "js")}</script>
`);
  writeFileSync("shopify-theme/snippets/os26-script.liquid", `{% doc %}
  Written by scripts/shopify-theme.mjs (npm run theme). Do not edit by hand.
  The page script (src/shopify/boot.js) and, ahead of it, the part every page needs. "High", because the page answers to taps
  only once they are there: the store's apps ask for some twenty files of their own at the same time.
{% enddoc %}
<script>${transformSync(readFileSync("src/shopify/early.js", "utf8"), { minify: true, target: "es2017", legalComments: "none" }).code.trim()}</script>
{%- comment -%} "preload", not "modulepreload": some browsers remember a module that failed there and never run it again (src/shopify/boot.js) {%- endcomment -%}
<link rel="preload" as="script" crossorigin href="${at("os26-core.js")}" fetchpriority="high">
<script type="module" src="{{ 'os26-app.js' | asset_url }}" fetchpriority="high" onerror="(function again(src,n){setTimeout(function(){var s=document.createElement('script');s.type='module';s.src=src+'&again='+n;s.onerror=function(){if(n<6)again(src,n+1)};document.head.appendChild(s)},n*1500)})(this.src,1)"></script>
`);
}

/* Poppins is named by snippets/os26-fonts.liquid, with the addresses the pages also ask for ahead. The stylesheet's own names lead to
   the same files at other addresses: every weight was fetched twice. */
writeFileSync(join(out, "os26-style.css"), readFileSync(join(out, "os26-style.css"), "utf8").replace(/@font-face\{font-family:Poppins;[^}]*\}/g, ""));

/* The same stylesheet once more for the pages of the old theme that carry only the new menu and footer
   (snippets/os26-chrome.liquid): tied to our own places, so the two designs cannot restyle each other. */
{
  const chrome = scopeChromeCss(readFileSync(join(out, "os26-style.css"), "utf8"));
  // every rule must name one of our places; a rule that does not would restyle the old page around the menu
  const free = [];
  postcss.parse(chrome).walkRules((rule) => {
    for (let up = rule.parent; up && up.type !== "root"; up = up.parent) if (up.type === "atrule" && /keyframes$/.test(up.name)) return;
    for (const sel of rule.selectors) if (!tied(sel)) free.push(sel);
  });
  if (free.length) throw new Error(`theme build: ${free.length} rule(s) of os26-chrome.css are not tied to ${PLACES.join(" / ")} and would restyle the old theme's pages, e.g. "${free.slice(0, 3).join('", "')}". Fix scopeSelector in scripts/scope-chrome-css.mjs.`);
  writeFileSync(join(out, "os26-chrome.css"), chrome);
}

/* Prices come from the store in the visitor's currency, so the label next to them must too: cur() in src/shopify/shop.js
   (its "USD" is the only one allowed in the page script, as the fallback when the store's data is missing). */
{
  const fixed = (PARTS.map((f) => readFileSync(join(out, f), "utf8")).join("\n").match(/USD/g) || []).length;
  if (fixed !== 1) throw new Error(`theme build: the page script holds "USD" ${fixed} times, expected once (the fallback in cur()). A price label written by hand shows the wrong currency in another market: use cur() from src/shopify/shop.js.`);
}

/* Theme assets are one flat folder: "front/cobra-8-front.webp" → "os26-front-cobra-8-front.webp" (shopAssetName in src/shopify/shop.js).
   "pay" (payment icons) belongs to the preview's cart; the store draws its own express buttons. */
const SKIP = new Set(["pay", "wiki-hero-lineup.jpg"]);
const walk = (dir, prefix = "") => {
  for (const f of readdirSync(dir)) {
    if (!prefix && SKIP.has(f)) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, `${prefix}${f}-`);
    else cpSync(p, join(out, `os26-${prefix}${f}`));
  }
};
walk("public/assets");
/* Files written by hand, sent without their comments and spaces: a visitor waits for every byte of them. */
const slim = (from, to) => writeFileSync(join(out, to), transformSync(readFileSync(from, "utf8"), { loader: from.endsWith(".css") ? "css" : "js", minify: true, target: "es2020", legalComments: "none" }).code);
/* The old theme's machine pages (snippets/os26-chrome.liquid loads both there only). */
for (const f of ["pdp.css", "pdp.js"]) slim(join("src/shopify", f), `os26-${f}`);
/* The 360° view of a machine's picture area (snippets/os26-spin.liquid) and each machine's turning pictures. */
for (const f of ["spin.css", "spin.js"]) slim(join("src/shopify", f), `os26-${f}`);
for (const set of readdirSync("src/shopify/spin")) for (const f of readdirSync(join("src/shopify/spin", set))) cpSync(join("src/shopify/spin", set, f), join(out, `os26-spin-${set}-${f}`));
/* Policies and terms (snippets/ol-shipping-policy.liquid), and the Help Center under the name the team's kb- sections load. */
slim("src/shopify/doc.css", "os26-doc.css");
slim("src/shopify/kb.css", "kb-help-center.css");
/* The team's own pages: support hub, demo hosts, trade-up, education… (snippets/os26-chrome.liquid lists them). */
slim("src/shopify/pages.css", "os26-pages.css");
/* The store's cart page (/cart). */
slim("src/shopify/cart.css", "os26-cart.css");
/* The store's cart drawer on the redesign's own pages (snippets/os26-cart-drawer.liquid). */
slim("src/shopify/cart-drawer.css", "os26-cart-drawer.css");
/* Languages other than English: one file each, fetched when a visitor picks that language (src/shopify/lang.js). */
for (const code of ["zh", "ja", "es", "fr", "de"]) {
  const dict = (await import(pathToFileURL(resolve(`src/locales/${code}.js`)).href)).default;
  writeFileSync(join(out, `os26-locale-${code}.js`), `window.__OS26_LOCALE__=Object.assign(window.__OS26_LOCALE__||{},{${code}:${JSON.stringify(dict)}});\n`);
}
/* A product page's own words in each language (src/locales/pages/<page>/<code>.json): one file per page and language,
   fetched only on that page when a visitor picks that language (src/shopify/pagetext.js). */
for (const page of readdirSync("src/locales/pages")) {
  for (const code of ["zh", "ja", "es", "fr", "de"]) {
    const words = JSON.parse(readFileSync(`src/locales/pages/${page}/${code}.json`, "utf8"));
    writeFileSync(join(out, `os26-pagetext-${page}-${code}.js`), `window.__OS26_PAGETEXT__=Object.assign(window.__OS26_PAGETEXT__||{},{${JSON.stringify(`${page}:${code}`)}:${JSON.stringify(words)}});\n`);
  }
}
/* Each picture's and each language file's address with its version, for the page script (shopData().files in src/shopify/shop.js). */
const pics = readdirSync(out).filter((f) => !f.startsWith("os26-spin-")).filter((f) => /\.(jpe?g|png|webp|svg)$/.test(f) || /^os26-(locale|pagetext)-[\w-]+\.js$/.test(f)).sort();
writeFileSync("shopify-theme/snippets/os26-assets.liquid", `{% doc %}\n  Written by scripts/shopify-theme.mjs (npm run theme). Do not edit by hand.\n{% enddoc %}\n{${pics.map((f) => `${JSON.stringify(f)}:{{ '${f}' | asset_url | json }}`).join(",")}}\n`);
console.log(`${readdirSync(out).length} theme assets in ${out}`);
const cleared = dropped.filter((f) => !readdirSync(out).includes(f));
if (cleared.length) { console.error(`put into ${out} by hand and cleared by this build: ${cleared.join(", ")}. A picture belongs in public/assets/<folder>/<name>, from where it comes here as os26-<folder>-<name>`); process.exitCode = 1; }

/* ---------- pages drawn ahead of time ----------
   The same components are drawn here, without a browser, into theme snippets, so a visitor sees the page before the
   page script has loaded (the script then takes over). Two things are never baked in:
   - prices: each card's price is printed by the theme itself (snippets/os26-card-price.liquid, written below);
   - the campaign: every snippet holds a "during the sale" and an "after the sale" drawing, and the theme picks by today's date. */
execFileSync("npx", ["vite", "build", "-c", "vite.shopify.config.mjs", "--ssr", "src/shopify/ssr.jsx"], { stdio: "inherit" });
const realNow = Date.now;
const drawAt = async (time, tag) => { Date.now = () => time; try { return (await import(pathToFileURL(resolve("node_modules/.os26-ssr/ssr.js")).href + `?${tag}`)).draw(); } finally { Date.now = realNow; } };
const ends = Date.parse((await drawAt(realNow(), "probe")).endsAt);
const during = await drawAt(ends - 36e5, "during");
const after = await drawAt(ends + 36e5, "after");
if (!during.saleOn || after.saleOn) throw new Error("theme build: the campaign end date did not switch the drawing (saleOn). Check promo.endsAt and saleOn in src/data/site.js.");

/* Static HTML → Liquid: asset markers become asset_url, price placeholders become the price snippet, anything else that
   looks like Liquid is wrapped in raw. */
const raw = (html) => (/\{\{|\{%/.test(html) ? `{% raw %}${html}{% endraw %}` : html);
/* React writes a <link rel="preload"> for every picture that is not marked "lazy". In a drawing the picture itself stands a few
   lines below, so the link only pushes it in front of what the visitor sees first. */
const liquid = (html) => html.replace(/<link rel="preload" as="image"[^>]*>/g, "")
  .split(/(@@ASSET:[^@]+@@\??|<p class="ih-card-price" data-os26-price="[^"]+" data-os26-kind="[^"]+"><\/p>|<span data-os26-add="[^"]+" class="[^"]*" title="[^"]*"><\/span>)/)
  .map((part) => {
    // asset_url already carries "?v=…", so a size added after it ("?width=700") continues with "&"
    const asset = /^@@ASSET:([^@]+)@@(\?)?$/.exec(part);
    if (asset) return `{{ '${asset[1]}' | asset_url }}${asset[2] ? "&amp;" : ""}`;
    const price = /data-os26-price="([^"]+)" data-os26-kind="([^"]+)"/.exec(part);
    if (price && part.startsWith("<p ")) return `{% render 'os26-card-price', p: all_products['${price[1]}'], machine: ${price[2] === "machine"} %}`;
    const add = /^<span data-os26-add="([^"]+)" class="([^"]*)" title="([^"]*)">/.exec(part);
    if (add) return `{% render 'os26-add', p: all_products['${add[1]}'], box: '${add[2]}', look: '${add[3]}' %}`;
    return raw(part);
  }).join("");
const NOTE = "{% doc %}\n  Written by scripts/shopify-theme.mjs (npm run theme) from the redesign's own components. Do not edit by hand:\n  change the component in the onelaser-store repository and run the build again.\n{% enddoc %}\n";
const bySale = (a, b) => `{%- assign os26_now = 'now' | date: '%s' | plus: 0 -%}\n{%- if os26_now < ${Math.floor(ends / 1000)} -%}\n${a}\n{%- else -%}\n${b}\n{%- endif -%}\n`;
/* The promo bar can be closed for the visit: hide it at once in that case, and reserve its room otherwise. */
const promoState = `<script>(function(c){try{if(sessionStorage.getItem('onelaser-promo-closed')==='1'){c.add('os26-nopromo');return}}catch(e){}c.add('has-promo')})(document.documentElement.classList)</script>`;
const snip = (name, body) => { const text = NOTE + body; if (Buffer.byteLength(text) > 250000) throw new Error(`theme build: snippets/${name}.liquid is ${Buffer.byteLength(text)} bytes; Shopify allows 256 KB per file. Split the drawing into two snippets.`); writeFileSync(`shopify-theme/snippets/${name}.liquid`, text); };
/* The drawn header is tightened to its words and the screen at once, by the same code the page script uses
   (src/components/fitHeader.js), so no button sticks out of the bar while the script is still loading. */
const fitSrc = readFileSync("src/components/fitHeader.js", "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^export /gm, "").replace(/\s*\n\s*/g, "\n").trim();
if (/\b(import|export)\b|<\/|\{\{|\{%/.test(fitSrc)) throw new Error("theme build: src/components/fitHeader.js must stay plain (no import, no other export form, no '</', no Liquid marks): it is also written into snippets/os26-pre-header.liquid as a script.");
const fitNow = `<script>(function(){${fitSrc}\nvar bar=document.querySelector("#os26-header .site-header-bar");if(bar)fitHeader(bar)})()</script>`;
snip("os26-pre-header", `{%- if home -%}\n${bySale(promoState + liquid(during.headerHome), liquid(after.headerHome))}{%- else -%}\n${bySale(promoState + liquid(during.header), liquid(after.header))}{%- endif -%}\n${fitNow}\n`);
snip("os26-pre-home-sale", liquid(during.home));
snip("os26-pre-home-regular", liquid(after.home));
snip("os26-pre-home", bySale("{% render 'os26-pre-home-sale' %}", "{% render 'os26-pre-home-regular' %}"));
if (during.footer !== after.footer) throw new Error("theme build: the footer differs during and after the campaign; write both drawings (bySale) for os26-pre-footer.");
snip("os26-pre-footer", liquid(during.footer));
if (during.settings !== after.settings) throw new Error("theme build: the laser settings page differs during and after the campaign; it has no campaign part, so draw it once.");
/* All six laser powers are drawn (every value readable before the script starts), more than one file may hold: two
   halves, cut between two powers, which os26-pre-settings renders one after the other. */
{
  const cut = during.settings.split('<div class="lset-list"');
  const half = Math.ceil(cut.length / 2);
  snip("os26-pre-settings-1", liquid(cut.slice(0, half).join('<div class="lset-list"')));
  snip("os26-pre-settings-2", liquid('<div class="lset-list"' + cut.slice(half).join('<div class="lset-list"')));
  snip("os26-pre-settings", "{% render 'os26-pre-settings-1' %}{% render 'os26-pre-settings-2' %}\n");
}
/* The listing pages (sections/os26-collection.liquid). Drawn without the campaign: a card's price is the store's own. The top (title,
   picture, categories, filters) and the bottom stand around the list, which the section fills with the store's products. */
const listPics = {};
{
  const { lists } = during;
  if (JSON.stringify(lists) !== JSON.stringify(after.lists)) throw new Error("theme build: the listing pages differ during and after the campaign; they have no campaign part, so draw them once.");
  const GRID = '<div class="il-grid">';
  const split = (html, what) => {
    const a = html.indexOf(GRID), b = html.lastIndexOf("</article>");
    if (a < 0 || b < a) throw new Error(`theme build: the listing page "${what}" has no ${GRID} with cards in it (src/pages/Collection.jsx).`);
    let top = html.slice(0, a + GRID.length);
    if (/class="il-n"/.test(top)) throw new Error(`theme build: the listing page "${what}" is drawn with a number of products beside a filter; only the store knows it (PRERENDER in src/pages/Collection.jsx).`);
    const parts = top.split(lists.title);
    const count = parts.at(-1).split(/<p>\d+ (?=items found)/);
    if (parts.length !== 3 || count.length !== 2) throw new Error(`theme build: the listing page "${what}" no longer shows its title twice and "… items found" once before the list.`);
    top = `${liquid(parts[0])}{{ list_title | escape }}${liquid(parts[1])}{{ list_title | escape }}${liquid(count[0])}<p>{{ shown }} ${liquid(count[1])}`;
    // a filter's option only when one of the products answers to it, a group only with an option in it (os26-list-opts)
    top = top.replace(/<div class="il-group"><button[^>]*>(?:(?!<\/button>).)*<\/button><div class="il-group-body">((?:<label><input type="checkbox" name="os26-(price|fit|thick)"(?:(?!<\/label>).)*<\/label>)+)<\/div><\/div>/gs, (group, labels, k) =>
      `{%- if has contains ',${k}-' -%}${group.replace(labels, labels.replace(/<label><input type="checkbox" name="os26-\w+" value="(\w+)"(?:(?!<\/label>).)*<\/label>/gs, (l, id) => `{%- if has contains ',${k}-${id},' -%}${l}{%- endif -%}`))}{%- endif -%}`);
    if (top.replace(/\{%- if has contains ',\w+-\w+,' -%\}<label>/g, "").match(/<label><input type="checkbox" name="os26-(price|fit|thick)"/)) throw new Error(`theme build: the listing page "${what}" draws a filter whatever the collection holds; its markup changed (Group and counted in src/pages/Collection.jsx).`);
    return { top, end: html.slice(b + "</article>".length) };
  };
  const all = Object.entries(lists.keys).map(([h, html]) => [h, split(html, h)]);
  const other = [split(lists.machine, "other machines"), split(lists.accessory, "other accessories"), split(lists.material, "other materials")];
  const end = other[1].end;
  if ([...all.map(([, x]) => x), ...other].some((x) => x.end !== end)) throw new Error("theme build: something stands under the list of one listing page only; os26-collection.liquid prints one end for all.");
  if (end !== "</div></div></div></section>") throw new Error(`theme build: the listing page's end changed to ${end}; change it in sections/os26-collection.liquid too.`);
  const half = Math.ceil(all.length / 2);
  const params = "{%- comment -%} list_title: the collection's own title; shown: how many products the page lists; kind: what they are (os26-list-kind); has: the filter options they answer to (os26-list-opts) {%- endcomment -%}\n";
  const cases = (some) => `{%- case collection.handle -%}\n${some.map(([h, x]) => `{%- when '${h}' -%}${x.top}`).join("\n")}\n`;
  snip("os26-pre-list-1", `${params}${cases(all.slice(0, half))}{%- endcase -%}\n`);
  snip("os26-pre-list-2", `${params}${cases(all.slice(half))}{%- endcase -%}\n`);
  snip("os26-pre-list-other", `${params}{%- if kind == 'machine' -%}${other[0].top}{%- elsif kind == 'material' -%}${other[2].top}{%- else -%}${other[1].top}{%- endif -%}\n`);
  snip("os26-pre-list", `{%- assign os26_drawn = ',${all.map(([h]) => h).join(",")},' -%}{%- assign os26_this = ',' | append: collection.handle | append: ',' -%}
{%- if os26_drawn contains os26_this -%}{% render 'os26-pre-list-1', list_title: collection.title, collection: collection, shown: shown, kind: kind, has: has %}{% render 'os26-pre-list-2', list_title: collection.title, collection: collection, shown: shown, kind: kind, has: has %}{%- else -%}{% render 'os26-pre-list-other', list_title: collection.title, collection: collection, shown: shown, kind: kind, has: has %}{%- endif -%}\n`);
  snip("os26-list-opts", `{%- comment -%} The filter options one product answers to, each followed by a comma (src/pages/Collection.jsx: listOptions, priceRanges) {%- endcomment -%}
{%- assign v = p.variants | where: 'available' | sort: 'price' | first -%}{%- unless v -%}{%- assign v = p.variants | sort: 'price' | first -%}{%- endunless -%}
{%- if v -%}${lists.priceRanges.map((r) => `{%- if v.price >= ${Math.round(r.from * 100)}${r.to == null ? "" : ` and v.price <= ${Math.round(r.to * 100)}`} -%}price-${r.id},{%- endif -%}`).join("")}{%- endif -%}
{%- case p.handle -%}${lists.options.map(([h, o]) => `{%- when '${h}' -%}${o.join(",")},`).join("")}{%- endcase -%}\n`);
  /* What a collection holds, from its first product: the redesign's own list, then the store's product type, then the section's setting. The
     page script gets the same word (window.__OS26__.collection.kind), so both draw the same categories and filters. */
  snip("os26-list-kind", `{%- comment -%} p: the first product listed; other: the kind of one the redesign does not know. Prints machine, accessory or material {%- endcomment -%}
{%- assign os26_h = ',' | append: p.handle | append: ',' -%}
{%- if p.handle == blank or p.type == 'Laser' or ',${lists.kinds.machine.join(",")},' contains os26_h -%}machine
{%- elsif ',${lists.kinds.material.join(",")},' contains os26_h -%}material
{%- elsif ',${lists.kinds.accessory.join(",")},' contains os26_h -%}accessory
{%- else -%}{{ other }}{%- endif -%}\n`);
  for (const [h, html] of Object.entries(lists.keys)) listPics[h] = /<img class="ls-pic" src="@@ASSET:([^@]+)@@"/.exec(html)?.[1];
  const PRICE = '<span class="il-price" data-os26-listprice=""></span>';
  const cards = Object.entries(lists.cards).map(([h, html]) => {
    if (html.split(PRICE).length !== 2) throw new Error(`theme build: the card of ${h} has no place for its price (Card in src/pages/Collection.jsx).`);
    return `{%- when '${h}' -%}${liquid(html).split(PRICE).join("{% render 'os26-list-price', p: p %}").replace(`all_products['${h}']`, "p")}`;
  });
  const third = Math.ceil(cards.length / 2);
  const card = (some) => `{%- case p.handle -%}\n${some.join("\n")}\n{%- endcase -%}\n`;
  snip("os26-pre-card-1", card(cards.slice(0, third)));
  snip("os26-pre-card-2", card(cards.slice(third)));
  snip("os26-list-price", `{%- comment -%} price and compare-at price of the same option: the cheapest one in stock, as the page script shows them {%- endcomment -%}
{%- assign v = p.variants | where: 'available' | sort: 'price' | first -%}{%- unless v -%}{%- assign v = p.variants | sort: 'price' | first -%}{%- endunless -%}
<span class="il-price">{% if p.price_varies %}<span>From</span>{% endif %}<b>{{ v.price | money_without_trailing_zeros }}</b>{% if v.compare_at_price > v.price %}<s>{{ v.compare_at_price | money_without_trailing_zeros }}</s>{% endif %}
{%- if p.available == false -%}{%- capture os26_soon -%}{%- render 'os26-soon', p: p -%}{%- endcapture -%}<i class="ih-card-break" aria-hidden="true"></i><em class="out">{% if os26_soon contains 'soon' %}Coming soon{% else %}Out of stock{% endif %}</em>{%- elsif v.compare_at_price > v.price -%}<i class="ih-card-break" aria-hidden="true"></i><em>Save {{ v.compare_at_price | minus: v.price | money_without_trailing_zeros }}</em>{%- endif -%}</span>\n`);
}
/* The biggest picture of the first view, asked for in <head>: the page itself, with the apps' code in front, takes a second to get
   to it on a slow line. The home page's comes from its own drawing; a machine's is the first of its gallery, with the
   same sizes as snippets/product-thumbnail.liquid (theme-patches), or the browser would fetch two; a listing page's is its banner's. */
{
  const banner = (html) => {
    const [, box] = /<section class="ih-hero"[^>]*>.*?<picture>(.*?)<\/picture>/s.exec(html) || [];
    if (!box) throw new Error("theme build: the home page's banner no longer starts with a <picture>; its first picture cannot be asked for ahead (snippets/os26-first-picture.liquid).");
    const seen = [];
    return [...box.matchAll(/<source media="([^"]+)" srcSet="([^"]+)"|<img src="([^"]+)"/g)].map(([, media, set, src]) => {
      const mine = [...(media ? [media.includes(" and ") ? `(${media})` : media] : []), ...seen.map((m) => `(not ${m})`)].join(" and ");
      if (media) seen.push(media.includes(" and ") ? `(${media})` : media);
      return `<link rel="preload" as="image" href="${set || src}"${mine ? ` media="${mine}"` : ""} fetchpriority="high">`;
    }).join("\n");
  };
  snip("os26-first-picture", `{%- if home -%}\n${bySale(banner(liquid(during.home)), banner(liquid(after.home)))}{%- elsif request.page_type == 'product' and product.type == 'Laser' -%}
  {%- assign os26_pic = product.selected_or_first_available_variant.featured_media | default: product.featured_media -%}
  {%- if os26_pic.media_type == 'image' -%}
    {%- assign os26_widths = '246,493,600,713,823,990,1100,1206,1346,1426,1646,1946' | split: ',' -%}
    {%- capture os26_set -%}{%- for w in os26_widths -%}{%- assign n = w | plus: 0 -%}{%- if n <= os26_pic.preview_image.width -%}{%- unless forloop.first -%}, {% endunless -%}{{ os26_pic.preview_image | image_url: width: n }} {{ n }}w{%- endif -%}{%- endfor -%}{%- endcapture -%}
    <link rel="preload" as="image" imagesrcset="{{ os26_set }}" imagesizes="(min-width: {{ settings.page_width }}px) {{ settings.page_width | minus: 100 | times: 0.55 | round }}px, (min-width: 990px) calc(55.0vw - 10rem), (min-width: 750px) calc((100vw - 11.5rem) / 2), calc(100vw / 1 - 4rem)" fetchpriority="high">
  {%- endif -%}
{%- elsif request.page_type == 'collection' -%}
  {%- case collection.handle -%}
  ${Object.entries(listPics).map(([h, f]) => `{%- when '${h}' -%}<link rel="preload" as="image" href="{{ '${f}' | asset_url }}" fetchpriority="high">`).join("\n  ")}
  {%- endcase -%}
{%- endif -%}
`);
}
/* The Support pages (sections/os26-info.liquid): one drawing each, no campaign part. */
for (const name of Object.keys(during.info)) {
  if (during.info[name] !== after.info[name]) throw new Error(`theme build: the ${name} page differs during and after the campaign; it has no campaign part, so draw it once.`);
  snip(`os26-pre-${name}`, liquid(during.info[name]));
}
/* The old theme's cart drawer gets the redesign's additions (scripts/cart-drawer-snippets.mjs; rendered from
   snippets/cart-drawer.liquid, theme-patches/README.md). */
const cartSnips = cartSnippets(during.drawer, JSON.parse(readFileSync("src/data/catalog.json", "utf8")).products.filter((p) => p.kind === "machine"));
for (const [name, body] of Object.entries(cartSnips)) snip(name, body);

/* Today's price on a card, printed by the theme. Same figures as the page script shows: the cheapest option in stock (price and
   compare-at price), and the monthly estimate from the one formula in src/lib.js (perMonth), passed here as a factor. */
const m = during.monthly;
writeFileSync("shopify-theme/snippets/os26-card-price.liquid", `{% doc %}
  Written by scripts/shopify-theme.mjs (npm run theme). Do not edit by hand.
  Price lines of a home page card, as assets/os26-app.js draws them.
  @param {product} p
  @param {boolean} [machine] - machines also show the monthly estimate
{% enddoc %}
{%- if p.variants.size > 0 -%}
  {%- assign v = p.variants | where: 'available' | sort: 'price' | first -%}{%- unless v -%}{%- assign v = p.variants | sort: 'price' | first -%}{%- endunless -%}
  <p class="ih-card-price">{% if p.price_varies %}<span>From</span>{% endif %}<b>{{ v.price | money_without_trailing_zeros }}</b>{% if v.compare_at_price > v.price %}<s>{{ v.compare_at_price | money_without_trailing_zeros }}</s><span class="ih-card-break" aria-hidden="true"></span><em>Save {{ v.compare_at_price | minus: v.price | money_without_trailing_zeros }}</em>{% endif %}</p>
  {%- if machine -%}<p class="ih-card-monthly">or <b>{{ v.price | times: ${m.factor} | round | money }}</b>/mo for ${m.months} months (est. ${m.apr}% APR)</p>{%- endif -%}
{%- endif -%}
`);
/* The first button of a card before the page script is there: today's stock, and a tap that is heard at once
   (src/shopify/early.js). A product with a booked time leads to its calendar (bookingUrl in src/data/supplies.js). */
snip("os26-add", `{%- comment -%} p: product; box and look: the classes of the button's place and of the button (AddButton in src/components/ui.jsx) {%- endcomment -%}
{%- capture os26_soon -%}{%- render 'os26-soon', p: p -%}{%- endcapture -%}{%- assign os26_h = ',' | append: p.handle | append: ',' -%}
<span class="{{ box }}">{%- if os26_soon contains 'soon' -%}<button type="button" class="{{ look }} soon" disabled>Coming soon</button>
{%- elsif p.available and ',${during.add.booked.join(",")},' contains os26_h -%}<a class="{{ look }}" href="{{ p.url }}#book">${during.add.book}</a>
{%- elsif p.available -%}<a class="{{ look }}" href="{{ p.url }}" data-os26-want="{{ p.handle }}">${during.add.cart}</a>
{%- else -%}<button type="button" class="{{ look }}" disabled>Sold Out</button>{%- endif -%}</span>\n`);
/* Machines not for sale yet (COMING_SOON in src/data/site.js), for the theme's own product page. */
writeFileSync("shopify-theme/snippets/os26-soon.liquid", `{% doc %}
  Written by scripts/shopify-theme.mjs (npm run theme) from COMING_SOON in src/data/site.js. Do not edit by hand.
  Prints "soon" for a machine that is shown but not for sale yet, nothing for every other product.
  @param {product} p
{% enddoc %}
{%- assign os26_key = ',' | append: p.handle | append: ',' -%}
{%- if p.handle != blank and ',${COMING_SOON.join(",")},' contains os26_key -%}soon{%- endif -%}
`);
/* The published figures of a refurbished machine's model (src/data/refurb.js). Values made of words carry data-t, which
   src/shopify/refurb.js puts into the visitor's language; figures read the same everywhere. */
{
  const words = new Set([...SPEC_WORDS, ...REFURB_WORDS, ...ROW_GROUPS.flatMap(([, rows]) => rows)]);
  const safe = (x) => x.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const word = (tag, x) => (words.has(x) ? `<${tag} data-t="${safe(x)}">${safe(x)}</${tag}>` : `<${tag}>${safe(x)}</${tag}>`);
  const tr = (tag, x) => `<${tag} data-t="${safe(x)}">${safe(x)}</${tag}>`; // always put into the visitor's language
  for (const [group] of ROW_GROUPS) words.add(group);
  const models = Object.entries(REFURB_MODELS);
  const point = (m, [label, icon]) => (m.specs[label] ? `<li>{% render 'os26-feature-icon', name: '${icon}' %}<p>${word("b", label)} ${word("span", m.specs[label])}</p></li>` : "");
  writeFileSync("shopify-theme/snippets/os26-refurb-model.liquid", `{% doc %}
  Written by scripts/shopify-theme.mjs (npm run theme) from src/data/refurb.js. Do not edit by hand.
  What is published about the model of a refurbished machine; prints nothing for a model it does not know.
  @param {string} sku - the RMA number
  @param {string} [model] - the "refurb.model" metafield; wins over the RMA number
  @param {string} part - 'list' (short lines), 'points' (lines under the name) 'specs' (every figure, in groups) 'cards' (selling points with a picture) or 'gen' (its generation, where a later one is sold)
{% enddoc %}
{%- assign rf_m = model | default: '' -%}
{%- if rf_m == '' -%}
  {%- comment -%} The model is what stands before the last two parts, site and serial; only a right RMA number counts (the same rule as snippets/os26-refurb-check.liquid). {%- endcomment -%}
  {%- assign rf_bits = sku | split: '-' | reverse -%}{%- assign rf_site = rf_bits[1] -%}{%- assign rf_us = rf_site | slice: 0, 2 -%}{%- assign rf_from = '' -%}
  {%- assign rf_two = rf_site | slice: 2, 9 | prepend: '1' -%}{%- assign rf_two_no = rf_two | plus: 0 | append: '' -%}{%- assign rf_no = rf_bits[0] | plus: 0 -%}{%- assign rf_no_text = rf_no | append: '' -%}
  {%- if rf_us == 'US' and rf_site.size == 4 and rf_two == rf_two_no and rf_no > 999 and rf_no_text == rf_bits[0] -%}
    {%- assign rf_tail = rf_site | append: '-' | append: rf_bits[0] -%}{%- assign rf_keep = sku.size | minus: rf_tail.size | minus: 1 -%}{%- assign rf_from = sku | slice: 0, rf_keep -%}
  {%- endif -%}
  {%- case rf_from -%}
${models.flatMap(([id, m]) => m.rma.map((r) => `  {%- when 'RE-${r}' -%}{%- assign rf_m = '${id}' -%}`)).join("\n")}
  {%- endcase -%}
{%- endif -%}
{%- case rf_m -%}
${models.map(([id, m]) => `{%- when '${id}' -%}
  {%- if part == 'specs' -%}${ROW_GROUPS.map(([group, all]) => [group, all.filter((r) => m.specs[r] && !REFURB_NOT.includes(r))]).filter(([, rows]) => rows.length).map(([group, rows]) => `<details><summary>${word("b", group)}${word("span", m.specs[rows[0]])}</summary><dl>${rows.map((r) => `<div>${word("dt", r)}${word("dd", m.specs[r])}</div>`).join("")}</dl></details>`).join("")}
  {%- elsif part == 'cards' -%}${(m.cards || []).map(([claim, title, text, f]) => { statSync(join(out, `os26-${f}`)); return `<li><img src="{{ 'os26-${f}' | asset_url }}" alt="" loading="lazy"><div>${tr("p", claim)}${tr("h3", title)}${tr("p", text)}</div></li>`; }).join("")}
  {%- elsif part == 'gen' -%}${m.gen || ""}
  {%- else -%}${REFURB_POINTS.slice(0, REFURB_LIST_POINTS).map((x) => point(m, x)).join("")}{%- if part == 'points' -%}${REFURB_POINTS.slice(REFURB_LIST_POINTS).map((x) => point(m, x)).join("")}{%- endif -%}
  {%- endif -%}`).join("\n")}
{%- endcase -%}
`);
}
/* The row of sister products on the material and accessory pages, before the page script starts (src/pages/Supply.jsx, Sisters). */
writeFileSync("shopify-theme/snippets/os26-supply-sisters.liquid", `{% doc %}
  Written by scripts/shopify-theme.mjs (npm run theme) from SISTERS in src/data/supplies.js. Do not edit by hand.
  @param {string} handle
{% enddoc %}
{%- case handle -%}
${SISTERS.map((row) => `  {%- when ${row.map(([h]) => `'${h}'`).join(" or ")} -%}
    <nav class="su-sisters"><div><p>${row.map(([h, n]) => `<a href="/products/${h}"{% if handle == '${h}' %} class="on"{% endif %}>${n}</a>`).join("")}</p></div></nav>`).join("\n")}
{%- endcase -%}
`);
/* Wording of the design preview that must not reach the store: demo notices, the written-quote form that the store does not
   have, and return promises the Refund Policy does not make. Checked in what the build produced (drawn pages and page script). */
const BANNED = ["Design draft", "Email me a written quote", "Try it on real jobs first", "easy returns", "Easy Returns"];
const shipped = [during, after].flatMap((d) => [d.home, d.header, d.headerHome, d.footer]).join("") + Object.values(cartSnips).join("");
const leaked = BANNED.filter((w) => shipped.includes(w));
if (leaked.length) throw new Error(`theme build: the drawn pages still contain preview-only wording: ${leaked.join(" | ")}. Give that text a store version (SHOP ? … : …, wording in SHOP_COPY in src/shopify/shop.js).`);
/* The page script too: what the assistant, popups and the finder say in the store (they are not drawn ahead of time).
   The preview's demo notice and its return and Black Friday promises must not reach it. */
const SCRIPT_BANNED = ["Design draft", "not a live AI", "easy returns", "Easy Returns", "Cyber Monday"];
const script = PARTS.map((f) => readFileSync(join(out, f), "utf8")).join("\n");
const inScript = SCRIPT_BANNED.filter((w) => script.includes(w));
if (inScript.length) throw new Error(`theme build: the page script (assets/os26-app.js, os26-core.js, os26-part-….js) still contains preview-only wording: ${inScript.join(" | ")}. Give that text a store version (SHOP ? … : …, wording in SHOP_COPY in src/shopify/shop.js).`);
/* Return fees: the store's own pages disagree (Refund Policy: 25% restocking fee; XRF product page: 3% payment processing
   fee plus round-trip shipping, both read 2026-12-08), so the new pages name no fee at all and send the reader to the
   Refund Policy. Take this check out only when the store states one figure everywhere. */
const fee = shipped.replace(/<[^>]+>/g, " ").match(/[^.>]{0,60}(restocking|processing fee|cancellation fee|\d+(\.\d+)?\s?%[^.<]{0,40}\bfees?\b)[^.<]{0,40}/i);
if (fee) throw new Error(`theme build: the drawn pages name a return fee ("${fee[0].trim()}"). The store's pages state different fees, so the wording in SHOP_COPY (src/shopify/shop.js) must name none and point to the Refund Policy.`);
/* Nothing of the live store's Support, Community and Contact menus may be missing from the new menu (addresses read from
   www.1laser.com on 2026-12-08; add an address here when the live menu gets a new item). */
const LIVE_MENU = ["/pages/financing", "/blogs/topic", "/pages/knowledge", "/pages/policies", "/products/engineer-1-on-1-training-support", "/pages/after-sales-service",
  "/pages/laser-engraving-community", "/pages/testimonials", "/pages/onelaser-rewards", "/pages/partners", "/pages/contact-us"];
const lost = LIVE_MENU.filter((u) => !during.menuLinks.includes(u));
if (lost.length) throw new Error(`theme build: the Support menu no longer has these addresses of the live store's Support / Community / Contact menus: ${lost.join(", ")}. Add them back to the Support item of nav in src/data/site.js.`);
const stale = [during.home, after.home, during.headerHome, during.header, after.header, during.footer].join("").match(/\$\d[\d,.]*/g) || [];
console.log(`pages drawn ahead of time; dollar figures left in the static drawing (must be campaign or policy copy, never a product price): ${[...new Set(stale)].join(" ") || "none"}`);

/* The rules each page needs at first sight, cut from the full stylesheets (scripts/first-css.mjs, snippets/os26-css.liquid).
   Last, because it reads the finished pages. The home page has a cut of its own: it is the page most visits start on.
   The limits keep a page's first part small: over them, look for what was added to the page's first view. */
{
  const own = (dir) => readdirSync(`shopify-theme/${dir}`).filter((f) => /^os26-.*\.liquid$/.test(f)).map((f) => `shopify-theme/${dir}/${f}`);
  const frame = ["os26-pre-header", "os26-pre-footer"].map((f) => `shopify-theme/snippets/${f}.liquid`);
  const home = /os26-(pre-)?home/;
  const rest = [...own("snippets"), ...own("sections"), "shopify-theme/layout/os26.liquid", "theme-patches/cart-drawer.liquid"];
  const full = (f) => readFileSync(join(out, f), "utf8");
  for (const [name, from, files, most] of [
    ["os26-style-home-first.css", "os26-style.css", [...frame, ...rest.filter((f) => home.test(f) || /layout|cart-drawer|card-price|os26-add|os26-script/.test(f))], 20],
    ["os26-style-first.css", "os26-style.css", rest.filter((f) => !home.test(f)), 32],
    ["os26-chrome-first.css", "os26-chrome.css", [...frame, "shopify-theme/snippets/os26-chrome.liquid"], 10],
  ]) {
    const css = firstCss(full(from), wordsOf(files));
    const kb = gzipSync(css).length / 1024;
    if (kb > most) throw new Error(`theme build: ${name} is ${kb.toFixed(1)} KB packed, at most ${most} KB: every page waits for it before it shows anything. Find what grew in the files it is cut for (scripts/shopify-theme.mjs, end).`);
    writeFileSync(join(out, name), css);
    console.log(`${name}: ${kb.toFixed(1)} KB packed`);
  }
}
