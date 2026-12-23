/* What a visitor on a slow phone connection waits for before a page shows anything (measured 12-23: 3 to 5 s, almost all
   of it one stylesheet of over 100 KB). Checks that
   - no page waits for a full stylesheet of ours again (snippets/os26-css.liquid is the only way in);
   - the cut keeps every rule that can apply to what is printed, and only leaves rules out (scripts/first-css.mjs);
   - the page script starts once, after the full stylesheet, also when that one fails (src/shopify/styled.js);
   - pictures further down do not load in front of the first one. */
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import postcss from "postcss";
import { firstCss, wordsOf } from "./first-css.mjs";
import { whenStyled } from "../src/shopify/styled.js";
import { PAGES, pageKey, part } from "../src/shopify/boot.js";
import { COLLECTION_URL, hasOwnCollection } from "../src/shopify/shop.js";
import { bookingUrl } from "../src/data/supplies.js";

const bad = [];
const need = (ok, text) => { if (!ok) bad.push(text); };
const T = "shopify-theme";
const read = (f) => readFileSync(join(T, f), "utf8");

/* ---- the way in ---- */
for (const dir of ["layout", "snippets", "sections"]) for (const f of readdirSync(join(T, dir))) {
  if (f === "os26-css.liquid") continue;
  if (/os26-(style|chrome)\.css'\s*\|\s*asset_url/.test(read(`${dir}/${f}`))) bad.push(`${dir}/${f} loads a full stylesheet of ours itself, so the page stays white until it is there. Use {% render 'os26-css', name: 'os26-style' %} (or 'os26-chrome').`);
}
const way = read("snippets/os26-css.liquid").replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, "");
need(/media="print" fetchpriority="high" data-os26-full onload="this\.onload=null;this\.media='all'" onerror="this\.dataset\.os26Failed=1"/.test(way), "snippets/os26-css.liquid: the full stylesheet must come as media=\"print\" and switch to \"all\" when it is there, with data-os26-full for src/shopify/styled.js, and note its own failure (onerror) for a script that arrives later.");
need(way.indexOf("os26_first | asset_url") >= 0 && way.indexOf("os26_first | asset_url") < way.indexOf("os26_full | asset_url"), "snippets/os26-css.liquid: the first part must stand before the full stylesheet, or its rules win over later ones.");
need(/<noscript>[^<]*os26_full/.test(way), "snippets/os26-css.liquid: without scripts the full stylesheet needs its <noscript> copy.");

/* ---- the cut ---- */
{
  const dir = mkdtempSync(join(tmpdir(), "first-"));
  writeFileSync(join(dir, "a.liquid"), '<div class="card ob-{{ kind }} tt_{{ page }}"><b class="on">x</b></div>');
  const css = ":root{--a:1}*{margin:0}.card{color:red}.card.gone{color:blue}.card:not(.gone){top:1px}.gone,.card .on{left:1px}.ob-wide{right:1px}.tt_os26-stories .on{left:2px}.later:has(.card){top:2px}"
    + ".card:is(.gone:nth-child(2),.on){top:3px}@media (max-width:9px){.gone{top:4px}}@media (max-width:8px){.on{top:5px}}@keyframes a{to{top:1px}}@keyframes b{to{top:1px}}.on{animation:a 1s}.w\\:x{top:6px}[data-x=\".gone\"]{top:7px}";
  const got = firstCss(css, wordsOf([join(dir, "a.liquid")]));
  rmSync(join(dir, "a.liquid")); // what was put there; the empty folder is the system's to clear
  for (const keep of [":root{--a:1}", "*{margin:0}", ".card{color:red}", ".card:not(.gone){top:1px}", ".card .on{left:1px}", ".ob-wide{right:1px}", ".tt_os26-stories .on{left:2px}", ".card:is(.gone:nth-child(2),.on){top:3px}", "@media (max-width:8px){.on{top:5px}}", "@keyframes a", '[data-x=".gone"]{top:7px}'])
    need(got.includes(keep), `scripts/first-css.mjs drops "${keep}", which can apply to the page: it would jump when the full stylesheet arrives.`);
  for (const drop of [".card.gone{", ".gone,", ".later", "max-width:9px", "@keyframes b", "w\\:x"]) need(!got.includes(drop), `scripts/first-css.mjs keeps "${drop}", which nothing on the page can use.`);
}
need(read("assets/os26-style-first.css").includes(".tt_os26-stories"), "assets/os26-style-first.css has no rules for the form on the testimonials page (body class tt_{{ template.suffix }}): it would jump when the full stylesheet arrives.");
/* the real cuts: the same rules in the same order as in the full stylesheet, nothing of their own */
const flat = (css) => { const out = []; postcss.parse(css).walkRules((r) => { const at = r.parent.type === "atrule" ? r.parent.params : ""; for (const s of r.selectors) out.push(`${at}|${s}|${r.nodes.map(String).join(";")}`); }); return out; };
for (const [cut, full] of [["os26-style-home-first.css", "os26-style.css"], ["os26-style-first.css", "os26-style.css"], ["os26-chrome-first.css", "os26-chrome.css"]]) {
  const all = flat(read(`assets/${full}`)); let at = 0; let lost = "";
  for (const r of flat(read(`assets/${cut}`))) { const n = all.indexOf(r, at); if (n < 0) { lost = r; break; } at = n; }
  need(!lost, `assets/${cut} has a rule that ${full} has not, or not in this order: "${lost.slice(0, 120)}". The page would change when the full stylesheet arrives.`);
}

/* ---- the start of the page script ---- */
const fake = (media, failed) => {
  const on = {}; const made = [];
  const el = () => { const h = {}; return { href: "s.css?v=1", media: "print", addEventListener: (t, f) => { h[t] = f; }, fire: (t) => h[t]?.(), after: (x) => made.push(x) }; };
  const link = { ...el(), media, dataset: failed ? { os26Failed: "1" } : {} };
  const timers = []; let runs = 0;
  whenStyled(() => { runs += 1; }, { querySelector: () => (media ? link : null), createElement: el }, (f) => timers.push(f));
  return { link, made, timers, runs: () => runs, on };
};
{
  need(fake("").runs() === 1 && fake("all").runs() === 1, "src/shopify/styled.js: with the stylesheet already there the page script must start at once.");
  const a = fake("print"); need(a.runs() === 0, "src/shopify/styled.js starts the page script before the full stylesheet applies: popups and the assistant would show without their look.");
  a.link.fire("load"); a.timers.forEach((f) => f()); need(a.runs() === 1, "src/shopify/styled.js must start the page script exactly once.");
  const b = fake("print"); b.link.fire("error"); b.timers.forEach((f) => f()); need(b.runs() === 0 && b.made[0]?.href === "s.css?v=1&again=1", "src/shopify/styled.js: a stylesheet that failed is asked for again.");
  b.timers.length = 0; b.made[0]?.fire("error"); b.timers.forEach((f) => f()); need(b.runs() === 0 && b.made.length === 2, "src/shopify/styled.js: and again, for as long as it takes: without it a list of options lies at the end of a page that is held still.");
  b.made[1]?.fire("load"); need(b.runs() === 1, "src/shopify/styled.js: the page script starts when a later try brings the stylesheet.");
  const e = fake("print", true); e.timers.forEach((f) => f()); need(e.made.length >= 1 && e.runs() === 0, "src/shopify/styled.js: a stylesheet that failed before the page script was there must be asked for again at once; its error event is over.");
  const c = fake("print"); c.timers.splice(0).forEach((f) => f()); c.timers.splice(0, 1).forEach((f) => f()); need(c.runs() === 0 && c.made.length === 1, "src/shopify/styled.js: a stylesheet that never answers is asked for again after a while; the page script does not start without it.");
  need(/whenStyled\(\(\) => \{[^\n]*\n\s*start\(parts, key\)/.test(readFileSync("src/shopify/entry.jsx", "utf8")), "src/shopify/entry.jsx: start() must run inside whenStyled(…).");
}

/* ---- the page script comes in parts (src/shopify/boot.js) ---- */
{
  const js = readdirSync(join(T, "assets")).filter((f) => /^os26-(app|core|part-.*)\.js$/.test(f));
  const kb = (f) => gzipSync(read(`assets/${f}`)).length / 1024;
  const most = { "os26-app.js": 3, "os26-core.js": 165 };
  for (const [f, n] of Object.entries(most)) need(kb(f) <= n, `assets/${f} is ${kb(f).toFixed(0)} KB packed, at most ${n}: every page waits for it before it answers to taps. Code only some pages need belongs into a part of its own (src/shopify/boot.js).`);
  const marks = new Set(js.flatMap((f) => [...read(`assets/${f}`).matchAll(/["'`]\.\/os26-(?:app|core|part-[\w-]+)\.js(\?v=\w+)?/g)].map((m) => m[1] || "none")));
  need(marks.size === 1 && !marks.has("none") && read("snippets/os26-script.liquid").includes([...marks][0]), `the parts of the page script are asked for at different addresses (${[...marks].join(", ")}): the browser would run one part twice.`);
  need(js.some((f) => f.startsWith("os26-part-finder")) && !read("assets/os26-core.js").includes("onelaser:finder\""), "the machine finder is in os26-core.js again: import goToFinder from components/goToFinder.js, not from Finder.jsx.");
  const laid = readdirSync(join(T, "snippets")).filter((f) => f === "os26-data.liquid").map((f) => read(`snippets/${f}`)).join("");
  for (const [, key] of laid.matchAll(/assign os26_page = '([\w-]+)'/g)) need(PAGES[key], `src/shopify/boot.js has no code for the page "${key}" (snippets/os26-data.liquid): it would stay as it was drawn, without working buttons.`);
  need(pageKey({ page: "home" }, true) === "home" && pageKey({ page: "home" }, null) === "" && pageKey({ collection: {} }, true) === "collection" && pageKey({ product: {} }, true) === "product" && pageKey({ page: "x" }, true) === "", "src/shopify/boot.js: pageKey takes the wrong part for a page.");
  let asked = 0; const waits = [];
  const wait = async (ms) => { waits.push(ms); };
  const get = part(async () => { asked += 1; if (asked < 3) throw new Error("no signal"); return "code"; }, { wait });
  const [one, two] = await Promise.all([get(), get()]);
  need(one === "code" && two === "code" && asked === 3 && waits.length === 2, "src/shopify/boot.js: a part that fails is asked for again, up to twice, and once for everybody who waits.");
  let tries = 0; const never = part(async () => { tries += 1; throw new Error("no signal"); }, { wait });
  await never().catch(() => {}); await never().catch(() => {});
  need(tries === 6, "src/shopify/boot.js: after giving up, the next request for a part must start afresh.");
  /* some browsers remember a failed import() for the whole visit: the files come first, and nothing is run before all are there */
  let ran = 0, calls = 0; const late = part(async () => { ran += 1; return "code"; }, { wait, files: ["a.js", "b.js"], load: async (f) => { calls += 1; if (f === "b.js" && calls < 9) throw new Error("no signal"); } });
  await late().catch(() => {}); need(ran === 0, "src/shopify/boot.js runs a part whose files did not arrive: a browser that remembers the failure never opens that popup again.");
  need(await late().catch(() => "") === "code" && ran === 1, "src/shopify/boot.js: once the signal is back the part must open.");
  let long = 0; need(await part(async () => { long += 1; if (long < 12) throw new Error("no signal"); return "core"; }, { wait, keepOn: true })() === "core", "src/shopify/boot.js: the core is asked for until it is there; the page has no menu and no cart without it.");
  need(/import\("\.\/entry\.jsx"\), \{ keepOn: true \}/.test(readFileSync("src/shopify/boot.js", "utf8")), "src/shopify/boot.js: entry.jsx (the core) must be fetched with keepOn.");
  const app = read("assets/os26-app.js"), tag = read("snippets/os26-script.liquid");
  for (const f of js.filter((x) => app.includes(`import("./${x}`))) need(app.includes(`\\"${f}\\":[\\"${f}?v=`), `assets/os26-app.js does not know which files ${f} needs (FILES in src/shopify/boot.js, written by scripts/shopify-theme.mjs).`);
  need(!/rel="modulepreload"/.test(tag) && /<script type="module"[^>]*onerror="/.test(tag), "snippets/os26-script.liquid: no modulepreload (a failure there is remembered), and the first script asks for itself again when it fails.");
  const entry = readFileSync("src/shopify/entry.jsx", "utf8");
  need(/setTimeout\(sorry, POPUP_WAIT\)/.test(entry) && /"os26-coming"[^\n]*onClick=\{drop\}/.test(entry) && /"Escape"\) drop\(\)/.test(entry), "src/shopify/entry.jsx: the sign that a popup is coming lies over the whole page, so it must end by itself (POPUP_WAIT) and go on a tap or Esc.");
  need(/shown=\{ours\}/.test(entry) && (entry.match(/classList\.add\("os26-revs-on"\)/g) || []).length === 1, "src/shopify/entry.jsx: the review app's list may be hidden (os26-revs-on) only once our own block stands (Later, shown); otherwise a page without a signal has no reviews at all.");
}

/* ---- the listing pages are drawn whole before the page script (sections/os26-collection.liquid) ---- */
{
  const drawn = ["1", "2"].map((n) => read(`snippets/os26-pre-list-${n}.liquid`)).join("") ;
  for (const [key, url] of Object.entries(COLLECTION_URL)) {
    if (!hasOwnCollection(key) || key === "clearance" || !url.startsWith("/collections/")) continue;
    const h = url.replace("/collections/", ""), [, box = ""] = drawn.split(`when '${h}'`);
    need(box && box.split("{%- when")[0].includes("ls-hero") && box.split("{%- when")[0].includes("il-strip"), `the listing page ${url} is not drawn ahead: its title and picture came only with the page script, over 7 s late on a slow line (scripts/shopify-theme.mjs, "listing pages").`);
    need(read("snippets/os26-first-picture.liquid").includes(`when '${h}'`), `snippets/os26-first-picture.liquid does not ask for the banner picture of ${url} ahead.`);
  }
  need(/render 'os26-pre-list'/.test(read("sections/os26-collection.liquid")) && /render 'os26-pre-card-1'/.test(read("sections/os26-collection.liquid")), "sections/os26-collection.liquid must show the drawing made ahead (os26-pre-list, os26-pre-card-1 and -2).");
  for (const f of ["os26-pre-list-1", "os26-pre-list-2", "os26-pre-card-1", "os26-pre-card-2"]) need(!/\$\d/.test(read(`snippets/${f}.liquid`).replace(/<div class="il-group-body">.*?<\/div>/gs, "")), `snippets/${f}.liquid holds a price written down at build time; prices come from the store (snippets/os26-list-price.liquid).`);
  const list = read("sections/os26-collection.liquid"), lists = drawn + read("snippets/os26-pre-list-other.liquid");
  need(!/products_count/.test(lists + list) && /shown: os26_shown/.test(list), "the number over a listing must be the number of cards printed (os26_shown), not products_count: refurbished machines are left out of the list.");
  need(!/class="il-n"/.test(lists), "a filter is drawn with a number of products from build time; only the store knows it.");
  need(!/<input type="checkbox"(?![^>]*name="os26-)/.test(lists) && !/<select(?![^>]*name="os26-sort")/.test(lists), "a filter or the sorting of a drawn listing has no name: what a visitor picks before the page script is there gets lost (src/shopify/carry.js).");
  need(/kind == 'material'/.test(read("snippets/os26-pre-list-other.liquid")) && /kind: \{\{ os26_kind \| json \}\}/.test(list), "sections/os26-collection.liquid: the drawing and the page script must get the same kind of products (os26-list-kind), or a new collection of acrylic is drawn as accessories first.");
  for (const f of readdirSync(join(T, "snippets")).filter((x) => /^os26-pre-/.test(x))) need(!/<span class="addbtn/.test(read(`snippets/${f}`)), `snippets/${f} holds an "Add to cart" drawn from the catalog's stock: it must come from os26-add (AddButton in src/components/ui.jsx, PRERENDER).`);
  need(/p\.available/.test(read("snippets/os26-add.liquid")) && /href="\{\{ p\.url \}\}" data-os26-want="\{\{ p\.handle \}\}"/.test(read("snippets/os26-add.liquid")), "snippets/os26-add.liquid: today's stock, and a tap that is heard before the page script is there (data-os26-want, src/shopify/early.js).");
  need(/href="\{\{ p\.url \}\}#book"/.test(read("snippets/os26-add.liquid")) && bookingUrl("x") === "/products/x#book", "snippets/os26-add.liquid: a product with a booked time leads to its calendar (bookingUrl in src/data/supplies.js).");
  need(/<nav class="os26-empty">/.test(readFileSync("theme-patches/main-cart-items.liquid", "utf8")), "theme-patches/main-cart-items.liquid must print the empty cart's links itself (nav.os26-empty): added by the page script, they pushed the page down.");
}

/* ---- pictures ---- */
const EAGER = { "os26-pre-header": 8, "os26-pre-home-sale": 1, "os26-pre-home-regular": 1, "os26-pre-about": 1, "os26-pre-catalog": 1, "os26-pre-stories": 1, "os26-pre-notfound": 1, "os26-pre-settings-1": 5 }; // pictures in the first view of the page
for (const f of readdirSync(join(T, "snippets")).filter((x) => /^os26-pre-/.test(x))) {
  const text = read(`snippets/${f}`); const name = f.replace(".liquid", "");
  need(!/<link rel="preload"/.test(text), `snippets/${f} asks for pictures ahead of the page (<link rel="preload">).`);
  // the listing pages' file holds one drawing for each category, of which a page shows one: only its banner may come at once
  const eager = (text.match(/<img\b[^>]*>/g) || []).filter((x) => !/loading="lazy"/.test(x) && !(/^os26-pre-list-/.test(name) && /class="ls-pic"/.test(x)));
  need(eager.length <= (EAGER[name] || 0), `snippets/${f} loads ${eager.length} picture(s) at once, ${EAGER[name] || 0} belong to the first view: ${eager.slice(0, 4).map((x) => (/os26-[\w-]+\.\w+|files\/[\w./-]+/.exec(x) || [x.slice(0, 60)])[0]).join(", ")}. Give those further down loading="lazy"; a new one in the first view goes into EAGER here.`);
}
need((read("snippets/os26-pre-home-sale.liquid").match(/fetchPriority="high"|fetchpriority="high"/g) || []).length === 1, "The banner's first picture on the home page must be the one with fetchPriority=\"high\" (src/pages/Home.jsx).");

/* the first picture is asked for in <head>, and the machine pages ask for the very files their gallery shows */
{
  const first = read("snippets/os26-first-picture.liquid");
  for (const name of ["sale", "regular"]) {
    const box = /<picture>(.*?)<\/picture>/s.exec(read(`snippets/os26-pre-home-${name}.liquid`))?.[1] || "";
    for (const [, f] of box.matchAll(/'(os26-[^']+)'/g)) need(first.includes(`href="{{ '${f}' | asset_url }}"`), `snippets/os26-first-picture.liquid does not ask for ${f}, the banner's first picture (${name}).`);
  }
  const thumb = readFileSync("theme-patches/product-thumbnail.liquid", "utf8");
  const widths = /widths: '([^']+)'/.exec(thumb)?.[1].replace(/\s/g, "");
  need(widths && first.includes(`'${widths}'`), "snippets/os26-first-picture.liquid and theme-patches/product-thumbnail.liquid name different picture widths: a machine's first picture would load twice.");
  need(/fetchpriority: os26_first/.test(thumb) && /position == 1\n\s*assign os26_first = 'high'/.test(thumb), "theme-patches/product-thumbnail.liquid: a machine's first picture must be marked fetchpriority high.");
  for (const f of readdirSync("theme-patches").filter((x) => /^product\..*\.json$/.test(x))) {
    const main = JSON.parse(readFileSync(`theme-patches/${f}`, "utf8").replace(/^\s*\/\*[\s\S]*?\*\//, "")).sections.main;
    need(main.settings.media_size === "medium" && main.settings.gallery_layout !== "columns", `theme-patches/${f}: the gallery has another size ("${main.settings.media_size}") than snippets/os26-first-picture.liquid reckons with (medium), so the first picture would load twice.`);
  }
  need(/<head>\s*<meta charset="utf-8">\s*<meta name="viewport"[^>]*>\s*\{% render 'os26-early' %\}/.test(readFileSync("theme-patches/theme.liquid", "utf8")), "theme-patches/theme.liquid: {% render 'os26-early' %} must be the first thing in <head> after the viewport (without it a phone fetches the picture in a wrong size, then again): behind the tracking code and the apps, a machine's picture showed 3 s later on a slow line.");
  for (const f of ["layout/os26.liquid", "snippets/os26-early.liquid"]) need(/render 'os26-first-picture'/.test(read(f)), `${f} must ask for the first picture ahead ({% render 'os26-first-picture' %}).`);
  for (const f of ["layout/os26.liquid", "snippets/os26-chrome.liquid"]) {
    need(/\{% render 'os26-script' %\}/.test(read(f)), `${f}: the page script comes through {% render 'os26-script' %}, which puts it ahead of the store's apps; without that the page did not answer to taps for over 12 s on a slow line.`);
  }
}

/* In Liquid, giving a loop's own variable a new value inside the loop does nothing: the ten files asked for ahead lost their ".css" and
   were ten errors. */
for (const dir of ["shopify-theme/snippets", "shopify-theme/sections", "shopify-theme/layout", "theme-patches"]) for (const f of readdirSync(dir).filter((x) => x.endsWith(".liquid"))) {
  const text = readFileSync(join(dir, f), "utf8");
  for (const m of text.matchAll(/\bfor (\w+) in /g)) need(!new RegExp(`assign ${m[1]} =`).test(text.slice(m.index).split("endfor")[0]), `${dir}/${f}: "assign ${m[1]}" inside "for ${m[1]} in …" does nothing in Liquid; use another name.`);
}

/* ---- the old theme's pages ---- */
{
  const theme = readFileSync("theme-patches/theme.liquid", "utf8");
  need(!/rel="preload" as="font"/.test(theme), "theme-patches/theme.liquid asks for the old theme's fonts ahead (90 KB nobody sees): these pages are set in Poppins (snippets/os26-fonts.liquid).");
  need(!/@font-face/.test(read("assets/os26-style.css")) && /render 'os26-fonts' %/.test(read("layout/os26.liquid")), "Poppins must be named by snippets/os26-fonts.liquid only: named in the stylesheet too, every weight is fetched twice.");
  need(/render 'os26-fonts', old: true/.test(read("snippets/os26-chrome.liquid")), "snippets/os26-chrome.liquid must render 'os26-fonts', or the old pages start in another font and change when the page script runs.");
  const top = readFileSync("theme-patches/cart-drawer.liquid", "utf8");
  need(!/stylesheet_tag/.test(top.slice(0, top.indexOf("<cart-drawer"))), "theme-patches/cart-drawer.liquid: a stylesheet in front of the closed drawer keeps the whole page white. Load it with media=\"print\" onload=\"this.media='all'\".");
  const box = readFileSync("theme-patches/main-product.liquid", "utf8"); const ahead = read("snippets/os26-early.liquid");
  for (const [, f] of theme.slice(0, theme.indexOf("</head>")).matchAll(/'([\w.-]+)\.css' \| asset_url \| stylesheet_tag/g)) if (!/localization/.test(f)) need(ahead.includes(f), `snippets/os26-early.liquid does not ask for ${f}.css ahead (os26_css), which every page of the old theme waits for before it shows anything.`);
  const start = box.slice(0, box.indexOf("quantity_price_breaks_configured"));
  for (const [, f] of start.matchAll(/'([\w-]+)\.css' \| asset_url \| stylesheet_tag/g)) if (f !== "component-price") need(ahead.includes(f), `snippets/os26-early.liquid does not ask for ${f}.css ahead, which the buy box waits for before it shows (os26_css).`); // component-price.css is in <head> already
}

if (bad.length) { console.error(`first view: ${bad.length} problem(s)\n- ${bad.join("\n- ")}`); process.exit(1); }
console.log("first view: pages wait for a tenth of the stylesheet, the first picture goes first");
