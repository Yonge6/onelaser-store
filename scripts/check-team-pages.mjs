/* The team's own pages in the new look (src/shopify/pages.css) and the listing pages' first screen.
   1. Every rule of pages.css starts with "#MainContent": one that does not would change the menu and footer too.
   2. The pages that load it (snippets/os26-chrome.liquid, os26_team_pages) are the ones that are translated
      (src/shopify/pagetext.js, PAGES → "team-pages"): a page missing in one list looks old or stays English.
   3. A form's list entry without a value of its own is never translated: its text is what the team receives.
   4. The edited templates (theme-patches/pages) are what scripts/page-edits.py makes, and no button on the support pages
      leads nowhere (the Support Hub's "Call us" had no address, its ticket button opened the feedback form).
   5. Every listing the store has shows a picture and a sentence (src/data/listPages.js, public/assets/list).
   6. Nothing is cut off on a phone (tables, players, names, columns).
   Fix: the message names the file and what is missing. */
import { existsSync, readFileSync, readdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import postcss from "postcss";
import { LIST_LEAD, LIST_PICS, matchedOption, reviewTime, startPrice } from "../src/data/listPages.js";
import { STEPS } from "../src/components/finderRules.js";
import { COLLECTION_URL, hasOwnCollection } from "../src/shopify/shop.js";

const fails = [];
const read = (f) => readFileSync(f, "utf8");
const css = process.argv[2] || "src/shopify/pages.css"; // another file: for trying this check on a copy
postcss.parse(read(css)).walkRules((r) => { for (const s of r.selectors) if (!/^#MainContent(?![\w-])/.test(s)) fails.push(`${css}:${r.source.start.line}: "${s.slice(0, 70)}" must start with "#MainContent"`); });

const chrome = read("shopify-theme/snippets/os26-chrome.liquid");
const look = (/assign os26_team_pages = '([^']+)'/.exec(chrome)?.[1] || "").split(",").filter(Boolean).sort();
const text = read("src/shopify/pagetext.js");
const said = [...text.matchAll(/"\/pages\/([\w-]+)": "team-pages"/g)].map((m) => m[1]).sort();
if (!look.length) fails.push("snippets/os26-chrome.liquid: no os26_team_pages list");
for (const h of look) if (!said.includes(h)) fails.push(`/pages/${h} has the new look but stays English: add it to PAGES in src/shopify/pagetext.js`);
for (const h of said) if (!look.includes(h)) fails.push(`/pages/${h} is translated but has the old look: add it to os26_team_pages in snippets/os26-chrome.liquid`);
if (!/os26_team_pages contains page\.handle -%\}\{\{ 'os26-pages\.css'/.test(chrome)) fails.push("snippets/os26-chrome.liquid must load os26-pages.css on the pages of os26_team_pages");
if (!/const SKIP = "[^"]*option:not\(\[value\]\)/.test(text)) fails.push("src/shopify/pagetext.js: SKIP must keep option:not([value]): translating such an entry changes what the team receives from a form");

const dir = "theme-patches/pages";
try {
  const out = mkdtempSync(join(tmpdir(), "os26-pages-"));
  execFileSync("python3", ["-I", "scripts/page-edits.py", dir, out], { stdio: "pipe" });
  for (const f of readdirSync(dir)) if (read(join(dir, f)) !== read(join(out, f))) fails.push(`${dir}/${f} is not what scripts/page-edits.py makes: run it again on the draft's templates`);
} catch (e) { fails.push(`scripts/page-edits.py: ${String(e.stderr || e.message).trim()}`); }
/* Every wording XRF's slogan had becomes today's one, and a heading the team has rewritten stops the script (gpt-review 12-29). */
{
  const now = "The King of RF Desktop Lasers.", pages = ["page.trade-up.json", "page.why-choose-onelaser.json", "page.wood-ideas.json"];
  const run = (said) => {
    const from = mkdtempSync(join(tmpdir(), "slogan-")), to = join(from, "out");
    for (const f of readdirSync(dir)) writeFileSync(join(from, f), pages.includes(f) ? read(join(dir, f)).replaceAll(now, said) : read(join(dir, f)));
    try { execFileSync("python3", ["-I", "scripts/page-edits.py", from, to], { stdio: "pipe" }); return pages.every((f) => read(join(to, f)) === read(join(dir, f))) ? "same" : "different"; } catch { return "stopped"; } finally { rmSync(from, { recursive: true, force: true }); }
  };
  for (const [said, want] of [["The New King of Desktop Lasers", "same"], ["The First and Best All-In-One RF Desktop Laser", "same"], ["The First and Best All-\u2060In-\u2060One RF Desktop Laser", "same"], ["The New King of Desktop Lasers.", "stopped"], ["A heading of the team", "stopped"]]) { const got = run(said); if (got !== want) fails.push(`scripts/page-edits.py on pages that say "${said}": ${got}, expected ${want}`); }
}
for (const f of ["page.troubleshooting.json"]) {
  const { sections } = JSON.parse(read(join(dir, f)).replace(/^\s*\/\*[\s\S]*?\*\//, ""));
  for (const s of Object.values(sections)) for (const b of Object.values(s.blocks || {})) {
    const x = b.settings || {};
    if (/monday/.test(x.btn_link || x.url || "") && /ticket/i.test(x.btn_text || "")) fails.push(`${dir}/${f}: "${x.btn_text}" opens the feedback form for the management, not a ticket`);
    if (x.btn_text && !Object.entries(x).some(([k, v]) => /url|link/.test(k) && v)) fails.push(`${dir}/${f}: the button "${x.btn_text}" leads nowhere (EDITS in scripts/page-edits.py)`);
    if (/ticket/i.test(x.btn_text || "") && /customer-feedback/.test(x.url || "")) fails.push(`${dir}/${f}: "${x.btn_text}" opens the feedback form, not a ticket`);
  }
}

/* What the walk through all pages found on 12-22 (each of these reached a customer once) */
{
  // several cards beside each other only where there is room: the rule for five was stronger than the phone's two columns
  postcss.parse(read(css)).walkRules((r) => { if (/:has\(/.test(r.selector)) r.walkDecls("grid-template-columns", (d) => {
    let p = r.parent; while (p && !(p.type === "atrule" && +(/min-width: *(\d+)px/.exec(p.params)?.[1] || 0) > 749)) p = p.parent;
    if (/repeat\([4-9]/.test(d.value) && !p) fails.push(`${css}:${r.source.start.line}: ${d.value} also holds on phones, one letter a line: put it inside @media (min-width: 750px or more)`);
  }); });
  // addresses that lead nowhere, and a machine no longer sold
  const GONE = ["youtube.com/@OneLaserHQ", "forms.monday.com/forms/4bb8489409be", "/pages/data-sale-opt-out", "onelaser-hydra-7-cabinet-dual-laser-system"];
  for (const f of readdirSync(dir)) for (const g of GONE) if (read(join(dir, f)).includes(g)) fails.push(`${dir}/${f}: ${g} no longer exists (EDITS in scripts/page-edits.py)`);
  if (!/block\.settings\.main_product\.id != blank/.test(read("theme-patches/one-promotion-product.liquid"))) fails.push("theme-patches/one-promotion-product.liquid must leave out the card of a machine that is off sale: it showed no name, $19.99 and an error");
  // the same card: nothing is drawn in place of the missing machine, and the choice in the list is what goes into the cart
  // (Hydra 9 showed the Pro's price and added the dearer Hybrid: the prices' script stopped before the hidden field, review 12-22)
  {
    const card = read("theme-patches/one-promotion-product.liquid");
    if (/\{% else %\}\s*<picture>/.test(card) || !/\{% elsif block\.type == "banner_item" %\}\s*<picture>/.test(card)) fails.push("theme-patches/one-promotion-product.liquid: the banner picture is for banner_item only, not for whatever is left");
    /* The card's own script, run for real on a made-up card: a version picked before the page was ready, one picked later,
       one brought back by the browser, and a form sent while the hidden field is behind (review 12-22, blocked twice). */
    const script = card.match(/<script>([\s\S]*?)<\/script>/)?.[1].replace(/\r/g, "") || "";
    const price = { hybrid: ["$10,999", "", ""], pro: ["$9,999", "$11,999", "$2,000"] };
    const setUp = (at, id) => {
      const on = {}, el = () => ({ textContent: "", style: {}, value: "" });
      const options = Object.entries(price).map(([value, v]) => ({ value, getAttribute: (k) => v[["data-price", "data-compare-price", "data-save-price"].indexOf(k)] }));
      const els = { ".current-price": el(), ".origin-price": el(), ".save-price": el(), ".product-variant-id": { ...el(), value: id }, ".product-variants-select": { options, selectedIndex: at } };
      const item = { querySelector: (q) => els[q] || null }, hear = (k, f) => { (on[k] ||= []).push(f); };
      try { new Function("document", "window", "Swiper", script)({ addEventListener: hear, querySelectorAll: (q) => (/product-item/.test(q) ? [item] : []) }, { addEventListener: hear }, class {}); } catch (e) { fails.push(`theme-patches/one-promotion-product.liquid: its script stops: ${e.message}`); }
      return { els, fire: (k) => (on[k] || []).forEach((f) => f({ target: { closest: () => item } })) };
    };
    const wrong = (what, { els }, id) => { const [now, was, save] = price[id];
      if (els[".product-variant-id"].value !== id || els[".current-price"].textContent !== now || els[".origin-price"].textContent !== was || (els[".save-price"].style.display === "none") !== !save) fails.push(`theme-patches/one-promotion-product.liquid: ${what}: the cart would get "${els[".product-variant-id"].value}" at ${els[".current-price"].textContent}, the list shows "${id}" at ${now}`); };
    wrong("a version picked before the page was ready", setUp(1, "hybrid"), "pro");
    for (const k of ["change", "submit", "pageshow"]) for (const [from, to] of [["hybrid", 1], ["pro", 0]]) { const c = setUp(1 - to, from); c.els[".product-variants-select"].selectedIndex = to; c.fire(k); wrong(`a version picked, then "${k}"`, c, Object.keys(price)[to]); }
    if (!/<div class="origin-price"\{% if target_save == 0 %\}/.test(card)) fails.push("theme-patches/one-promotion-product.liquid: the old price's place must always be there (hidden), or its script stops");
  }
  // prices and promises written by hand: the XRF's price is the store's, returns are the refund policy's
  {
    const find = (o) => (o && typeof o === "object" ? (o.handle === "onelaser-xrf-desktop-laser-machine" && o.price ? o : Object.values(o).map(find).find(Boolean)) : null);
    const price = find(JSON.parse(read("src/data/catalog.json")))?.price;
    const row = Object.values(JSON.parse(read(`${dir}/page.why-choose-onelaser.json`).replace(/^\s*\/\*[\s\S]*?\*\//, "")).sections).flatMap((x) => Object.values(x.blocks || {})).find((x) => x.settings?.product === "onelaser-xrf-desktop-laser-machine");
    const said = /'Price Range': '[^']*?\$([\d,]+)/.exec(row?.settings.product_parame || "")?.[1];
    for (const f of readdirSync(dir)) for (const [m] of read(join(dir, f)).matchAll(/\$[\d,.]+\s?\/\s?mo\b/g)) fails.push(`${dir}/${f}: "${m}" is typed in by hand and goes out of date (the machine pages show Affirm's own figure): say "Pay over time with Affirm." (EDITS in scripts/page-edits.py)`);
    if (!price || +String(said).replace(/,/g, "") !== price) fails.push(`${dir}/page.why-choose-onelaser.json: the XRF starts at $${price} in the store, the page says $${said} (EDITS in scripts/page-edits.py)`);
    if (/return window for every item/i.test(read(`${dir}/page.faq.json`))) fails.push(`${dir}/page.faq.json: not every item can be returned: name what the refund policy leaves out`);
  }
  // every "Download Brochure" has its form; the animated pictures of VertiGo are the light ones (a visitor loaded 12 MB of them, now 4)
  for (const f of readdirSync("theme-patches").filter((x) => /^product\..*\.json$/.test(x))) {
    const raw = read(join("theme-patches", f));
    for (const s of Object.values(JSON.parse(raw.replace(/^\s*\/\*[\s\S]*?\*\//, "")).sections)) if (s.type === "Product-specs-accordion" && !s.disabled && s.settings.btn_text && !s.settings.btn_link && !s.settings.btn_file) fails.push(`theme-patches/${f}: "${s.settings.btn_text}" leads nowhere: give it btn_file`);
    if (/-animated-2026/.test(raw)) fails.push(`theme-patches/${f}: use the "-light-20261222" copies of the animated pictures`);
  }
  // the demo hosts' buttons ask for a call only for a host the store does not show; run for real, with the addresses the app may write
  {
    if (!/hosts: \[\{% for p in collections\['demo-host'\]\.products %\}/.test(read("shopify-theme/snippets/os26-data.liquid"))) fails.push("snippets/os26-data.liquid must hand over the hosts the store has (hosts)");
    const { hostLinks } = await import("../src/shopify/teampages.js"), kept = [globalThis.window, globalThis.document, globalThis.CustomEvent], on = [];
    let asked = 0;
    globalThis.CustomEvent = class {};
    globalThis.window = { location: { pathname: "/pages/find-demo-host" }, __OS26__: { hosts: ["demo-host-bobby"] }, dispatchEvent: () => { asked += 1; } };
    globalThis.document = { addEventListener: (k, f, first) => on.push([k, f, first]) };
    hostLinks();
    const link = (href) => { const at = { href, target: "_blank" }; const a = { at, getAttribute: (k) => at[k] ?? null, setAttribute: (k, v) => { at[k] = v; }, removeAttribute: (k) => { delete at[k]; }, closest: (q) => (q === "a[data-host]" ? ("data-host" in at ? a : null) : /\/products\/demo-host-/.test(at.href) ? a : null) }; return a; };
    const click = (a) => { const n = asked, e = { target: a, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }; for (const first of [true, undefined]) for (const [k, f, c] of on) if (k === "click" && c === first) f(e); return asked > n; };
    for (const base of ["", "https://www.1laser.com", "https://1laser.com/en"]) for (const tail of ["", "/", "?x=1", "/?x=1#a"]) {
      if (click(link(`${base}/products/demo-host-bobby${tail}`))) fails.push(`src/shopify/teampages.js: ${base}/products/demo-host-bobby${tail} is in the store but opens the call`);
      if (!click(link(`${base}/products/demo-host-dale${tail}`))) fails.push(`src/shopify/teampages.js: ${base}/products/demo-host-dale${tail} is not in the store and must open the call`);
    }
    const again = link("/products/demo-host-dale"); click(again); again.at.href = "/products/demo-host-bobby";
    if (click(again)) fails.push("src/shopify/teampages.js: a link the app uses again for a host in the store still opens the call");
    const inDraft = [...on]; on.unshift(["click", (e) => { const a = e.target; if (a.at.href === "/pages/sales-consultation") a.at.href += "?view=os26"; }, true]); // as src/shopify/entry.jsx does in a draft's preview
    const seen = link("/products/demo-host-dale"); for (const [k, f] of inDraft) if (k === "pointerover") f({ target: seen });
    if (!click(seen)) fails.push("src/shopify/teampages.js: in a draft's preview the free call does not open from the map");
    const phone = link("/products/demo-host-dale"); click(phone); phone.at.href = "tel:+15550100";
    if (click(phone)) fails.push("src/shopify/teampages.js: a link the app uses again for a phone number still opens the call");
    [globalThis.window, globalThis.document, globalThis.CustomEvent] = kept;
  }
  // small words must stand out from their ground (4.5 : 1)
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((n, x, i) => n + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const main = read("src/styles.css"), pdp = read("src/shopify/pdp.css");
  const words = [
    ["src/styles.css --accent-ink", /--accent-ink: (#\w{6})/.exec(main)?.[1], ["#ffffff", "#f5f5f7", "#e6f6fe"]],
    ["src/shopify/pdp.css --pdp-link", /--pdp-link: (#\w{6})/.exec(pdp)?.[1], ["#ffffff", "#f5f5f7", "#e6f6fe"]],
    ['src/styles.css "Same" (.cm-row h4 em)', /\n\.cm-row h4 em \{[^}]*[; ]color: (#\w{6})/.exec(main)?.[1], ["#f0f0f2"]],
    ["src/shopify/pdp.css the machine page's own menu", /\.sticky-tab-nav__number\) \{ color: (#\w{6})/.exec(pdp)?.[1], ["#f3f3f3"]],
  ];
  for (const [what, color, grounds] of words) for (const g of grounds) if (!color || ratio(color, g) < 4.5) fails.push(`${what}: ${color || "no color"} on ${g} is ${color ? ratio(color, g).toFixed(1) : 0} : 1, at least 4.5 is needed`);
  for (const f of ["src/styles.css", ...readdirSync("src/shopify").filter((x) => x.endsWith(".css")).map((x) => `src/shopify/${x}`)]) if (/#0b7fc0/i.test(read(f))) fails.push(`${f}: #0b7fc0 is too light for words, use var(--accent-ink)`);
}

for (const k of Object.keys(COLLECTION_URL).filter(hasOwnCollection)) {
  if (!LIST_LEAD[k]) fails.push(`src/data/listPages.js: LIST_LEAD has no sentence for "${k}"`);
  if (!LIST_PICS[k] || !existsSync(`public/assets/${LIST_PICS[k]}`)) fails.push(`src/data/listPages.js: "${k}" has no picture (public/assets/${LIST_PICS[k] || "list/…"})`);
}
/* The card's "From" price: what the store has in the collection, and only what can be bought (review findings 12-21) */
{
  const m = [{ handle: "xrf", price: 4499, available: true, x: 1 }, { handle: "cobra-8", price: 3999, available: false }, { handle: "cobra-10", price: 4999, available: true }];
  const got = [startPrice(m, (p) => p.x, 359900), startPrice(m, (p) => /cobra/.test(p.handle)), startPrice(m, () => true, null), startPrice([m[1]], () => true)];
  if (got.join() !== "3599,4999,0,0") fails.push(`src/data/listPages.js: startPrice gives ${got.join(", ")}, expected 3599, 4999, 0, 0`);
  if (!/__OS26__\.from = /.test(read("shopify-theme/sections/os26-info.liquid"))) fails.push("sections/os26-info.liquid must hand over each collection's lowest price in stock (window.__OS26__.from)");
  for (const u of Object.entries(COLLECTION_URL).filter(([k, v]) => hasOwnCollection(k) && v.startsWith("/collections/") && !["machines", "accessories", "materials", "previous-generation"].includes(k)).map(([, v]) => v.replace("/collections/", ""))) if (!read("shopify-theme/sections/os26-info.liquid").includes(u)) fails.push(`sections/os26-info.liquid: os26_cols lacks "${u}", so its card would guess the "From" price`);
}
if (!(reviewTime("Nov 2, 2026") > reviewTime("Oct 2026") && reviewTime("Nov 2026") < reviewTime("Nov 2, 2026") && reviewTime("May 2025") > 0)) fails.push("src/data/listPages.js: reviewTime puts the reviews in the wrong order");
/* A search that matched a color shows, opens and adds that color (review finding 12-21) */
{
  const red = { id: "676", title: "Fluorescent Red" }, p = { variants: [{ id: "1", title: "Clear" }, red] };
  if (matchedOption(p, "/products/x?_pos=7&_ss=r&variant=676") !== red || matchedOption(p, "/products/x?_pos=7") || matchedOption({ variants: [red] }, "/products/x?variant=676")) fails.push("src/data/listPages.js: matchedOption must give the option the address names, and only where there is a choice");
  if (!/\{\{ r\.handle \| json \}\}, \{\{ r\.url \| json \}\}/.test(read("shopify-theme/sections/os26-search.liquid"))) fails.push("sections/os26-search.liquid must hand over each product's own address (r.url), or the matched color is lost");
  if (!/<Card [^>]*to=\{url\} option=\{matchedOption\(p, url\)\}/.test(read("src/pages/Search.jsx"))) fails.push("src/pages/Search.jsx: the card needs to={url} and option={matchedOption(p, url)}");
  const asks = [.../useState\(askedVariant\)|const asked = askedVariant\(\)/g[Symbol.matchAll](read("src/pages/Supply.jsx"))];
if (!/const made = k !== machine && VERSION_FOR\[product\.handle\]\?\.\[k\]; if \(made && !made\.includes\(variant\.title\)\) setPicked\(null\);/.test(readFileSync("src/pages/Supply.jsx", "utf8"))) fails.push("src/pages/Supply.jsx: picking a machine may drop the chosen version only where VERSION_FOR knows the right one, or another part lands in the cart");
  if (asks.length < 2) fails.push('src/pages/Supply.jsx: the material and the accessory page must both open on the option in the address (?variant=)');
}
/* What the finder says it asks about must be among its questions: it promised to weigh the budget, which it never asks */
if (!STEPS.some((x) => x.id === "budget")) for (const f of ["src/pages/HelpChoose.jsx", "src/pages/Collection.jsx"]) for (const [, said] of read(f).matchAll(/t\("(Answer [^"]*questions[^"]*)"\)/g)) if (/budget|price/i.test(said)) fails.push(`${f}: "${said.slice(0, 80)}…" speaks of a budget; the finder has no such question (STEPS in src/components/finderRules.js)`);

/* A button without an address goes to the page's form only where it is named (gpt-review 12-21): any other such link may
   belong to an app or a script of the team's */
{ const s = read("src/shopify/teampages.js"); if (!/const buttons = TO_FORM\[/.test(s) || !/if \(buttons\) main\.addEventListener\("click"/.test(s) || !/closest\?\.\(buttons\.join\(\)\)/.test(s)) fails.push("src/shopify/teampages.js: only the buttons listed in TO_FORM, on their page, may lead to the form"); }
/* the pages' word list must not be empty: they would stay English */
/* 6. On a phone nothing the team wrote is cut off: wide tables slide, players fit the column, long names end in "…", three
      columns become one, and a headline never sits on a card's round corner (12-23, every page looked at on a phone). */
{
  const rules = [], add = (f) => postcss.parse(read(f)).walkRules((r) => rules.push({ f, s: r.selector.replace(/\s+/g, " "), phone: r.parent.type === "atrule" && /max-width/.test(r.parent.params), d: Object.fromEntries(r.nodes.filter((n) => n.type === "decl").map((n) => [n.prop, n.value])) }));
  add(css); add(process.argv[3] || "src/styles.css");
  const has = (sel, prop, val, phone) => rules.some((r) => r.s.includes(sel) && (!phone || r.phone) && val.test(r.d[prop] || ""));
  const want = [
    [".su-desc table", "overflow-x", /auto/, false, "a wide table in a product's full description runs off the screen"],
    [".su-desc iframe", "width", /^100%/, false, "a video in a product's full description is wider than the phone"],
    [".author-box", "text-overflow", /ellipsis/, false, "long names on /pages/community-videos are cut in the middle of a letter"],
    ['.video-item_youtube[data-src=""]', "display", /none/, false, "a video without a number shows as a black box"],
    [".suppo_list", "grid-template-columns", /^minmax\(0, 1fr\)$/, true, "/pages/education squeezes three columns of tiny words onto a phone"],
    ['[class*="ai-text-wrapper-"]', "padding", /32px/, true, "the button on /pages/sample-testing is cut by the card's edge"],
  ];
  for (const [sel, prop, val, phone, why] of want) if (!has(sel, prop, val, phone)) fails.push(`${why}: "${sel}" needs ${prop} ${val}${phone ? " inside the phone rules" : ""}`);
  for (const r of rules) if (/ai-media-text-container-/.test(r.s) && /hidden/.test(r.d.overflow || "")) fails.push('pages.css: "ai-media-text-container" also holds the headline: overflow hidden cuts its first letter (/pages/makerboost)');
}
if (JSON.parse(read("src/locales/pages/team-pages/keys.json")).length < 500) fails.push("src/locales/pages/team-pages/keys.json is (nearly) empty: the team's pages would stay English in every language");
if (fails.length) { console.error(`\n[team pages] ${fails.length} problem(s):\n  ${fails.slice(0, 30).join("\n  ")}\n(see the notes at the top of scripts/check-team-pages.mjs)`); process.exit(1); }
console.log(`team pages: ${look.length} pages in the new look and translated, ${Object.keys(LIST_PICS).length} listing pictures`);
