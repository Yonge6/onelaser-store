// A product page of the old theme with its own word list (src/shopify/pagetext.js, XRF Gen2) must be complete in every
// language of the language switch: each English piece in src/locales/pages/<page>/keys.json has a translation in
// <code>.json for zh, ja, es, fr and de, with the same number gaps ({0}, {1}…), and nothing else. Also, every page in
// PAGES (src/shopify/pagetext.js) has a folder and every folder is in PAGES.
// Fix: add the missing translation to src/locales/pages/<page>/<code>.json (keep each {n} exactly once), or take out a
// key the page no longer shows from keys.json and from every <code>.json.
import fs from "fs";
const root = new URL("../src/locales/pages/", import.meta.url);
const LANGS = ["zh", "ja", "es", "fr", "de"];
const bad = [];
const src = fs.readFileSync(new URL("../src/shopify/pagetext.js", import.meta.url), "utf8");
const listed = [...(src.match(/export const PAGES = \{([^}]*)\}/)?.[1] || "").matchAll(/:\s*"([\w-]+)"/g)].map((m) => m[1]);
const dirs = fs.readdirSync(root).filter((d) => fs.statSync(new URL(d, root)).isDirectory());
for (const d of dirs) if (!listed.includes(d)) bad.push(`src/locales/pages/${d} is not in PAGES (src/shopify/pagetext.js)`);
for (const p of listed) if (!dirs.includes(p)) bad.push(`PAGES has "${p}" but src/locales/pages/${p}/ does not exist`);
const gaps = (s) => (s.match(/\{\d+\}/g) || []).sort().join("");
let total = 0;
for (const page of dirs) {
  const keys = JSON.parse(fs.readFileSync(new URL(`${page}/keys.json`, root), "utf8"));
  total += keys.length;
  if (new Set(keys).size !== keys.length) bad.push(`${page}/keys.json lists a piece twice`);
  for (const code of LANGS) {
    const file = new URL(`${page}/${code}.json`, root);
    if (!fs.existsSync(file)) { bad.push(`src/locales/pages/${page}/${code}.json is missing`); continue; }
    const words = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const k of keys) {
      const v = words[k];
      if (typeof v !== "string" || !v.trim()) bad.push(`${page}/${code}.json: no translation for "${k.slice(0, 70)}"`);
      else if (gaps(v) !== gaps(k)) bad.push(`${page}/${code}.json: "${k.slice(0, 50)}" must keep the gaps ${gaps(k) || "(none)"}, has ${gaps(v) || "(none)"}`);
    }
    const extra = Object.keys(words).filter((k) => !keys.includes(k));
    if (extra.length) bad.push(`${page}/${code}.json has ${extra.length} pieces not in keys.json (first: "${extra[0].slice(0, 60)}")`);
  }
}
/* Our own words on the machine pages (cards, their popups, videos, the four points, the spec list) are in the page's list, so
   later copy cannot stay English for readers of another language (gpt-review 12-21). The template's file → its list. */
const LIST = [[/hydra-\d+-gen2/, "hydra-gen2"], [/xrf-model|demo-host/, "xrf-gen2"], [/vertigo/, "vertigo"], [/hydra-(9|16)-new/, "hydra-gen1"], [/cobra-galvo/, "cobra-galvo"], [/cobra/, "cobra"]];
const { NUM, translate } = await import("../src/shopify/pagetext.js");
/* Run for real: a comma after a number is the sentence's, so the text is found (gpt-review 12-22: the cart's line stayed English). */
for (const [page, text] of [["cobra", "1 of 2, ships within 30 business days"], ["hydra-gen1", "1 of 2, ships within 30 business days"], ["vertigo", "1 of 2, ships within 30 business days"], ["cobra", "Cobra 8, 10 or 14: which size should I get?"]])
  for (const code of LANGS) if (!translate(text, JSON.parse(fs.readFileSync(new URL(`${page}/${code}.json`, root), "utf8")))) bad.push(`${page}/${code}.json: "${text}" is not translated on the page (NUM in src/shopify/pagetext.js must leave the comma to the sentence)`);
const patches = new URL("../theme-patches/", import.meta.url);
let words = 0;
// written by the pre-order app and the delivery box, not by a template: on every machine's page (12-21: English on three)
for (const page of ["hydra-gen2", "xrf-gen2", "vertigo", "hydra-gen1", "cobra", "cobra-galvo"]) {
  const has = JSON.parse(fs.readFileSync(new URL(`${page}/keys.json`, root), "utf8"));
  for (const k of ["Ships within {0} business days.", "Pre-order. Ships within {0} business days."]) if (!has.includes(k)) bad.push(`${page}/keys.json: "${k}" is missing (the pre-order app writes it)`);
}
// the popups' and buttons' own words (src/shopify/pdp.js) that the Hydra Gen2 list has belong in every machine's list
{
  const js = fs.readFileSync(new URL("../src/shopify/pdp.js", import.meta.url), "utf8");
  const own = JSON.parse(fs.readFileSync(new URL("hydra-gen2/keys.json", root), "utf8")).filter((k) => /[a-z]{3}/.test(k) && k.length > 3 && !k.startsWith("{") && js.includes(`"${k}"`));
  for (const page of ["xrf-gen2", "vertigo", "hydra-gen1", "cobra", "cobra-galvo"]) { const has = new Set(JSON.parse(fs.readFileSync(new URL(`${page}/keys.json`, root), "utf8"))); for (const k of own) if (!has.has(k)) bad.push(`${page}/keys.json: "${k}" is said by src/shopify/pdp.js and has no translation there: copy it from hydra-gen2`); }
}
/* What pdp.js says of one machine alone (NEEDS: cooling, ventilation, goggles, rotary, software), and the Cobra Galvo's buy box while it has
   no price (snippets/os26-pdp.liquid, run for real): in that page's list too (gpt-review 12-24, blocked: they stayed English in every language). */
{
  const { PAGES } = await import("../src/shopify/pagetext.js"), { Liquid } = await import("liquidjs");
  const js = fs.readFileSync(new URL("../src/shopify/pdp.js", import.meta.url), "utf8"), NEEDS = new Function(`return ${/const NEEDS = (\[\n[\s\S]*?\n {2}\]);/.exec(js)[1]}`)();
  const keysOf = (page) => new Set(JSON.parse(fs.readFileSync(new URL(`${page}/keys.json`, root), "utf8"))), keyOf = (t) => { let n = 0; return t.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim().replace(NUM, () => `{${n++}}`); };
  const want = (page, text, from) => { if (/[A-Za-z]{2,}/.test(text.replace(/\$?x+(,xxx)?/g, "")) && !keysOf(page).has(keyOf(text))) bad.push(`${page}/keys.json: "${keyOf(text).slice(0, 110)}" is said by ${from} and has no translation there`); };
  // the filter the list names is chosen by machine: the whole sentence, as pdp.js puts it together (gpt-review 12-24, blocked: only another filter's was there)
  const FILTER_NAME = new Function(`return ${/const FILTER_NAME = (\{.*?\});/.exec(js)[1]}`)(), pick = /filter: (needs\?\.desk.*?),\n/.exec(js)[1], line = /"Indoor filtration", ("Can't.*? indoors\.")/.exec(js)[1];
  for (const [h, page] of Object.entries(PAGES)) {
    const needs = NEEDS.find(([re]) => re.test(h))?.[1];
    if (needs) want(page, new Function("needs", "hydraSize", "FILTER_NAME", `const PARTS_OF = { filter: ${pick} }; return ${line};`)(needs, Number(/hydra-(\d+)-/.exec(h)?.[1] || 0), FILTER_NAME), "the list of what a machine needs in src/shopify/pdp.js");
  }
  for (const [re, o] of NEEDS) for (const page of new Set(Object.keys(PAGES).filter((h) => re.test(h)).map((h) => PAGES[h])))
    for (const t of [o.cool, o.vent?.[0], o.vent?.[2], o.goggles && "Laser goggles", o.goggles && "Required", o.goggles, o.turn, o.soft && `${o.soft} LightBurn Pro license, final sale.`].filter(Boolean)) want(page, t, "NEEDS in src/shopify/pdp.js");
  const engine = new Liquid({ strictFilters: false });
  for (const x of ["money", "t", "payment_type_svg_tag"]) engine.registerFilter(x, () => "");
  const src = fs.readFileSync(new URL("../shopify-theme/snippets/os26-pdp.liquid", import.meta.url), "utf8").replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, "").replace(/\{%- render 'os26-soon', p: product -%\}/g, "{{ is_soon }}").replace(/\{%- render [^%]*-%\}/g, "");
  // the box and its popups on every machine's page (four pages had the support popup in English)
  for (const [page, handle, price] of [["cobra-galvo", "cobra-galvo-fiber-laser-marking-machine", 0], ...["hydra-gen2", "xrf-gen2", "vertigo", "hydra-gen1", "cobra"].map((p) => [p, Object.keys(PAGES).find((h) => PAGES[h] === p), 100])]) {
    const html = await engine.parseAndRender(src, { is_soon: price ? "" : "soon", theme: { role: "unpublished" }, product: { handle, title: "Cobra Galvo", type: "Laser", price, variants: [{}, {}] }, shop: { enabled_payment_types: [] }, routes: { root_url: "/" } });
    if (html.includes("price-os26-draft") === price > 0) bad.push(`check-page-text.mjs: the buy box of ${page} is not the one its page has, so its words are not looked at`);
    for (const t of html.replace(/<(svg|style|script)[\s\S]*?<\/\1>/g, "<>").replace(/<!--[\s\S]*?-->/g, "").split(/<[^>]*>/)) if (!/^\s*(Cobra Galvo|\(626\).*)?\s*$/.test(t)) want(page, t, "snippets/os26-pdp.liquid");
    for (const [, t] of html.matchAll(/data-os26-note="([^"]*)"/g)) want(page, t, "the warranty popup's note in snippets/os26-pdp.liquid");
  }
}
const SAME = /(?<![A-Za-z])(?:mm|in|lb|kg|dB|GB|Hz|DPI|dpi|MP|RF|USB|Wi-Fi|GT5c?|macOS|Windows|LightBurn|MakerBoost|AI|RDWorks|FumeGuard™|XFocus™|XRF|Hydra|Cobra|VertiGo|Gen2|Pro)(?![A-Za-z])/g;
// a unit may stand right behind its number ("16MP"), and a word that only begins like a unit still counts
for (const [t, left] of [["16 MP", false], ["16MP", false], ["70dB", false], ["Noise", true], ["Interlocks", true]]) if (/[A-Za-z]{2,}/.test(t.replace(SAME, " ")) !== left) bad.push(`SAME in scripts/check-page-text.mjs takes "${t}" for ${left ? "a unit" : "a word"}`);
for (const f of fs.readdirSync(patches).filter((x) => /^product\..+\.json$/.test(x))) {
  const list = LIST.find(([re]) => re.test(f))?.[1];
  if (!list) continue; // the XT page keeps its English words, as before
  const keys = new Set(JSON.parse(fs.readFileSync(new URL(`${list}/keys.json`, root), "utf8")));
  const { sections } = JSON.parse(fs.readFileSync(new URL(f, patches), "utf8").replace(/^\s*\/\*[\s\S]*?\*\//, ""));
  const say = [];
  for (const x of Object.values(sections)) {
    if (x.disabled) continue;
    const blocks = Object.values(x.blocks || {}).filter((b) => !b.disabled).map((b) => b.settings || {});
    if (x.type === "os26-pdp-highlights") {
      say.push(x.settings.heading, x.settings.text);
      // the film under the core tiles: its title, its line, the name and line of each part, and the words on its keys
      if (x.settings.film) say.push(x.settings.film_title, x.settings.film_text, "Full screen", "Turn on sound", "Turn off sound", ...(x.settings.film_parts || "").split("\n").flatMap((l) => l.split("|").slice(0, 2).map((t) => t.trim())));
      for (const c of blocks) say.push(c.title, c.text, c.lead, c.group, c.claim, ...(c.facts || "").split("|"), ...(c.items || "").split("\n").flatMap((l) => l.split("|").slice(1, 3)));
    }
    if (x.type === "Slide-introduction-imgs") say.push(x.settings.title, x.settings.description, ...blocks.flatMap((c) => [c.subtitle, c.content]));
    // the question list: a link or bold word cuts an answer into pieces, and each piece is looked up on its own
    if (x.type === "product-feature-faq") say.push(x.settings.title, ...blocks.flatMap((c) => [c.question, ...(c.answer || "").split(/<[^>]+>/)]));
    if (x.type === "one-combination-blocks") say.push(...blocks.flatMap((c) => [c.title, ...(c.description || "").split(/<[^>]+>/)]));
    if (x.type === "Product-specs-accordion") say.push(x.settings.description, ...blocks.flatMap((c) => [c.group_title, c.label, c.value, c.value_note]));
  }
  const html = [...say, ...Object.values(sections).filter((x) => x.type === "product-feature-faq" && !x.disabled).flatMap((x) => Object.values(x.blocks || {}).filter((b) => !b.disabled).map((b) => b.settings?.answer || ""))];
  // "See the <a>Refund Policy</a>.": the page adds the full stop, so the link's own words must not end with one (gpt-review 12-21)
  if (/<\/(?:a|b|strong)>\s*\.\s*</.test(html.join(" ")) && !keys.has(".")) bad.push(`${f}: "." stands alone after a link: add it to src/locales/pages/${list} ("。" in zh and ja)`);
  for (const m of html.join(" ").matchAll(/>([^<>]+)<\/(?:a|b|strong)>\s*\./g)) for (const code of LANGS) {
    const v = JSON.parse(fs.readFileSync(new URL(`${list}/${code}.json`, root), "utf8"))[m[1].trim()];
    if (/[.。]$/.test(v || "")) bad.push(`${list}/${code}.json: "${m[1].trim()}" ends with a full stop and the page adds another: take it out`);
  }
  for (const t of say) {
    const plain = (t || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    let n = 0;
    const key = plain.replace(NUM, () => `{${n++}}`);
    // figures, units and names read the same everywhere; every other word counts, a single capitalized one too ("Noise", gpt-review 12-23)
    if (!/[A-Za-z]{2,}/.test(plain.replace(SAME, " "))) continue;
    words++;
    if (!keys.has(key)) bad.push(`${f}: "${plain.slice(0, 80)}" is not in src/locales/pages/${list}: add it to keys.json and to the five languages`);
  }
}
/* The cart drawer is the same on every page: its words read the same too ("购物车" here, "你的购物车" there, the user, 12-23) */
const DRAWER = ["Your cart", "Your cart is empty", "Order special instructions", "Have an account?", "to check out faster.", "Check out", "Continue shopping", "View cart", "Added to your cart"];
for (const code of LANGS) {
  const words = (page) => JSON.parse(fs.readFileSync(new URL(`${page}/${code}.json`, root), "utf8")), cart = words("cart");
  for (const page of dirs) for (const k of DRAWER) { const w = words(page)[k]; if (w && w !== cart[k]) bad.push(`${page}/${code}.json: "${k}" is "${w}" here and "${cart[k]}" in cart/${code}.json: the drawer must read the same on every page`); }
}
/* Two lists make up a page (the drawer's and its own): one that does not arrive must not keep the other from being used. */
{
  const code = fs.readFileSync(new URL("../../shopify/pagetext.js", root), "utf8");
  if (/Promise\.all\(/.test(code) || !/Promise\.allSettled\(/.test(code)) bad.push("src/shopify/pagetext.js: load the lists with Promise.allSettled and use those that arrived");
}
if (bad.length) { console.error(`page text:\n  - ${bad.slice(0, 30).join("\n  - ")}${bad.length > 30 ? `\n  … ${bad.length - 30} more` : ""}`); process.exit(1); }
console.log(`page text: ${dirs.length} page(s), ${total} pieces, complete in ${LANGS.length} languages; ${words} lines of the machine pages have theirs`);
