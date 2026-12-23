/* What a visitor on a slow phone connection waits for before a page shows anything (measured 12-23: 3 to 5 s, almost all
   of it one stylesheet of over 100 KB). Checks that
   - no page waits for a full stylesheet of ours again (snippets/os26-css.liquid is the only way in);
   - the cut keeps every rule that can apply to what is printed, and only leaves rules out (scripts/first-css.mjs);
   - the page script starts once, after the full stylesheet, also when that one fails (src/shopify/styled.js);
   - pictures further down do not load in front of the first one. */
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import postcss from "postcss";
import { firstCss, wordsOf } from "./first-css.mjs";
import { whenStyled } from "../src/shopify/styled.js";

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
need(/media="print" fetchpriority="high" data-os26-full onload="this\.onload=null;this\.media='all'"/.test(way), "snippets/os26-css.liquid: the full stylesheet must come as media=\"print\" and switch to \"all\" when it is there, with data-os26-full for src/shopify/styled.js.");
need(way.indexOf("os26_first | asset_url") >= 0 && way.indexOf("os26_first | asset_url") < way.indexOf("os26_full | asset_url"), "snippets/os26-css.liquid: the first part must stand before the full stylesheet, or its rules win over later ones.");
need(/<noscript>[^<]*os26_full/.test(way), "snippets/os26-css.liquid: without scripts the full stylesheet needs its <noscript> copy.");

/* ---- the cut ---- */
{
  const dir = mkdtempSync(join(tmpdir(), "first-"));
  writeFileSync(join(dir, "a.liquid"), '<div class="card ob-{{ kind }}"><b class="on">x</b></div>');
  const css = ":root{--a:1}*{margin:0}.card{color:red}.card.gone{color:blue}.card:not(.gone){top:1px}.gone,.card .on{left:1px}.ob-wide{right:1px}.later:has(.card){top:2px}"
    + ".card:is(.gone:nth-child(2),.on){top:3px}@media (max-width:9px){.gone{top:4px}}@media (max-width:8px){.on{top:5px}}@keyframes a{to{top:1px}}@keyframes b{to{top:1px}}.on{animation:a 1s}.w\\:x{top:6px}[data-x=\".gone\"]{top:7px}";
  const got = firstCss(css, wordsOf([join(dir, "a.liquid")]));
  for (const keep of [":root{--a:1}", "*{margin:0}", ".card{color:red}", ".card:not(.gone){top:1px}", ".card .on{left:1px}", ".ob-wide{right:1px}", ".card:is(.gone:nth-child(2),.on){top:3px}", "@media (max-width:8px){.on{top:5px}}", "@keyframes a", '[data-x=".gone"]{top:7px}'])
    need(got.includes(keep), `scripts/first-css.mjs drops "${keep}", which can apply to the page: it would jump when the full stylesheet arrives.`);
  for (const drop of [".card.gone{", ".gone,", ".later", "max-width:9px", "@keyframes b", "w\\:x"]) need(!got.includes(drop), `scripts/first-css.mjs keeps "${drop}", which nothing on the page can use.`);
}
/* the real cuts: the same rules in the same order as in the full stylesheet, nothing of their own */
const flat = (css) => { const out = []; postcss.parse(css).walkRules((r) => { const at = r.parent.type === "atrule" ? r.parent.params : ""; for (const s of r.selectors) out.push(`${at}|${s}|${r.nodes.map(String).join(";")}`); }); return out; };
for (const [cut, full] of [["os26-style-home-first.css", "os26-style.css"], ["os26-style-first.css", "os26-style.css"], ["os26-chrome-first.css", "os26-chrome.css"]]) {
  const all = flat(read(`assets/${full}`)); let at = 0; let lost = "";
  for (const r of flat(read(`assets/${cut}`))) { const n = all.indexOf(r, at); if (n < 0) { lost = r; break; } at = n; }
  need(!lost, `assets/${cut} has a rule that ${full} has not, or not in this order: "${lost.slice(0, 120)}". The page would change when the full stylesheet arrives.`);
}

/* ---- the start of the page script ---- */
const fake = (media) => {
  const on = {}; const made = [];
  const el = () => { const h = {}; return { href: "s.css?v=1", media: "print", addEventListener: (t, f) => { h[t] = f; }, fire: (t) => h[t]?.(), after: (x) => made.push(x) }; };
  const link = { ...el(), media };
  const timers = []; let runs = 0;
  whenStyled(() => { runs += 1; }, { querySelector: () => (media ? link : null), createElement: el }, (f) => timers.push(f));
  return { link, made, timers, runs: () => runs, on };
};
{
  need(fake("").runs() === 1 && fake("all").runs() === 1, "src/shopify/styled.js: with the stylesheet already there the page script must start at once.");
  const a = fake("print"); need(a.runs() === 0, "src/shopify/styled.js starts the page script before the full stylesheet applies: popups and the assistant would show without their look.");
  a.link.fire("load"); a.timers.forEach((f) => f()); need(a.runs() === 1, "src/shopify/styled.js must start the page script exactly once.");
  const b = fake("print"); b.link.fire("error"); need(b.runs() === 0 && b.made.length === 1 && b.made[0].href === "s.css?v=1&again=1", "src/shopify/styled.js: a stylesheet that failed is asked for once more.");
  b.made[0]?.fire("error"); need(b.runs() === 1, "src/shopify/styled.js: when the second try fails too, the page script must still start (menu and cart work without looks).");
  const c = fake("print"); c.timers.forEach((f) => f()); need(c.runs() === 1, "src/shopify/styled.js: a stylesheet that never answers must not keep the page script waiting for ever.");
  need(/whenStyled\(\(\) => \{[^\n]*\n\s*start\(\);/.test(readFileSync("src/shopify/entry.jsx", "utf8")), "src/shopify/entry.jsx: start() must run inside whenStyled(…).");
}

/* ---- pictures ---- */
const EAGER = { "os26-pre-header": 8, "os26-pre-home-sale": 1, "os26-pre-home-regular": 1, "os26-pre-about": 1, "os26-pre-catalog": 1, "os26-pre-stories": 1, "os26-pre-notfound": 1, "os26-pre-settings-1": 5 }; // pictures in the first view of the page
for (const f of readdirSync(join(T, "snippets")).filter((x) => /^os26-pre-/.test(x))) {
  const text = read(`snippets/${f}`); const name = f.replace(".liquid", "");
  need(!/<link rel="preload"/.test(text), `snippets/${f} asks for pictures ahead of the page (<link rel="preload">).`);
  const eager = (text.match(/<img\b[^>]*>/g) || []).filter((x) => !/loading="lazy"/.test(x));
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
  for (const f of ["layout/os26.liquid", "snippets/os26-chrome.liquid"]) {
    need(/render 'os26-first-picture'/.test(read(f)), `${f} must ask for the first picture ahead ({% render 'os26-first-picture' %}).`);
    need(/'os26-app\.js' \| asset_url \}\}" defer="defer" fetchpriority="high"/.test(read(f)), `${f}: the page script needs fetchpriority="high"; without it the store's apps go first and the page does not answer to taps for over 14 s on a slow line.`);
  }
}

/* ---- the old theme's pages ---- */
{
  const theme = readFileSync("theme-patches/theme.liquid", "utf8");
  need(!/rel="preload" as="font"/.test(theme), "theme-patches/theme.liquid asks for the old theme's fonts ahead (90 KB nobody sees): these pages are set in Poppins (snippets/os26-fonts.liquid).");
  need(/render 'os26-fonts'/.test(read("snippets/os26-chrome.liquid")), "snippets/os26-chrome.liquid must render 'os26-fonts', or the old pages start in another font and change when the page script runs.");
  const top = readFileSync("theme-patches/cart-drawer.liquid", "utf8");
  need(!/stylesheet_tag/.test(top.slice(0, top.indexOf("<cart-drawer"))), "theme-patches/cart-drawer.liquid: a stylesheet in front of the closed drawer keeps the whole page white. Load it with media=\"print\" onload=\"this.media='all'\".");
  const box = readFileSync("theme-patches/main-product.liquid", "utf8"); const ahead = read("snippets/os26-chrome.liquid");
  const start = box.slice(0, box.indexOf("quantity_price_breaks_configured"));
  for (const [, f] of start.matchAll(/'([\w-]+)\.css' \| asset_url \| stylesheet_tag/g)) if (f !== "component-price") need(ahead.includes(f), `snippets/os26-chrome.liquid does not ask for ${f}.css ahead, which the buy box waits for before it shows (os26_box).`); // component-price.css is in <head> already
}

if (bad.length) { console.error(`first view: ${bad.length} problem(s)\n- ${bad.join("\n- ")}`); process.exit(1); }
console.log("first view: pages wait for a tenth of the stylesheet, the first picture goes first");
