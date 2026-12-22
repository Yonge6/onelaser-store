/* Every page a visitor can buy on has one buy area, the Hydra page's (the user, 12-21: "配件和材料的购买页，头部样式应该要和Hydra
   购买页差不多", "购买页整体你都看下，尽量统一标准"). The machine pages (src/shopify/pdp.css) set the values; the material and
   accessory pages (src/styles.css .su) and the refurbished ones (src/shopify/refurb.css) must have the same.
   Fix: change the value in all of them together. Run by npm run theme. */
import { readFileSync } from "node:fs";
import { rules } from "./css-read.mjs";
import { sideSwipe } from "../src/swipe.js";
import { officialUrl } from "../src/shopify/shop.js";
const fails = [];
const sheets = Object.fromEntries(["src/shopify/pdp.css", "src/styles.css", "src/shopify/refurb.css"].map((f) => [f, rules(readFileSync(f, "utf8"), f).filter((r) => !r.media)]));
const NAMES = { "var(--pdp-brand)": "#e7310e", "var(--brand)": "#e7310e", "var(--pdp-ink)": "#111", "var(--su-ink)": "#111", "var(--pdp-soft)": "#5c5c62", "var(--su-soft)": "#5c5c62", "var(--pdp-line)": "#e5e6ea", "var(--su-line)": "#e5e6ea", "var(--su-link)": "#0b7fc0" };
const val = (file, sel, prop) => { const r = sheets[file].find((x) => x.sel === sel); return r ? String(r.get(prop) ?? "none").replace(/ ?!important/, "").replace(/var\(--[\w-]+\)/g, (v) => NAMES[v] || v) : `no rule ${sel}`; };
const P = "src/shopify/pdp.css", S = "src/styles.css", R = "src/shopify/refurb.css", box = ".os26-pdp .product__info-container";
const same = (what, props, [a, b], ...others) => { for (const p of props) { const want = val(a, b, p); if (want === "none" || want.startsWith("no rule")) fails.push(`${what}: ${a} has no ${p} for ${b}`); for (const [f, sel] of others) if (val(f, sel, p) !== want) fails.push(`${what}: ${p} is ${val(f, sel, p)} in ${f} (${sel}), ${want} on the machine pages`); } };
same("product name", ["font-size", "line-height", "font-weight", "letter-spacing", "color"], [P, ".os26-pdp .product__title h1"], [S, ".su .ip-col h1"], [R, ".rf-buy h1"]);
same("price", ["font-size", "line-height", "font-weight", "color"], [P, `${box} .price .price-item--last`], [S, ".su-price b"], [R, ".rf-buy .rf-price"]);
same("price lines", ["padding", "border-top", "border-bottom"], [P, `${box} .price`], [S, ".su-price"], [R, ".rf-buy .rf-price"]);
same("price label", ["font-size", "line-height", "font-weight", "letter-spacing", "text-transform", "color"], [P, `${box} .price-block-label`], [S, ".su-price small"]);
same("saving", ["padding", "border-radius", "background", "color", "font-size", "line-height"], [P, `${box} .custom_save_badge__price`], [S, ".su-price .su-save"]);
same("points", ["padding-left", "font-size", "line-height", "color"], [P, ".os26-pdp .feature-description-wrapper li"], [S, ".su-points li"]);
same("promise cards", ["padding", "border-radius", "background"], [P, ".os26-assure-item"], [S, ".su-assure li a"]);
same("small pictures", ["width", "height", "padding", "border-radius"], [P, "body:has(.os26-pdp) media-gallery .thumbnail-list__item .thumbnail"], [S, ".su .ip-thumbs button"]);
// phones
const phone = (file, sel, prop) => { const r = rules(readFileSync(file, "utf8"), file).find((x) => x.sel === sel && /max-width: (749|860|900|1000)px|max-width: \d+px/.test(x.media || "") && x.get("font-size") !== val(file, sel, "font-size")); return r ? String(r.get(prop) ?? "none").replace(/ ?!important/, "") : "no phone rule"; };
for (const [what, a, others] of [["product name", ".os26-pdp .product__title h1", [[S, ".su .ip-col h1"], [R, ".rf-buy h1"]]], ["price", `${box} .price .price-item--last`, [[S, ".su-price b"], [R, ".rf-buy .rf-price"]]]]) for (const p of ["font-size", "line-height"]) for (const [f, sel] of others) if (phone(f, sel, p) !== phone(P, a, p)) fails.push(`${what} on phones: ${p} is ${phone(f, sel, p)} in ${f} (${sel}), ${phone(P, a, p)} on the machine pages`);
const css = readFileSync(S, "utf8"), pdp = readFileSync(P, "utf8"), page = readFileSync("src/pages/Supply.jsx", "utf8");
for (const [what, from, to, cls] of [["Add to Cart (orange)", "#f27a1e", "#e4550c", "buy"], ["Buy it now (red)", "#f0431c", "#d92405", "buy-now"]]) {
  if (!pdp.includes(`--from: ${from}; --to: ${to};`)) fails.push(`${what}: ${P} has other colours now; change them in ${S}, ${R} and here too`);
  if (!css.includes(`.su .${cls} { --from: ${from}; --to: ${to}; }`)) fails.push(`${what}: ${S} (.su .${cls}) must run from ${from} to ${to}, as on the machine pages`);
}
if (val(S, ".su .buy", "height") !== "54px" || val(S, ".su .buy", "border-radius") !== "999px") fails.push(`${S}: the buy buttons are 54px high and round (.su .buy)`);
// what the head is made of, on both kinds of page
for (const [kind, from, to] of [["material", "function Material(", "function Accessory("], ["accessory", "function Accessory(", "export default function Supply"]]) {
  const part = page.slice(page.indexOf(from), page.indexOf(to));
  for (const [tag, name] of [["<Sisters ", "the row of sister products"], ["<Stage ", "the pictures"], ["<Promises ", "the promise cards"], ["<h1>{whole(product.title", "the store's own title"], ["<Points ", "the four points"], ["<Cost ", "the price between two lines"], ["<Shipping ", "the delivery card"], ["<Pay />", "the ways to pay"], ["<Bar ", "the bottom bar"]]) if (!part.includes(tag)) fails.push(`src/pages/Supply.jsx: the ${kind} page has lost ${name}`);
}
// everything left on the theme's own product page (gift cards, vouchers, the free call) takes the machine pages' buy box
if (!readFileSync("theme-patches/main-product.liquid", "utf8").includes("color-{{ section.settings.color_scheme }} os26-pdp{% if")) fails.push("theme-patches/main-product.liquid: every product page needs the class os26-pdp, not only the machines'");
if (!/unless os26_suffix contains 'os26' or product\.type == 'Laser' or request\.page_type != 'product' -%\}\{\{ 'os26-pdp\.css'/.test(readFileSync("shopify-theme/snippets/os26-chrome.liquid", "utf8"))) fails.push("snippets/os26-chrome.liquid: a gift card's or voucher's page needs os26-pdp.css");
// gpt-review 12-21 (blocked): hovering turned the orange button white, its white words with it
for (const r of rules(css, S)) if (/\.buy\S*:hover/.test(r.sel) && /\.ip/.test(r.sel) && !/\.su/.test(r.sel) && (r.get("background") || r.get("background-color"))) fails.push(`${S} ${r.sel}: an older page's hover colour reaches the material and accessory pages' buttons; add :not(.su *)`);
if (!/<s>\{money\(variant\.compareAt\)\}<\/s>\{sheet != null &&/.test(page) || !/: sheet != null \?/.test(page)) fails.push("src/pages/Supply.jsx (Cost): what one sheet costs must show beside a price before the saving too, and at $0 (sheet != null)");
if ((page.match(/<Pay \/>/g) || []).length !== (page.match(/\{variant\.price > 0 && <Pay \/>\}/g) || []).length) fails.push("src/pages/Supply.jsx: nothing to pay, no ways to pay ({variant.price > 0 && <Pay />})");
if (!readFileSync("src/components/ui.jsx", "utf8").includes("href={officialUrl(href)}")) fails.push("src/components/ui.jsx (PreviewLink): an address goes through officialUrl(), a store address opens on the official site in the preview");
for (const [href, want] of [["/policies/refund-policy", "https://www.1laser.com/policies/refund-policy"], ["//cdn.shopify.com/a.pdf", "//cdn.shopify.com/a.pdf"], ["https://a.com/", "https://a.com/"], ["tel:+16268004130", "tel:+16268004130"], ["#top", "#top"]]) if (officialUrl(href) !== want) fails.push(`src/shopify/shop.js officialUrl("${href}") gives "${officialUrl(href)}", not "${want}"`);
if (!/if \(product\) \{ setMini\(true\); return; \}/.test(readFileSync("src/components/Assistant.jsx", "utf8"))) fails.push("src/components/Assistant.jsx: on a product's page any scroll makes the pill an icon, before the timer is touched");
// a message on a gift card is shown as the customer wrote it
if (!/const SKIP = "[^"]*\[data-os26-typed\]/.test(readFileSync("src/shopify/pagetext.js", "utf8"))) fails.push("src/shopify/pagetext.js: SKIP must hold [data-os26-typed]");
for (const f of ["cart-drawer", "main-cart-items"]) if (!/for property in item\.properties(?:(?!endfor)[\s\S])*?<dd\{% unless property\.first == 'Pre-order' %\} data-os26-typed/.test(readFileSync(`theme-patches/${f}.liquid`, "utf8"))) fails.push(`theme-patches/${f}.liquid: what a customer typed needs data-os26-typed, or the page's word list translates it`);
{ // one step per swipe, and nothing left over from the swipe before
  const run = (list) => { const turn = sideSwipe(); return list.map(([dx, at]) => turn(dx, at)).filter(Boolean).join(); };
  for (const [what, list, want] of [["30 right, a pause, 60 left", [[30, 0], [-30, 2000], [-30, 2016]], "-1"], ["one long swipe", [[30, 0], [30, 16], [90, 32], [60, 48], [20, 200]], "1"], ["two swipes", [[50, 0], [50, 500]], "1,1"], ["a small nudge", [[20, 0], [15, 16]], ""]]) if (run(list) !== want) fails.push(`src/swipe.js: ${what} must give "${want}", gives "${run(list)}"`);
  if (!/if \(now - seen > 200\) \{ sum = 0; turned = false; \}/.test(readFileSync("src/shopify/pdp.js", "utf8"))) fails.push("src/shopify/pdp.js (sideways): a pause must end a swipe, as in src/swipe.js");
}
{ // the store's own names of the gift cards (the $100 one lacks "OneLaser")
  const has = JSON.parse(readFileSync("src/locales/pages/gift/keys.json", "utf8"));
  for (const k of ["{0} Gift Card", "OneLaser {0} Gift Card"]) if (!has.includes(k)) fails.push(`src/locales/pages/gift/keys.json: "${k}" is missing, a gift card's name in the store`);
}
if (fails.length) { console.error("buy pages (one buy area on all of them):\n  " + fails.join("\n  ")); process.exit(1); }
console.log("buy pages: materials, accessories, refurbished and gift cards have the machine pages' buy area");
