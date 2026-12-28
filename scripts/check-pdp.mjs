/* The machine product pages (templates kept in theme-patches/, written by scripts/pdp-templates.py).
   Stops: a card that opens nothing, a page that grows long again, a wrong machine's picture, a second buy bar,
   and a ship date that has gone by. Run by npm run theme. */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { own, rules, target } from "./css-read.mjs";
import { homeReviews, reviewSeries, reviewSet, trustpilot } from "../src/data/site.js";
import { VERSIONS, versionIn } from "../src/data/compare.js";
/** The page menu as shown, in its order: only menus and tabs that are on. */
const menuTabs = (sections) => Object.values(sections).filter((x) => x.type === "sticky-tab-nav" && !x.disabled).flatMap((x) => (x.block_order || []).map((k) => x.blocks?.[k]).filter((b) => b && !b.disabled).map((b) => b.settings || {}));
/** The machine of each template, for reviewSeries() */
const MACHINE = { "product.cobra8.json": "cobra-8-90w-co2-laser-engraver-cutter", "product.cobra-2.json": "cobra-10-100w-co2-laser-engraver-cutter", "product.cobra14.json": "cobra-14-130w-co2-laser-engraver-cutter", "product.cobra-galvo.json": "cobra-galvo-fiber-laser-marking-machine", "product.vertigo-new-202610126.json": "vertigo-vertical-laser-engraver",
  "product.xrf-model.json": "onelaser-xrf-desktop-laser-machine", "product.demo-host-detail.json": "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube" };
const machineOf = (name) => MACHINE[name] || /hydra-\d+/.exec(name)?.[0] || "";
/* Reviews are of the page's own series or not there at all (the user, 12-24: "隐藏"), and the menu says what it leads to. "own": the series has reviews
   (reviewSeries, src/data/site.js). "videos": the page may leave its videos out too (the Cobra Galvo, until somebody has filmed one). */
function ownersProblems(sections, own, mayWait) {
  const out = [], says = !sections.os26_highlights?.settings.hide_owners, tabs = menuTabs(sections).filter((t) => t.target_id === "Reviews"), tab = tabs[0], films = Object.values(sections).some((x) => x.type === "Slide-introduction-imgs" && !x.disabled);
  if (own && !says) out.push('"What owners say" is left out, and this series has reviews of its own: take reviews_later or owners_later out of scripts/pdp-plans.py');
  if (!own && says) out.push("this series has no reviews of its own, so the page would show other machines' owners: reviews_later=True in scripts/pdp-plans.py, or its reviews in reviewSeries and reviewSets (src/data/site.js)");
  if (!films && !mayWait) out.push("the videos are gone");
  if (!films && says) out.push('the videos are left out and "What owners say" is there: they wait together (owners_later in scripts/pdp-plans.py)');
  if (tabs.length > 1) out.push(`the page menu leads to the videos ${tabs.length} times (${tabs.map((t) => t.title).join(", ")})`);
  if (films !== !!tab) out.push(films ? "the page menu does not lead to the videos (target Reviews)" : 'the page menu leads to "Reviews", and the videos are left out');
  if (films && tab && tab.title !== (says ? "Reviews" : "Videos")) out.push(`the page menu calls the videos "${tab.title || ""}": "${says ? "Reviews" : "Videos"}" is what they are with the reviews ${says ? "there" : "left out"}`);
  return out;
}

const fails = [];
{ // ownersProblems() itself: the three ways a page may stand, with and without reviews of its own, and the menus a draft may hold (gpt-review 12-24, blocked)
  const page = (films, says, title, more = {}) => ({ os26_highlights: { type: "os26-pdp-highlights", settings: says ? {} : { hide_owners: true } }, v: { type: "Slide-introduction-imgs", ...(films ? {} : { disabled: true }), blocks: {}, block_order: [] },
    m: { type: "sticky-tab-nav", blocks: title === null ? {} : { t: { type: "tab", settings: { title, target_id: "Reviews" } } }, block_order: title === null ? [] : ["t"] }, ...more });
  const old = { old: { type: "sticky-tab-nav", disabled: true, blocks: { t: { type: "tab", settings: { title: "Reviews", target_id: "Reviews" } } }, block_order: ["t"] } };
  for (const [what, sections, own, mayWait, bad] of [["its own reviews", page(true, true, "Reviews"), true, false, 0], ["videos, no reviews yet", page(true, false, "Videos"), false, false, 0], ["neither yet", page(false, false, null), false, true, 0],
    ["neither yet, and an old menu switched off", page(false, false, null, old), false, true, 0], ["a switched-off menu without blocks", page(true, false, "Videos", { old: { type: "sticky-tab-nav", disabled: true } }), false, false, 0], ["a menu without blocks", page(false, false, null, { old: { type: "sticky-tab-nav" } }), false, true, 0],
    ["other machines' reviews", page(true, true, "Reviews"), false, false, 1], ["reviews there, and left out", page(true, false, "Videos"), true, false, 1], ["the tab without a name", page(true, false, ""), false, false, 1], ["the tab gone", page(true, false, null), false, false, 1], ["two tabs to the videos", page(true, false, "Videos", { more: { type: "sticky-tab-nav", blocks: { t: { type: "tab", settings: { title: "Reviews", target_id: "Reviews" } } }, block_order: ["t"] } }), false, false, 1], ["videos gone", page(false, false, null), false, false, 1]])
    if (ownersProblems(sections, own, mayWait).length !== bad) fails.push(`check-pdp.mjs ownersProblems(), ${what}: ${ownersProblems(sections, own, mayWait).join(" / ") || "no problem"}, expected ${bad}`);
}
const NO_OVERVIEW = ["xrf"]; // the team made no all-features picture of this one
const LOOKALIKE = [["g6Dcglv9sxE", "ZQ_VhgOepXE"]]; // two films, one cover: never on one page
// the team's pictures that show every feature of a machine at once
// words printed in a team picture above the cards (lower case, CO2 with a plain 2)
const BANNER_WORDS = {
  "OneLaser_Hydra_Gen2_listing.jpg": ["the endgame of industrial co2 lasers", "built for nonstop, repeatable output"],
};
// every machine page follows the Hydra Gen2 one (the user, 12-21; docs/machine-page-sample.md)
// the team's films under the core tiles: name in Drive, the shop's file, its copy for phones, seconds
const FILMS = { // family: the file on Drive, the two copies in the shop, its length, how many parts tell it
  xrf2: ["OneLaser-XRF-Gen2-V13-4K60", "244598b863e5457799cc41686fa93257", "31963263307c4f8e97fc1b02d4f86ee7", 38.1, 4],
  vertigo: ["VertiGo-V8-1080p60", "7c3c95f82708476e9de85ca1c85ce6e6", "bad20ab10b884fe5a727e327eab01df0", 38.1, 4],
  galvo: ["OneLaser-Cobra-Galvo-M60-1080p60", "8cd95f3f49244347b5156bebb45d53b0", "d363c122cf25403d907a0373c27bcaeb", 38.1, 4],
  hydra2: ["OneLaser-Hydra-13-Gen2-V5-1080p60", "bbccad08314444b1843ca058605c63f0", "beeeac0f0aed4b0da6d66bac060ebcc4", 52.1, 5],
};
const FAMILY = (name) => (/hydra-\d+-gen2/.test(name) ? "hydra2" : /hydra-(9|16)-new/.test(name) ? "hydra1" : /xrf-model/.test(name) ? "xrf" : /demo-host/.test(name) ? "xrf2" : /xt-model/.test(name) ? "xt" : /vertigo/.test(name) ? "vertigo" : /cobra-galvo/.test(name) ? "galvo" : /cobra/.test(name) ? "cobra" : "");
// what must not be said about a machine, and why
const NEVER = {
  xrf: [[/Leadshine|20% lighter|Hydra-derived/i, "the XRF Gen2 page lists it as new in Gen2"], [/\b(5|12) ?MP\b/, "the team's page gives the first XRF's camera as 5 MP and as 12 MP"], [/IVS|print and cut/i, "the print-and-cut camera is new in Gen2"]],
  vertigo: [[/30,000/, "the team's own note says the tube life is not a confirmed VertiGo figure"]],
  // the team's workbook, 12-24: what it says not to publish, what its own test contradicts, what the machine cannot do
  galvo: [[/vertical surface|(mark|engrav)\w* (the |its )?(top and (the )?)?sides?\b|more than one side/i, "marking the sides of a piece is not to be offered for now (the user, 12-24)"], [/0\.01|0\.05|0\.5 mm|2,000 mm\/s|4,000 mm\/s/, "the workbook's test does not bear out ±0.01 mm, and its measured values are marked not for publishing"], [/emergency stop/i, "the stop button is not an industrial emergency stop"], [/full[- ]color|any (?:material|metal)|every color/i, "color works on certain metals only"], [/\bRF\b|Hydra|CO₂ laser tube/, "it is a fiber laser"], [/10,000 mm\/s(?! positioning)(?!\. Marking)/, "10,000 mm/s is the mirrors' rated positioning speed, not a marking speed: say so"]],
  cobra: [[/\bRF\b/, "the Cobra has a glass tube"], [/300\+ materials/, "300+ counts the optional infrared module"], [/2,000 DPI|0\.07 mm/, "that is an RF machine's figure"]],
  hydra1: [[/2,000 mm\/s|\b4G\b/, "that is Hydra Gen2's speed"], [/MakerBoost/, "the first Hydra's page names LightBurn and RDWorks only"]],
};
const OVERVIEWS = /web\.webp"|Hydra_core_advantage|feature-overview-v1\.webp|FeatureOverviewCapabilities|features-overview-user|8AEF514F-176E-4530-BF28-CC94F6932738|os26-galvo-overview/;
const read = (f) => readFileSync(f, "utf8");
const names = readdirSync("theme-patches").filter((f) => /^product\..+\.json$/.test(f));
if (names.length < 14) fails.push(`theme-patches holds ${names.length} machine templates, expected 14: run scripts/pdp-templates.py`);

// the user (12-20): the owners' score opens the same reviews popup on a machine page as on the home page. One section, one
// popup (openPopup), and the popup on every kind of page knows "reviews" and the Trustpilot list behind it.
{
  const owners = /export function OwnerReviews[\s\S]*?\n}\n/.exec(read("src/pages/Home.jsx"))?.[0] || "";
  if (!/<button [^\n]*className="irv-score"[^\n]*onClick=\{\(\) => openPopup\("reviews"/.test(owners)) fails.push('src/pages/Home.jsx, OwnerReviews: the score must be a button that opens the reviews popup (openPopup("reviews")) wherever the section stands');
  for (const f of ["src/App.jsx", "src/shopify/Popup.jsx"]) if (!/p\.kind === "trustpilot"\) return <ReviewsDialog/.test(read(f)) || !/onTrustpilot=/.test(read(f))) fails.push(`${f}: the reviews popup's Trustpilot button opens nothing (Popup: onTrustpilot, kind "trustpilot")`);
}

// the user (12-20): the reviews section of a Hydra page is Hydra owners only, no XRF, VertiGo or Cobra, in the section and its
// popup. And everywhere: a large quote is word for word in that person's own review.
{
  const hydra = reviewSet(reviewSeries("hydra-9-gen-2-70w-rf-co2-dual-laser-machine"));
  for (const r of [...hydra.items, ...hydra.quotes, ...hydra.machines.map((m) => ({ name: "score", product: m.name }))]) if (!/^Hydra/.test(r.product)) fails.push(`src/data/site.js, reviewSets.hydra: ${r.name} is about ${r.product}; a Hydra page shows Hydra owners only`);
  for (const [set, items] of [[hydra, hydra.items], [reviewSet("xrf"), reviewSet("xrf").items], [reviewSet(""), [...homeReviews.items, ...trustpilot.items]]]) for (const x of set.quotes) if (!items.some((r) => r.name === x.name && r.text.replace(/\s+\./g, ".").includes(x.q.replace(/[.!]$/, "")))) fails.push(`src/data/site.js: the large quote "${x.q}" is not word for word in ${x.name}'s review`);
  for (const [k, re] of [["xrf", /^XRF/]]) for (const r of [...reviewSet(k).items, ...reviewSet(k).quotes]) if (!re.test(r.product)) fails.push(`src/data/site.js, reviewSets.${k}: ${r.name} is about ${r.product}`);
  if (!/<PdpReviews [^>]*series=\{reviewSeries\(handle\)\}/.test(read("src/shopify/entry.jsx"))) fails.push("src/shopify/entry.jsx: PdpReviews needs series={reviewSeries(handle)}, or a Hydra page shows the reviews of other machines");
  if (!/const SKIP = "#os26-revs, #os26-compare, /.test(read("src/shopify/pagetext.js"))) fails.push("src/shopify/pagetext.js: SKIP must hold #os26-revs and #os26-compare, which translate themselves; or single words of an English review are swapped");
  if (!/near = e\.isIntersecting && e\.intersectionRatio >= 0\.5;/.test(read("src/shopify/pdp.js"))) fails.push("src/shopify/pdp.js: the speed picture's 3.5 seconds count from when half the card is in view (intersectionRatio), not from its first pixel");
  if (/os26-judge|<button|<a /.test(read("src/components/PdpReviews.jsx"))) fails.push("src/components/PdpReviews.jsx: the reviews look the same on every machine page, as on Hydra's (user, 12-21): no link or button of their own under them");
  if (!/if \(series\) return <OwnerReviews series=\{series\} \/>/.test(read("src/components/PdpReviews.jsx"))) fails.push("src/components/PdpReviews.jsx: a Hydra page shows its reviews without a line above them (the user, 12-20)");
  if (!/openPopup\("reviews", \{ series \}\)/.test(read("src/pages/Home.jsx")) || !/const own = reviewSet\(start\?\.series\)/.test(read("src/pages/Home.jsx"))) fails.push("src/pages/Home.jsx: the reviews popup must show the same owners as the section it was opened from (series)");
  // "详情，都用蓝色": the text links of a machine's page
  for (const sel of [".os26-hl-more", ".os26-card-more", ".os26-pdp-which", ".os26-proof-all"]) if (!read("src/shopify/pdp.css").split("\n").some((l) => l.startsWith(`${sel} {`) && /[ ;]color: var\(--pdp-link\)/.test(l))) fails.push(`src/shopify/pdp.css: ${sel} is a text link and must be blue (color: var(--pdp-link)), red is for price, promotions and the main button`);
  { // what is read on a machine's page: the spec table's lines and the FAQ's answers 18px (16px on a phone), the cards' sentences 16px (the user, 12-23: they were 12px and 14px)
    const css = read("src/shopify/pdp.css"), sizes = (sel) => [...css.matchAll(/^(.*)\{ font-size: (\d+)px !important/gm)].filter((m) => m[1].includes(sel)).map((m) => +m[2]);
    if (sizes(".cmp-table :is(th, td)").some((x) => x > 16)) fails.push("src/shopify/pdp.css: the popups' two-column tables are 16px, like the text around them (the user, 12-23: 18px was too large)");
    for (const [sel, wide, phone] of [[".spec-row :is(.spec-label, .spec-value, .spec-value *)", 18, 16], [".faq-answer-content :is(p, li", 18, 16], [".feature-card-desc p", 16], [".os26-hl-text p", 16], [".cmp-table :is(th, td)", 16], [".detail-desc-text, .js-guidance, .block-footer", 16]]) {
      const [w, p = w] = sizes(sel); if (!(w >= wide && p >= (phone || wide))) fails.push(`src/shopify/pdp.css: "${sel}" is text people read: at least ${wide}px${phone ? `, ${phone}px on a phone` : ""}`);
    }
  }
  if (!/\.os26-hl-core \.os26-hl-more \{[^}]*color: var\(--pdp-accent\)/.test(read("src/shopify/pdp.css"))) fails.push('src/shopify/pdp.css: "Details" on the dark tiles must be the light blue (var(--pdp-accent))');
  const css = read("src/shopify/pdp.css").replace(/@media \(max-width: 749px\) \{\n[\s\S]*/, "");
  if (!/#os26-layer \.ai-pill, body:has\(\.os26-pdp\) #os26-header \.to-top \{ right: \d+px; \}/.test(css) || (css.match(/\.(?:ai-pill|to-top) \{[^}]*\bright:/g) || []).length !== 1) fails.push('src/shopify/pdp.css: the assistant button and "back to top" stand on one line: one rule sets "right" for both');
}

// gpt-review (12-18, blocked): the cost box and the "what you need" list once added a price still on screen from the
// last option, counted one machine whatever the quantity, and took a chiller price that failed to load as $0. Both now
// share one count in src/shopify/pdp.js: the variant the form adds, its price from the store, times the quantity, and no
// subtotal while a required price is unknown.
{
  const js = read("src/shopify/pdp.js");
  if (/usdIn\(priceShown\(\)\)/.test(js)) fails.push("src/shopify/pdp.js: a total is counted from the price on screen, which lags behind a switch; count it from the store's variant price (count())");
  if (!/input\[name="quantity"\]/.test(js)) fails.push("src/shopify/pdp.js: the totals ignore the quantity; multiply by input[name=\"quantity\"]");
  if (/chillerPrice \|\| 0|chiller \|\| 0\)/.test(js)) fails.push("src/shopify/pdp.js: a chiller price that did not load counts as $0; show no subtotal until it is known");
}
// 12-20: a popup opened right after another was closed came up blank (the first one's late "close" event emptied it), and
// the pre-order button took the layout of the rule after a comment that stood in the middle of a selector list.
{
  const js = read("src/shopify/pdp.js"), css = read("src/shopify/pdp.css");
  if (!/sheet\.addEventListener\("close", \(\) => \{\s*if \(sheet\.open\) return;/.test(js)) fails.push('src/shopify/pdp.js: the sheet\'s "close" handler must start with "if (sheet.open) return;", or a popup opened right after another one is emptied');
  if (!/\.Slide-introduction--heading-wrapper"\);\s*if \(head\) head\.after\(bar\)/.test(js) || /reels\[0\]\.before\(bar\)/.test(js)) fails.push("src/shopify/pdp.js: the video tabs must stand inside the block they switch (after its heading), not above it, where they sit on the line between two colours (the user, 12-20)");
  if (!/card\.closest\("\.one-block-inner"\) \|\| card\)\.classList\.add\("os26-card-link"\)/.test(js)) fails.push("src/shopify/pdp.js: os26-card-link belongs on the white card (.one-block-inner), not on the words inside it, or only the words move (the user, 12-20)");
  // the user (12-20: "所有弹窗预加载，静默加载"): after the page is up, everything a popup shows is fetched before the click
  for (const [re, what] of [[/querySelectorAll\("\[data-os26-frame\]"\)\.forEach\(formSheet\)/, "the brochure form"], [/\n    needsReady\(\);/, "the needs list's prices"], [/querySelectorAll\("\.os26-hl-card\[data-os26-sections\]"\)[\s\S]{0,900}fetchPic/, "every card's pictures"], [/readPage\(a\.href, a\.dataset\.os26Doc\)/, "the policy pages"]])
    if (!re.test(js)) fails.push(`src/shopify/pdp.js no longer fetches ${what} ahead of the click (afterLoad): popups must open with their content there`);
  if (/document\.querySelectorAll\("\.os26-doc/.test(js)) fails.push("src/shopify/pdp.js: closing a popup clears .os26-doc on the whole page and so empties the form's popup that waits ready: clear inside the sheet's body only");
  if (/os26-hl-proof/.test(js + css + read("shopify-theme/sections/os26-pdp-highlights.liquid"))) fails.push("a proof (owner's words, test video) lies over a tile's picture again (os26-hl-proof): the user wants it in the popup (12-20)");
  // the user (12-20): "按图的比例固定高度，图不能裁剪，图上下不能留空"
  if (!/\.main-background-image img \{ position: static !important;[^}]*?width: 100% !important; height: auto !important;[^}]*object-fit: contain !important/.test(css) || !/\.product-card-img img \{[^}]*height: auto !important; object-fit: contain !important/.test(css)) fails.push("src/shopify/pdp.css: a card's picture must keep its own shape (height: auto, object-fit: contain): it is cut or leaves a band otherwise");
  if (!/\n    fitCards\(body\);/.test(js)) fails.push("src/shopify/pdp.js: popups must run fitCards(body) when they open: words taller than their picture leave an empty band under it");
  if (!/#MainContent a\[href\*="webforms\.pipedrive\.com"\]/.test(js) || !/#MainContent a\[href\*="\/pages\/sales-consultation"\]/.test(js)) fails.push("src/shopify/pdp.js: every brochure or advice form and every free-call link of a machine's page opens a popup, not a page (the user, 12-20)");
  if (!/const said = proof\(card\);/.test(js)) fails.push("src/shopify/pdp.js: the popups no longer show the card's proof (proof(card) in answer())");
  if (!/if \(card \? show\(row\.dataset\.os26Title, contents\(card\)/.test(js)) fails.push('src/shopify/pdp.js: "Pro or Hybrid? See the difference" must open everything its tile opens, not the table alone (the user, 12-20)');
  if (!/if \(frugal\) return;/.test(js)) fails.push("src/shopify/pdp.js: popups are fetched ahead even for visitors who asked for less data (saveData): keep the frugal check");
  // gpt-review 12-20 (blocked): called in the middle of the script, it opened a popup before the parts below it existed and
  // stopped the whole script (no buy bar, no totals) for anyone arriving with "#Speed & Motion"
  if (!/\n  hashCard\(location\.hash\);\n\}\)\(\);\s*$/.test(js) || js.split("\n  hashCard(location.hash);").length !== 2) fails.push("src/shopify/pdp.js: hashCard(location.hash) must be the script's very last statement: it opens a popup, which uses everything above it");
  const cut = css.match(/^(?!\s*(?:\/\*|\*)).*,[ \t]*\n\s*\/\*.*$/m);
  if (cut && /^[.#:@a-z]/i.test(cut[0]) && !cut[0].split("\n")[0].includes("{")) fails.push(`src/shopify/pdp.css: a comment starts in the middle of a selector list, after "${cut[0].split("\n")[0].trim()}": that selector takes the next rule. End the list or move the comment`);
}
// "os26-hydra-frame.webp" is public/assets/hydra/frame.webp: the build clears the theme's own pictures and copies these anew
const themePic = (name) => { const f = name.replace(/^os26-/, ""); return existsSync(`public/assets/${f}`) || existsSync(`public/assets/${f.replace("-", "/")}`); };
const keysOf = (c) => (c.sections || "").split(",").filter(Boolean);
const itemsOf = (c) => (c.items || "").split("\n").filter((l) => l.trim()).map((l) => l.split("|").map((x) => x.trim()));
for (const name of names) {
  const say = (m) => fails.push(`${name}: ${m}`);
  const text = read(`theme-patches/${name}`);
  // the user (12-17): the return fee is the refund policy's 25% restocking fee, never the old 3% processing fee
  if (/money[- ]back/i.test(text)) say("promises money back: with the policy's 25% restocking fee it is \"30-Day Returns\" (FEE in scripts/pdp-templates.py)");
  if (/processing fee|3% payment/i.test(text)) say("states the old 3% return fee: the refund policy charges a 25% restocking fee (FEE in scripts/pdp-templates.py)");
  // Refund Policy: "Returns and refunds cannot be issued for leased or financed equipment" (gpt-review 12-21, blocked): wherever the return is promised
  if (!/xt-model/.test(name)) for (const m of text.matchAll(/"[^"\n]*25% restocking fee[^"\n]*"/g)) if (!/leased or financed/i.test(m[0])) say(`a return promise leaves out the policy's exception for leased or financed equipment: ${m[0].slice(0, 80)}… (scripts/pdp-templates.py)`);
  const { sections, order } = JSON.parse(text.replace(/^\s*\/\*[\s\S]*?\*\//, ""));
  /* The user (12-21): "Good answers before you commit" is on every machine page but the XT's, which stays as it was. */
  if (!/xt-model/.test(name)) {
    const lists = order.map((k) => sections[k]).filter((s) => s.type === "product-feature-faq" && !s.disabled);
    const asked = lists.flatMap((s) => (s.block_order || []).map((k) => s.blocks[k])).filter((b) => b.type === "faq_item" && !b.disabled).map((b) => b.settings);
    if (lists.length !== 1 || lists[0].settings.title !== "Good answers before you commit." || asked.length < 7) say(`needs one question list "Good answers before you commit." with 7 questions or more, has ${lists.length} with ${asked.length} (scripts/pdp-faq.py)`);
    if (asked.some((q) => !q.question?.trim() || !q.answer?.replace(/<[^>]+>/g, "").trim())) say("a question in the list has no answer");
    const words = asked.map((q) => `${q.question} ${q.answer}`).join(" ").replace(/<[^>]+>/g, " ");
    // each machine's own facts: not another machine's words (the live Cobra template held Hydra's questions, switched off)
    if (/cobra/.test(name) && /Hydra|\bRF\b/.test(words)) say("the Cobra's answers speak of the Hydra or of an RF tube");
    if (/hydra-\d+-gen2/.test(name) && /1200 mm\/s|3G|31\.50|9\.25″/.test(words)) say("the answers give a first Hydra's figures (1200 mm/s, 3G, 31.50″ / 9.25″)");
    if (/hydra-(13|16)/.test(name) && /gen2/.test(name) && !/loading dock/.test(words)) say("must say that this size needs a loading dock or a forklift (Shipping Policy)");
    // Refund Policy: "Returns and refunds cannot be issued for leased or financed equipment" (gpt-review 12-21, blocked)
    if (/return it within/i.test(words) && !/leased or financed/i.test(words)) say("promises a return without the policy's exception for leased or financed equipment");
    // the buy box shows the freight and when it ships (snippets/onelaser-delivery-estimate.liquid), not when it arrives (gpt-review 12-21)
    if (/delivery time|delivery date|when it arrives/i.test(words)) say("promises a delivery time next to the buy button: it shows when it ships");
    // the live 70W page's figure, for the RF tube only (the user, 12-21): never the Cobra's, whose tubes are others
    if (/12 mm acrylic|10 mm wood/.test(words) && !/hydra-\d+-gen2/.test(name)) say("gives the 70W RF tube's cutting thickness for another machine");
  }
  if (order.length > 25) say(`${order.length} sections, Shopify allows 25: switch one off and drop it in pdp-templates.py`);
  if (new Set(order).size !== order.length) say("the order names a section twice, which Shopify refuses");
  for (const k of order) if (!sections[k]) say(`the order names "${k}", which is not in the file`);
  const hl = sections.os26_highlights;
  if (!hl || !order.includes("os26_highlights")) { say("the highlight cards (os26_highlights) are missing, so every long section shows on the page"); continue; }
  // every section of cards on the page; "core" blocks are the core selling points' tiles, the others are cards
  const hls = order.filter((k) => sections[k].type === "os26-pdp-highlights").map((k) => sections[k]);
  const blocks = hls.flatMap((s) => s.block_order.map((k) => s.blocks[k].settings));
  const cores = blocks.filter((c) => c.size === "core");
  const cards = blocks.filter((c) => c.size !== "core");
  const tier = (n) => cards.filter((c) => (c.size || "card") === n).length;
  if (blocks.some((c) => c.size === "open")) say('a card is set to "open", which the section no longer has: core points are tiles ("core")');
  // the Hydra Gen2 pages (re-planned 12-17, approved by the user): 5 core tiles and 10 feature cards in one format, no
  // plain buttons; every card's popup answers first: a sentence (lead) and up to three facts (facts, separated by |)
  const family = FAMILY(name);
  // the three desktop machines lead to each other from every one of their pages (the user, 12-22)
  if (/^(xrf2?|xt)$/.test(family)) {
    const bar = sections[order[0]], to = bar?.type === "product-list-nav" && !bar.disabled ? bar.block_order.map((k) => bar.blocks[k].settings.label).join(", ") : "none";
    if (to !== "XRF Gen2, XRF Gen1, XT") say(`the bar on top must be XRF Gen2, XRF Gen1, XT, it is: ${to}`);
  }
  if (family === "xt") { // left as it was (the user, 12-21: "XT 可以不要改了"): 8 equal cards, each opening sections of the page
    if (blocks.length !== 8) say(`${blocks.length} cards; the XT page keeps its 8`);
    for (const c of blocks) for (const k of keysOf(c)) if (!sections[k] || sections[k].disabled) say(`card "${c.title}" opens "${k}", which is not on the page`);
    continue;
  }
  if (!family) { say("which machine is this? Add it to FAMILY in scripts/check-pdp.mjs and give it a plan in scripts/pdp-plans.py"); continue; }
  {
    if (cores.length !== 5 || (family === "hydra2" ? tier("card") !== 11 : tier("card") < 8 || tier("card") > 11) || tier("top") || tier("line")) say(`${cores.length} core tiles, ${tier("card")} cards, ${tier("line")} plain buttons: the page plan is 5 core tiles and 8 to 11 cards (Hydra Gen2: 11), no buttons`);
    for (const c of blocks) {
      const facts = (c.facts || "").split("|").filter((f) => f.trim());
      if (!c.lead || !facts.length || facts.length > 3) say(`card "${c.title}": its popup must start with one sentence (lead) and 1 to 3 facts (facts, separated by |)`);
      else if (facts.some((f) => /\bpromise|\bnot\b.*guarantee|disclaimer/i.test(f))) say(`card "${c.title}": a ticked fact says what the buyer gets; a disclaimer belongs in the small print of the block below`);
      else if (facts.some((f) => f.length > 40)) say(`card "${c.title}": a fact is longer than 40 characters, it is a chip, not a sentence`);
      // the user (12-21, "加上英寸"): buyers here think in inches; mm may stand beside them, never alone
      for (const line of [c.title, c.text, c.lead, ...facts, ...(c.items || "").split(/\n|\|/)]) if (/\d\s*[×x]\s*[\d,.]+\s*mm\b/.test(line || "") && !/\d\s*in\b/.test(line)) say(`card "${c.title}": a size stands in mm only ("${line.trim().slice(0, 50)}"): give it in inches, mm in brackets`);
    }
    // the user (12-18, "按推荐改"): every core point shows its proof, since 12-20 in its popup. Proof is an owner's words exactly as in
    // a real review of the store (src/data/site.js; "…" marks a cut) by the owner the line names, or one of this page's
    // own test videos, named by its YouTube id. Nothing else counts: no words made up, none moved to another person.
    const REVIEWS = [...homeReviews.items, ...trustpilot.items, ...reviewSet("hydra").items, ...reviewSet("xrf").items];
    // a machine without owner reviews of its own (Cobra, VertiGo, XRF Gen2) quotes nobody: it shows a video, or nothing
    const QUOTES = { hydra2: /Hydra|XRF/, hydra1: /Hydra/, xrf: /XRF/ }[family];
    const flat = (s) => s.replace(/[“”"]/g, "").replace(/\s+/g, " ").trim();
    for (const c of cores) {
      if (!c.proof && !QUOTES) continue;
      if (c.proof && !c.proof_video && !QUOTES?.test(c.proof_by || "")) say(`core tile "${c.title}": "${c.proof_by}" owns another machine than this page's`);
      if (!c.proof || !c.proof_by) { say(`core tile "${c.title}" shows no proof: give it an owner's words (proof, proof_by) or a test video (proof_video)`); continue; }
      if (c.proof_video) {
        if (!JSON.stringify(sections).includes(`youtube.com/watch?v=${c.proof_video}`)) say(`core tile "${c.title}": video ${c.proof_video} is not one of this page's test videos`);
        continue;
      }
      const by = REVIEWS.filter((r) => c.proof_by.startsWith(r.name + ","));
      if (!by.length) say(`core tile "${c.title}": "${c.proof_by}" names no reviewer of src/data/site.js (start with the name as written there, then a comma)`);
      else if (!flat(c.proof).split("…").map((s) => s.trim()).filter(Boolean).every((part) => by.some((r) => flat(r.text).includes(part))))
        say(`core tile "${c.title}": "${c.proof}" is not word for word in ${by[0].name}'s review; quote it exactly, "…" for a cut`);
      if (c.proof.length > 90) say(`core tile "${c.title}": the proof is ${c.proof.length} characters; keep it under 90, it is one line of the popup`);
    }
    // the feature cards by buyer question: 3 or 4 questions, 2 or 3 cards each, the cards of one question together
    const qs = cards.map((c) => c.group || "");
    const runs = qs.filter((q, i) => q !== qs[i - 1]);
    const sizes = [...new Set(qs)].map((q) => qs.filter((x) => x === q).length);
    if (qs.some((q) => !q)) say("a feature card has no buyer question (group): the cards show one question at a time");
    else if (runs.length !== new Set(qs).size) say("the cards of one buyer question are not next to each other: the tabs follow the card order");
    else if (![3, 4].includes(sizes.length) || sizes.some((n) => n < (family === "hydra2" ? 2 : 1) || n > 3)) say(`the tabs hold ${sizes.join(", ")} cards: the plan is 3 or 4 tabs of 2 or 3 cards`);
    for (const q of new Set(qs)) if (q.length > 26) say(`buyer question "${q}" is too long for a tab on a phone`);
  }
  if (hls.some((s) => s.disabled || s.block_order.some((k) => s.blocks[k].disabled))) say("the highlight cards, or one of them, are switched off: their sections would be out of reach");
  if (new Set(hls.map((s) => s.settings.anchor || "Highlights")).size !== hls.length) say("two sections of cards share one link name (anchor): the page menu would find only the first");
  // the core points (P0): one grid of tiles, first on the page after the banner, each with its claim in view
  // the guarantee cards (the user, 12-17): one short line each, "Details" opens the policy; three in one row
  {
    const promises = Object.values(sections).find((x) => x.type === "one-combination-blocks");
    if (Object.values(promises?.blocks || {}).filter((b) => b.type === "feature_card" && !b.disabled).length !== 3) say("the three promises (returns, warranty, support) are not all there");
    for (const [id, b] of Object.entries(promises?.blocks || {})) {
      if (b.type !== "feature_card") continue;
      const words = (b.settings.description || "").replace(/<[^>]+>/g, "").trim();
      if (words.length > 110) say(`guarantee card ${id} says ${words.length} characters: one short line (110 at most), the full terms are in its "Details" popup (short= in scripts/pdp-templates.py)`);
    }
  }
  {
    if (!cores.length) say("the user chose one grid of photo tiles for the core selling points (P0) on the Hydra Gen2 pages");
    const at = order.indexOf("os26_highlights");
    if (cores.some((c) => !hl.block_order.some((k) => hl.blocks[k].settings === c))) say("the core tiles belong in the first section of cards (os26_highlights)");
    // the user (12-18, "上移一个模块"): the all-features picture comes right before the core tiles, the other cards right after them
    // (the first XRF's page has no such picture)
    if ((!NO_OVERVIEW.includes(family) && !OVERVIEWS.test(JSON.stringify(sections[order[at - 1]]))) || order[at + 1] !== "os26_more") say("the all-features picture comes right before the core tiles, and the other cards (os26_more) right after them");
  }
  // the user (12-22, "以 Hydra 为蓝本来做"): what the Hydra Gen2 page has around its cards, the XRF pages have too
  if (/^(hydra2|xrf2?)$/.test(family)) {
    const buy = sections.main, has = (kind) => buy.block_order.some((k) => buy.blocks[k].type === kind && !buy.blocks[k].disabled && buy.blocks[k].settings.enabled !== false);
    if (!has("delivery_estimate") || !has("shipping_cost")) say("the buy box does not say when the machine ships and what freight costs (blocks delivery_estimate, shipping_cost), and without them there is no cost box: plan[\"delivery\"] in scripts/pdp-plans.py");
    if ((sections[order[0]]?.type !== "product-list-nav" || sections[order[0]].disabled)) say("the bar of the machines of the series is not at the top of the page: plan[\"series\"] in scripts/pdp-plans.py");
  }
  // the Cobra Galvo's page is complete like the Hydra's (the user, 12-24: "页面要完整 不要缺东西"): the bar on top, the banner, the all-features picture
  if (family === "galvo") {
    if (sections[order[0]]?.type !== "product-list-nav" || !sections[order[0]].settings.self_label) say("the bar of the Cobra machines is not at the top of the page: plan[\"series\"] and plan[\"self_label\"] in scripts/pdp-plans.py");
    if (!/"os26-galvo-banner-f30\.webp"/.test(JSON.stringify(sections[order[order.indexOf("os26_highlights") - 2]]))) say("the wide banner comes before the all-features picture, as on the Hydra's page");
    // what the Hydra's and the XRF Gen2's page have (the user, 12-24: "你仔细核对下 … 还有哪些不同，需要补上")
    // (its videos and the owners' reviews wait, all together: the user, 12-24, "目前没有真实内容，先隐藏"; owners_later in scripts/pdp-plans.py. The videos stay ready in the template)
    const reel = order.map((k) => sections[k]).find((s) => s.type === "Slide-introduction-imgs"), films = reel ? reel.block_order.filter((k) => !reel.blocks[k].disabled).map((k) => reel.blocks[k].settings) : [];
    if (films.length < 6 || !/^COBRA GALVO /.test(films[0]?.subtitle) || !/os26-galvo-beam-film\.mp4$/.test(films[0]?.video_url || "") || !films[0].video_imgs) say("the videos (section Reviews, switched off or not) are gone, or the machine's own film is not the first of them, or it has no cover (it opens on black)");
    if (sections.os26_more.block_order.length < 11) say(`only ${sections.os26_more.block_order.length} feature cards: the Hydra's and the XRF Gen2's page have 11`);
    const lines = Object.values(sections[order.find((k) => sections[k].type === "Product-specs-accordion")].blocks).filter((b) => !b.disabled).map((b) => b.settings.group_title || b.settings.label);
    const specs = sections[order.find((k) => sections[k].type === "Product-specs-accordion")], groups = specs.block_order.map((k) => specs.blocks[k]).filter((b) => !b.disabled && b.settings.group_title).map((b) => b.settings.group_title).join(", ");
    if (groups !== "Laser source, Performance, Workspace, Control & software, Machine & electrical, Optics & safety, Optional expansion") say(`the spec list has other groups than the Hydra's page: ${groups}`);
    // the cards F30 / M60 at the end of the page (src/data/compare.js, VERSIONS) say what the page's own table says, and open it
    const table = Object.values(sections[order.find((k) => sections[k].type === "product-comparison-table")]?.blocks || {})[0]?.settings || {}, told = {};
    for (let i = 1; table[`row${i}_feature`]; i++) told[table[`row${i}_feature`]] = [table[`row${i}_val1`], table[`row${i}_val2`]];
    const both = VERSIONS["cobra-galvo-fiber-laser-marking-machine"].list;
    { const js = readFileSync("src/components/CompareVersions.jsx", "utf8"); if (!/document\.addEventListener\("change", see\)/.test(js) || !/const picked = \(\) => versionIn\(\[\.\.\.\(document\.querySelector\("\.os26-pdp \.product__info-container"\)\?\.querySelectorAll\("variant-selects input:checked, variant-selects option:checked"\)/.test(js) || /document\.querySelector\("variant-selects/.test(js)) say('CompareVersions.jsx: "Now Viewing" follows the choice in the page\'s own buy box (.os26-pdp .product__info-container), read among all its ticked options with versionIn(); spin.js does not run in every browser, and another product\'s picker on the page is not this one');
      for (const [values, want] of [[["Cobra Galvo F30 - 30W Fiber"], "f30"], [["With rotary", "Cobra Galvo M60 - 60W MOPA"], "m60"], [["With rotary"], undefined], [[], undefined], [[undefined, "m60"], "m60"]]) if (versionIn(values) !== want) say(`compare.js versionIn(${JSON.stringify(values)}) gives ${versionIn(values)}, expected ${want}`); }
    if (!/href: "#Compare"/.test(readFileSync("src/components/CompareVersions.jsx", "utf8"))) say("CompareVersions.jsx: its buttons are links to #Compare, for the theme editor and browsers without popups");
    if (table.col_2_title !== both[0].key.toUpperCase() || table.col_3_title !== both[1].key.toUpperCase()) say(`the table F30 / M60 has its columns the other way round: ${table.col_2_title}, ${table.col_3_title}`);
    if (table.section_id !== "Compare") say('the table F30 / M60 (section id "Compare") is gone: the cards at the end of the page open it');
    both.forEach((v, i) => v.facts.forEach(([k, x]) => { if (told[k] ? !told[k][i].startsWith(x) : !(k === "Marking area" && JSON.stringify(sections).includes(`"value":"${x} (175 × 175 mm)"`))) say(`src/data/compare.js: ${v.name}, ${k}: "${x}" is not what the page says (${told[k]?.[i]})`); }));
    for (const x of ["Machine & electrical", "Machine size", "Net weight", "Power supply", "Power consumption"]) if (!lines.includes(x)) say(`the spec list lacks "${x}", which the other machines' pages have`);
    if (!/if os26_draft -%\}[^]*class="os26-total-more">See what you need to run it</.test(read("shopify-theme/snippets/os26-pdp.liquid"))) say('os26-pdp.liquid: the cost box of the draft needs "See what you need to run it"');
  }
  // the page menu shows from the first thing after the buy box, on every machine page alike: with "Highlights" (all core tiles) it came screens later (the user, 12-24)
  if (family !== "xt") {
    const menu = Object.values(sections).find((s) => s.type === "sticky-tab-nav" && !s.disabled), from = menu?.settings.trigger_target_id;
    const first = order.slice(order.indexOf("main") + 1).map((k) => sections[k]).find((s) => !s.disabled && s.type !== "sticky-tab-nav");
    if (menu && !(from === "lasers" && [first?.settings.section_id, first?.settings.anchor].includes("lasers")) && !(from === "os26-core" && first?.type === "rich-text")) say(`the page menu shows from "${from}": it must be the first section after the buy box (menu_from in scripts/pdp-plans.py)`);
  }
  // our own wide pictures: there for both screens, and in both versions when the machine's mark is on them; the alt text says what the picture says
  for (const [id, s] of Object.entries(sections)) if (s.type === "os26-wide") for (const [k, w] of [["asset", "width"], ["asset_phone", "width_phone"]]) {
    const f = s.settings[k] || "", twins = /-f30\.webp$/.test(f) ? [f, f.replace("-f30.", "-m60.")] : [f];
    for (const t of twins) if (!/^os26-/.test(t) || !themePic(t)) say(`${id}: the picture ${t || k} is not in public/assets`);
    if (!(s.settings[w] > 0) || (s.settings.alt || "").length < 40) say(`${id}: a wide picture needs its size and an alt text with the words that are in it`);
  }
  // the film under the core tiles: from the shop's own files, with a still for readers who asked for less motion, and its parts named in text
  if (hl.settings.film) {
    for (const film of [hl.settings.film, hl.settings.film_small].filter(Boolean)) if (!/^https:\/\/www\.1laser\.com\/cdn\/shop\/videos\/.+\.mp4$/.test(film)) say(`the film under the core tiles is not the shop's own file: ${film}`);
    if (!/^os26-/.test(hl.settings.film_still || "") || !hl.settings.film_title || !existsSync(`shopify-theme/assets/${hl.settings.film_still}`) || !(hl.settings.film_parts || "").trim().split("\n").every((l) => l.split("|").length === 3 && l.split("|").every((x) => x.trim()) && /^\d+(\.\d+)?-\d+(\.\d+)?$/.test(l.split("|")[2].trim()))) say("the film under the core tiles needs its still picture, a title and its parts (film_still, film_title, film_parts: one a line, name | what it does | its seconds in the film, as 5.8-10.1)");
  } else if (FILMS[family]) say("the team's film of the machine is gone from the feature section (the user, 12-22 to 12-25)");
  if (FILMS[family] && hl.settings.film) {
    const [file, big, small, length, parts] = FILMS[family];
    const at = (id) => `https://www.1laser.com/cdn/shop/videos/c/o/v/${id}.mp4`;
    if (hl.settings.film !== at(big) || hl.settings.film_small !== at(small)) say(`the film under the core tiles is not the one the user gave (Drive, ${file}), or its smaller copy for phones is missing`);
    if (hl.settings.film_sound !== true) say("the film has sound, but its sound button is off (film_sound; the user, 12-23)");
    const spans = (hl.settings.film_parts || "").split("\n").map((l) => (l.split("|")[2] || "").trim().split("-").map(Number));
    // the Galvo's film is the M60, and the page opens on the F30: its line and its color part have to say so, and the red beam is a drawing
    if (family === "galvo" && !(/\bM60\b/.test(hl.settings.film_text) && /invisible|can't be seen/.test(hl.settings.film_text) && (hl.settings.film_parts || "").split("\n").every((l) => !/colou?r|gold|blue/i.test(l) || /\bM60\b/.test(l)))) say("the film shows the M60: its line and every part about color name the M60, and its line says the real beam is invisible (scripts/pdp-plans.py, film)");
    if (spans.length !== parts) say(`the film is told in ${parts} parts (film_parts)`);
    // the Hydra's film is the Hydra 13 on all four pages: the others say so, and give their own bed, or a buyer takes the big one for theirs
    if (family === "hydra2") {
      const n = /hydra-(\d+)-gen2/.exec(name)[1], bed = { 7: "27.6 × 19.7 in", 9: "35.4 × 23.6 in", 16: "63 × 39.4 in" }[n], text = hl.settings.film_text || "";
// word for word: "63 × 39.4 in" is also found inside "163 × 39.4 in" (gpt-review 12-25, blocked)
      const line = bed ? `Shown on the Hydra 13 Gen2. The Hydra ${n} has a ${bed} bed.` : "See how the Hydra 13 Gen2 engraves and cuts nine pieces in one run.";
      if (text !== line) say(`the film shows the Hydra 13 Gen2, and its line has to say so and give this machine's own bed: "${line}", not "${text}" (scripts/pdp-templates.py, beam_film)`);
      if (/\b(no|without|needs? no|never)( a| any)?( water)?[ -]*(chiller|cooling|water)\b|nothing to cool/i.test(`${hl.settings.film_title}\n${text}\n${hl.settings.film_parts}`)) say("the film's words are read for the Hybrid too, whose glass tube needs a chiller: no \"no chiller\" there");
      if (/glass/i.test(`${hl.settings.film_title}\n${text}\n${hl.settings.film_parts}`)) say("the film cuts the pieces out, and a CO2 laser does not cut glass: do not call them glass (V5, 12-25)");
    }
    if (!spans.every(([a, b], i) => a < b && b <= length && (!i || a >= spans[i - 1][1]))) say(`the parts of the film do not follow each other within its ${Math.floor(length)} seconds`);
  }
  for (const c of cores) {
    if (!c.claim) say(`core tile "${c.title}" has no claim (the big short line)`);
    else if (c.claim.length > 24) say(`core tile claim "${c.claim}" is too long for a small tile on a phone`);
    else if (c === cores[0] && c.claim.length > 18) say(`the first tile's claim "${c.claim}" stands on one line in 32 px on a phone and is cut off there: 18 characters at most`);
    // the team's speed comparison is the cover of the XRF speed card and takes turns with the film (the user, 12-21)
    if (/^xrf/.test(family) && c.title === "Finish orders in less time." && !(c.worded && c.video && /cover-speed/.test(c.image_asset || ""))) say(`core tile "${c.title}" lost the team's speed picture or its film: scripts/pdp-plans.py, speed_cover()`);
    // a picture with words of its own is shown whole and never under the tile's words (12-23: "Up to 3x faster" was cut and lay under "2,000 mm/s")
    if (/speed-motion|cover-speed/.test(`${c.image || ""}${c.image_asset || ""}`) && !c.worded) say(`core tile "${c.title}": its picture has words in it, so it needs worded=True (scripts/pdp-templates.py, pdp-plans.py)`);
    if (c.video && !/^https:\/\/www\.1laser\.com\/cdn\/shop\/videos\/.+\.mp4$/.test(c.video)) say(`core tile "${c.title}" plays a video from outside the shop: use the shop's own file`);
  }
  // the user (12-20): "让每个模块讲一组功能，点开弹窗尽量不要重复": on the Hydra Gen2 pages a section, a picture and a feature belong to
  // one popup only, no card opens a part of a section another card opens, and what a card says is true of this size
    if (family === "galvo") for (const [re, why] of NEVER.galvo.slice(0, 1)) { const hit = re.exec(readFileSync(`theme-patches/${name}`, "utf8") + readFileSync("src/components/galvo.js", "utf8")); if (hit) say(`the page or the assistant says "${hit[0]}": ${why}`); }
  {
    const hy2 = family === "hydra2", size = /hydra-(\d+)-gen2/.exec(name)?.[1] || "", seenIn = new Map();
    const once = (what, where) => { if (seenIn.has(what)) say(`"${what}" is told by two popups, "${seenIn.get(what)}" and "${where}": one group of features each`); seenIn.set(what, where); };
    for (const c of blocks) {
      const items = itemsOf(c);
      if (!items.length && !keysOf(c).length) say(`card "${c.title}" opens nothing: give it features (items) or a section`);
      if (c.part) say(`card "${c.title}" opens at a part of a section: the popup shows the whole section, so its other parts repeat elsewhere; write the features as items`);
      for (const k of keysOf(c)) once(k, c.title);
      for (const it of items) {
        if (!(it.length === 3 || (it.length === 4 && it[3] === "wide" && it[0])) || !it[1] || !it[2]) { say(`card "${c.title}": a feature line must be "picture | title | text" (and "| wide" after a picture with words in it), got "${it.join(" | ")}"`); continue; }
        const [pic, title, words] = it;
        // the user (12-21): "所有没有图的功能卖点，都加图标吧"
        const icon = /^icon:([a-z-]+)$/.exec(pic)?.[1];
        if (pic === "film") {
          for (const f of [c.film, c.film_small]) if (!/^https:\/\/www\.1laser\.com\/cdn\/shop\/videos\/.+\.mp4$/.test(f || "")) say(`card "${c.title}": its popup plays a film, and "film" or "film_small" is not the shop's own file: ${f || "empty"}`);
          if (!/^os26-/.test(c.film_still || "") || !themePic(c.film_still)) say(`card "${c.title}": its popup's film has no still picture in the theme (film_still)`);
        }
        if (!pic || (pic.startsWith("icon:") && !read("shopify-theme/snippets/os26-feature-icon.liquid").includes(`when '${icon}'`))) say(`card "${c.title}": "${title}" has no picture, so it needs an icon: "icon:name", drawn in snippets/os26-feature-icon.liquid`);
        if (pic && !icon) once(pic === "film" ? c.film : pic, c.title);
        once(title, c.title);
        if (title.length > 40) say(`card "${c.title}": the feature title "${title}" is too long (40)`);
        if (/dual-air-assist|rf-lifespan|workspace-sizes|SmartWorkflow(See|Control|Print)|xrf-full-bed|RFLongerLifespan|RFFasterResponse|RunCleaner|vertical-comparison|speed-comparison|footprint-checkout|DSP_5f57|654d3e67/.test(pic) && it[3] !== "wide") say(`card "${c.title}": "${title}": its picture has words to read in it; end the line with "| wide" so it fills the popup`);
        if (words.length > 240) say(`card "${c.title}": "${title}" has ${words.length} characters of text; 240 at most`);
        if (pic.startsWith("os26-") && !themePic(pic)) say(`card "${c.title}": the theme has no picture ${pic}`);
        if (/-three-parts/.test(pic) && !pic.includes(`-${size}-`)) say(`card "${c.title}" shows another size's machine (${pic})`);
      }
      if (c.image_asset && !themePic(c.image_asset)) say(`card "${c.title}": the theme has no picture ${c.image_asset}`);
    }
    // the team's film on the two air pressures (the user, 12-27): a clip of it on the tile, the whole film with its sound in the popup
    if (hy2) {
      const air = blocks.find((c) => c.claim === "Auto air assist"), at = (id) => `https://www.1laser.com/cdn/shop/videos/c/o/v/${id}.mp4`;
      if (!air || air.video !== at("49b23f4fffcf4395bf8fcdfe11671319") || air.film !== at("e6ccaa71ef8a49f7a687b2e1f785b3d9") || air.film_small !== at("ce6c09882b204bdeb715a2d77367c8a1") || air.film_sound !== true || itemsOf(air)[0]?.[0] !== "film") say('the tile "Auto air assist" lost its clip, or its popup the film with sound (Drive, OneLaser-Smart-Dual-Air-Assist-1080p-EN; scripts/pdp-templates.py)');
    }
    const pics = cards.map((c) => c.image_asset || c.image);
    if (new Set(pics).size !== pics.length) say("two feature cards show the same picture");
    const told = blocks.map((c) => c.items || "").join(" ");
    for (const [re, why] of NEVER[family] || []) { const hit = re.exec(blocks.map((c) => [c.claim, c.title, c.text, c.lead, c.facts, c.items].join(" ")).join(" ")); if (hit) say(`a card says "${hit[0]}": ${why}`); }
    // the Cobra 10's film has "COBRA 10" on the machine; the 8 and the 14 show a clip without a number
    if (/cobra(8|14)/.test(name) && /699cc51ffcc24fb7a98952e2bdcd44dc|hero-still-cobra10/.test(JSON.stringify(blocks))) say("a tile shows the Cobra 10 (its number is on the machine): use the clip without a number");
    if (family === "hydra1" && /2_15213194/.test(JSON.stringify(blocks))) say("the FumeGuard picture shows a Hydra 9's side: it would be on the Hydra 16 page too");
    if (hy2 && !told.includes(size === "7" ? "44 lb (20 kg)" : "65 lb (30 kg)")) say("the bed's load is 44 lb (20 kg) on the Hydra 7 and 65 lb (30 kg) on the others (the team's workbook)");
    if (size === "7" && /Hybrid/.test(told + cores.map((c) => c.title + c.text + c.lead + c.facts).join(" "))) say("the Hydra 7 comes as the Pro only: no word about the Hybrid");
    // the videos (the user, 12-20): every card names the machine it shows, none twice, none of those taken out, and the
    // Hydra 7 (one RF tube) gets no glass-tube cutting test
    const films = Object.values(sections).filter((s) => s.type === "Slide-introduction-imgs" && !s.disabled).flatMap((s) => s.block_order.map((k) => s.blocks[k].settings));
    const ids = films.map((f) => /v=([\w-]{11})/.exec(f.youtube_url)?.[1]);
    if (new Set(ids).size !== ids.length) say("a video stands on the page twice");
    for (const pair of LOOKALIKE) if (pair.every((v) => ids.includes(v))) say(`the videos ${pair.join(" and ")} have the same cover but for a word and look like one film twice ("重复", the user 12-23): keep one of them (scripts/pdp-templates.py, pdp-plans.py)`);
    // six in each block; the Cobra has three videos in all (12-21)
    for (const s of Object.values(sections).filter((x) => x.type === "Slide-introduction-imgs" && !x.disabled)) if (s.block_order.length !== (family === "cobra" ? 3 : 6)) say(`"${s.settings.title}" shows ${s.block_order.length} videos: six in each tab (docs/machine-page-sample.md)`);
    // the sample for the other machine pages (the user, 12-21; docs/machine-page-sample.md)
    const parts = menuTabs(sections).map((t) => t.target_id), where = (id) => id === "Highlights" ? order.indexOf("os26_highlights") : id === "More-features" ? order.indexOf("os26_more") : order.findIndex((k) => sections[k].settings?.section_id === id && !sections[k].disabled);
    if (parts.some((p, i) => i && where(p) < where(parts[i - 1]))) say(`the page menu (${parts.join(", ")}) is not in the order of the page`);
    for (const [k, s] of Object.entries(sections)) {
      const title = ["os26-pdp-highlights", "Slide-introduction-imgs", "Product-specs-accordion"].includes(s.type) && !s.disabled ? s.settings.title || s.settings.heading : "";
      if (title && !/[.?!]$/.test(title.replace(/<[^>]+>/g, "").trim())) say(`the title "${title}" has no full stop: titles are sentences, as on the home page`);
      if (s.type === "Product-specs-accordion") for (const b of Object.values(s.blocks)) {
        const v = b.settings || {}, other = hy2 && /Hydra (7|9|13|16)\b/.exec(v.label || "");
        if (b.type === "row" && !b.disabled && (other || (size === "7" && /Hybrid/.test(v.label + v.value)))) say(`specs: "${v.label}: ${v.value}": a page shows its own machine's figures; the sizes stand side by side in the comparison`);
      }
    }
    ownersProblems(sections, !!reviewSeries(machineOf(name)), family === "galvo").forEach(say);
    if (!parts.includes("Specs") || !parts.includes("FAQS") || parts.some((x) => where(x) < 0)) say(`the page menu (${parts.join(", ")}) names a part that is not on the page, or leaves out specs or support`);
    if (hy2) for (const id of ["y0YUu-4rx7A", "HhpgAgg2ZCs", "HdP62cQVzs0", "Fqtlsk_NsKM", "mUyYcwdeC1g", "vf5KO_kGgmU", "sJx0-QZcXWo"]) if (!ids.includes(id)) say(`video ${id} is one the user wants on every Hydra Gen2 page (12-21)`);
    if (hy2) for (const id of ["dYYZXY_FHXc", "QnASI4XyATU", "xgY6aEGvvQQ", "godnvdc7raE"]) if (ids.includes(id)) say(`video ${id} was taken out on 12-20 (scripts/pdp-templates.py says why)`);
    films.forEach((f, i) => { if (f.video_url) return; if (!{ hydra2: /^HYDRA (7|9|13|16)( GEN[12])? · /, hydra1: /^HYDRA( \d+)?( GEN1)? · /, xrf: /^(XRF GEN1|X SERIES|XT \/ XRF|DEMO HOST) · /, xrf2: /^(XRF GEN[12]|X SERIES|XT \/ XRF|DEMO HOST) · /, vertigo: /^VERTIGO · /, cobra: /^COBRA 10 · /, galvo: /^(COBRA GALVO( [FM]\d0)?|COBRA (8|10|14)|VERTIGO|XRF GEN[12]|HYDRA (7|9|13|16)( GEN[12])?) · / }[family]?.test(f.subtitle) || !(f.video_imgs.includes(ids[i]) || f.video_imgs.endsWith("Meet_CO2_Laser_Cobra_Series.webp"))) say(`video "${f.content}": its tag must name the machine shown ("HYDRA 9 GEN1 · CUT TEST") and its picture must be its own`); });
    if (size === "7" && ids.includes("ZQ_VhgOepXE")) say("the Hydra 7 has no glass tube: the glass-tube cutting test does not belong here");
    // printed in the picture, so no search of the words finds it: "we developed the new Q-Switch Fiber 30W / 50W Upgrade Kit"
    if (order.some((k) => !sections[k].disabled && JSON.stringify(sections[k]).includes("hydra-all-material-banner"))) say("the banner hydra-all-material-banner sells the fiber kit, which is not for sale yet");
    if (hy2 && /fiber|metal marking/i.test(told)) say("the fiber kit is not for sale yet: no word about it");
  }
  if ((read("shopify-theme/sections/os26-pdp-highlights.liquid").match(/if block\.settings\.image_asset != blank/g) || []).length < 2) say("the core tiles and the cards must both draw a picture of the theme (image_asset in os26-pdp-highlights.liquid)");
  const opened = new Set();
  for (const c of [...cores, ...cards]) {
    if (c.size !== "line" && !c.image?.startsWith("shopify://shop_images/") && !c.image_asset) say(`card "${c.title}" has no picture`);
    if (c.title.length > (c.size === "core" ? 40 : tier("top") || cores.length ? 34 : 27)) say(`card title "${c.title}" is too long and breaks into three lines on a phone`);
    const words = JSON.stringify(keysOf(c).map((k) => ({ ...sections[k], blocks: Object.values(sections[k]?.blocks || {}).filter((b) => !b.disabled) })));
    if (c.part && !words.includes(`"${c.part}`)) say(`card "${c.title}" opens at "${c.part}", and no heading there starts with these words`);
    // a heading inside a tab that is not the open one is hidden: only the tab's own name switches to it
    const inTab = c.part && keysOf(c).flatMap((k) => Object.values(sections[k]?.blocks || {})).find((b) => !b.disabled && b.settings?.tab_title && b.settings.title?.startsWith(c.part) && !b.settings.tab_title.startsWith(c.part));
    if (inTab) say(`card "${c.title}" opens at a heading hidden in a tab: use the tab's name, "${inTab.settings.tab_title}", as its part`);
    for (const k of keysOf(c)) {
      if (!sections[k] || !order.includes(k)) say(`card "${c.title}" opens "${k}", which this page does not have`);
      else if (sections[k].disabled) say(`card "${c.title}" opens "${k}", which is switched off`);
      if (opened.has(k) && !c.part) say(`"${k}" is opened by two cards: the second one needs the "part" it is about`);
      opened.add(k);
      // the team's one picture with every feature must be in plain view
      if (OVERVIEWS.test(JSON.stringify(sections[k] || ""))) say(`card "${c.title}" hides the all-features picture ("${k}"): it stays on the page`);
    }
  }
  for (const k of Object.keys(sections)) {
    if (!OVERVIEWS.test(JSON.stringify(sections[k]))) continue;
    if (sections[k].disabled || !order.includes(k)) say(`the all-features picture ("${k}") is switched off or left out`);
  }
  {
    const { heading, lead = "", text: line = "" } = hl.settings;
    // the user (12-20): plain words an American shop owner would use, true for the one-laser Pro too, and no slogan here
    // (the banner and the all-features picture right above carry them)
    if (lead || /two lasers/i.test(heading + line) || /^(\S+ ){0,3}\S+\. (\S+ ){0,3}\S+\. /.test(heading) || heading.length > 40 || !line || line.length > 90)
      say(`the heading over the core points is "${heading}" / "${line}": one plain heading (40 characters at most) and one line (90), no slogan and no "two lasers" (HYDRA in scripts/pdp-templates.py)`);
    if (!NO_OVERVIEW.includes(family) && !order.some((k) => OVERVIEWS.test(JSON.stringify(sections[k])))) say("the all-features picture is gone");
  }
  const shown = JSON.stringify(order.filter((k) => !sections[k].disabled).map((k) => sections[k]));
  for (const [pic, said] of Object.entries(BANNER_WORDS)) {
    if (!shown.includes(pic)) continue;
    const head = hls.flatMap((s) => [s.settings.heading, s.settings.lead, s.settings.text]).join(" ").toLowerCase().replace(/[₂:]/g, (c) => (c === "₂" ? "2" : ""));
    for (const w of said) if (head.includes(w)) say(`the cards' heading repeats "${w}", which the banner picture ${pic} already shows`);
  }
  const main = Object.values(sections.main.blocks);
  if (main.some((b) => b.type === "product_configuration" && !b.disabled)) say("the configuration box is on again; it repeats the choice and price of the buy bar");
  if (/Expected dispatch|Dispatch timing/.test(text)) say('says "dispatch": American buyers read "ship date"');
  if (/through-feed/.test(text)) say('says "through-feed": the word used on every other page is "pass-through"');
}
if (/Hydra-PC__20\.jpg/.test(read("theme-patches/product.hydra-16-new.json"))) fails.push("product.hydra-16-new.json shows the Hydra 9 (Hydra-PC__20.jpg): use hydra-16-gen1-features.jpg");

// search engines know the machines by their titles: the name stays as the team typed it
if (!read("theme-patches/main-product.liquid").includes("<h1>{{ product.title | escape }}</h1>")) fails.push("main-product.liquid changes the product's title: the h1 is product.title and nothing else");
const rows = read("shopify-theme/snippets/os26-pdp.liquid");
// the lines' popups show the official pages themselves: the product page's own text names another return fee
if (!/refund-policy[^>]*data-os26-doc="\.shopify-policy__body"/.test(rows)) fails.push("os26-pdp.liquid: the returns line must open the official refund policy's own text (data-os26-doc), the page's own text names another fee");
if (!/warranty-policy[^>]*data-os26-doc=/.test(rows)) fails.push("os26-pdp.liquid: the warranty line must open the official warranty page's own text (data-os26-doc)");
if (/data-os26-anchor="FAQS"/.test(rows)) fails.push("os26-pdp.liquid: a line opens the page's guarantee section, whose return fee differs from the policy; open the policy page (data-os26-doc)");
// the user wants the add-ons list open on the page, never folded behind a line
if (/data-os26-addons/.test(rows) || /selleasy_lb_upsell"\]:not\(/.test(read("src/shopify/pdp.css"))) fails.push("the add-ons list is folded again; it stays open on the page");
// on phones too, and no row of it hidden: 12-21 the last two went behind a "See 2 more" button
{
  const hides = (text) => rules(text, "x").filter((r) => {
    const part = target(r.sel), list = /\.lb-upsell-ppa-card-cont(?![\w-])/.test(own(part)), row = /\.(?:lb-upsell-ppa-card-product|lb-spc-cont|lb-spc-body)(?![\w-])/.test(own(part));
    if (part.includes("::") || !(list || row)) return false;
    if (/\.os26-off(?![\w-])/.test(own(part))) return false; // swapped for others by the visitor ("Show others", swap.js, the user 12-22): the next press brings it back
    const cut = (v) => v && !/^(none|auto|100%|unset|initial|(max|min|fit)-content)$/.test(v);
    return r.get("display") === "none" || /^(hidden|collapse)$/.test(r.get("visibility") || "") || r.get("content-visibility") === "hidden" || cut(r.get("max-height")) || cut(r.get("height"));
  }).map((r) => r.sel);
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${d}/${f.name}`) : f.name.endsWith(".css") ? [`${d}/${f.name}`] : []));
  for (const f of walk("src")) for (const sel of hides(read(f))) fails.push(`${f}: "${sel}" hides a row of the add-ons list (Frequently bought together) or cuts the list: all of them show, on phones too (the user's decision)`);
  if (/See \$\{[^}]*\} more/.test(read("src/shopify/pdp.js"))) fails.push("pdp.js folds the add-ons list again: all of its rows show, on phones too (the user's decision)");
  // what the first version of this check read wrong (gpt-review 12-21)
  for (const [text, n] of [
    [".lb-upsell-ppa-card-product { display : none }", 1], [".lb-upsell-ppa-card-product.os26-off { display: none !important; }", 0], ["@media (max-width: 749px) { .a > .lb-upsell-ppa-card-product:nth-child(n + 5):not(:has(input:checked)) { display: none !important; } }", 1], [".lb-upsell-ppa-card-cont { max-height: 300px; overflow: hidden; }", 1],
    [".lb-upsell-ppa-card-product .lb-spc-image { max-height: 64px; }", 0], [".lb-upsell-ppa-card-product .lb-spc-details-price-old, .lb-upsell-ppa-card-product::after { display: none; }", 0],
  ]) if (hides(text).length !== n) fails.push(`scripts/check-pdp.mjs: the add-ons check reads "${text}" wrong`);
}

const css = read("src/shopify/pdp.css");
if (!/\.lb-upsell-ppa-card-product:has\(\.lb-spc-details-checkbox:checked\)/.test(css) || !/closest\?\.\("\.os26-pdp \.lb-upsell-ppa-card-product"\)/.test(read("src/shopify/pdp.js"))) fails.push("the add-ons (Selleasy) keep their one-card look, a ticked row in blue, and a click anywhere on a row ticks it (pdp.css, pdp.js)");
// a popup's icon items side by side only where there is room: outside a min-width query the rule beats the phone's "one under the other"
if (/^\.os26-group:has\([^{]*\{ grid-column: span 2; \}/m.test(css)) fails.push("pdp.css: the rule that sets three icon items side by side must stand in @media (min-width: 990px), or a phone or tablet shows them letter under letter");
if (!/@media \(max-width: 359px\) \{ \.os26-hl-core > li:nth-child\(1\) \.os26-hl-claim \{ font-size: 24px;/.test(css)) fails.push("pdp.css: on phones up to 359px wide the first tile's claim must be 24px: 18 characters at 32px are wider than the tile");
if (!css.includes("@media (max-width: 359px) { .os26-assure-btn { text-align: center; white-space: normal; } }")) fails.push("pdp.css: the two buttons under the promises must wrap on phones up to 359px, or German stretches the page (+4px)");
// the spec list on a phone: a longer language must wrap, or the page gets wider than the screen (German +56 px, French +36 px)
for (const rule of [".os26-spec-link { white-space: normal; }", ".spec-accordion-header .spec-group-title { flex: 1 1 0; min-width: 0; }"]) if (!css.includes(`@media (max-width: 749px) { ${rule} }`)) fails.push(`pdp.css: a phone needs "${rule}", or longer languages push the page wider than the screen`);
// the user (12-17): the core tiles' claims are in the secondary blue; red stays for price, promotions and the main button
// a card opens at a heading named in English; on a translated page that heading reads otherwise, so the translation
// keeps the English words on it (data-os26-en) and the card looks there first
if (!/dataset\.os26En \|\| el\.textContent/.test(read("src/shopify/pdp.js")) || !/el\.dataset\.os26En = orig/.test(read("src/shopify/pagetext.js")))
  fails.push("a card must find its part on a translated page too: pagetext.js keeps a heading's English words (data-os26-en) and pdp.js partOf reads them first");
// .os26-fold is the older pages' folded spec table (first rows, then a button); a popup must never hide or unfold it
if (/\.os26-fold\s*\{[^}]*display:\s*none/.test(css) || /classList\.(add|remove)\("os26-fold"\)[\s\S]{0,40}sib|querySelectorAll\("\.os26-fold"\)/.test(read("src/shopify/pdp.js")))
  fails.push("a popup uses .os26-fold, the older pages' spec-table fold: give the popup's own folding its own class (os26-part-off)");
// one type for every section, as on the new home page (?view=os26; the user, 12-17): section titles 40px semibold
// (phone 24px), intros 18px (phone 16px)
if (!/\.tech-showcase__title, \.spec-header \.spec-title, \.feature-block__title, \.Slide-introduction--heading \.title, \.cmp-title, \.faq-title, \.featured-media-video__title, \.main-title, \.h2\.heading\) \{ font-size: 40px !important; line-height: 48px !important; font-weight: 600/.test(css))
  fails.push("pdp.css: every section title of a machine page (.spec-title only inside .spec-header: the figures in .spec-item share its name and are 24px) takes the new home page's 40px semibold (24px on a phone): keep the shared title rule");
// the feature cards run to the edge of the screen on every machine page, like the videos and the reviews (the user, 12-22)
if (!/#More-features\.os26-hl \{ --side: max\(24px, calc\(\(100% - 1280px\) \/ 2\)\); padding-inline: 0; \}/.test(css) || !/#More-features \.os26-hl-in \{ max-width: none; \}/.test(css) || !/#More-features :is\(\.os26-hl-head, \.os26-hl-tabs, \.os26-hl-list\) \{ padding-inline: var\(--side\); \}/.test(css) || !/#More-features \.os26-hl-list \{ scroll-padding-inline: var\(--side\); \}/.test(css))
  fails.push("pdp.css: the row of feature cards (#More-features) stops at the text column again; it runs to the edge of the screen, its first card under the heading");
if (!/--pdp-accent: #38bdf8/.test(css) || !/\.os26-hl-claim \{[^}]*color: var\(--pdp-accent\)/.test(css)) fails.push("pdp.css: the core tiles' claim (.os26-hl-claim) must use the secondary blue, --pdp-accent: #38bdf8");
if (!/\n  \.il-strip a \{ width: min-content; min-width: 88px;/.test(readFileSync("src/styles.css", "utf8"))) fails.push("src/styles.css: on a phone a category tile of the list pages (.il-strip a) must be as wide as its longest word (width: min-content; min-width: 88px): a fixed 88px let \"Attachments\" in bold run onto the next tile");
if (!/body:has\(\.su\) :is\(\.sticky-cart-bar, \.ewck-s-atc-w\) \{ display: none !important/.test(readFileSync("src/styles.css", "utf8"))) fails.push("src/styles.css no longer hides the apps' buy bars on accessory and material pages (body:has(.su) :is(.sticky-cart-bar, .ewck-s-atc-w)): a phone would show two \"Add to Cart\" bars, one on the other");
if (!/@media \(min-width: 750px\) and \(max-width: 1279px\) \{ \.os26-pdp variant-selects \.options__list \{ grid-template-columns: minmax\(0, 1fr\) !important/.test(css)) fails.push("pdp.css: on a tablet or small laptop (750 to 1279px) the version cards must stand one a row, two stick out of the column");
if (!/:has\(\.os26-bar\) :is\(\.sticky-cart-bar, \.ewck-s-atc-w\) \{ display: none !important/.test(css)) fails.push("pdp.css no longer hides the other two buy bars (.sticky-cart-bar, .ewck-s-atc-w)");
if (!css.includes(".official-package__monthly")) fails.push("pdp.css no longer hides the monthly price without interest (.official-package__monthly)");
const ship = read("theme-patches/onelaser-delivery-estimate.liquid");
if (!/os26_ship_day/.test(ship) || !/os26_today/.test(ship)) fails.push("onelaser-delivery-estimate.liquid shows a ship date that has gone by again (os26_ship_day / os26_today are gone)");

const script = read("src/shopify/pdp.js") + read("shopify-theme/snippets/os26-chrome.liquid");
const section = read("shopify-theme/sections/os26-pdp-highlights.liquid");
if ((script.match(/os26-pdp-off/g) || []).length < 2 || !section.includes("html:not(.os26-pdp-off)") || !section.includes("{%- if product.type == 'Laser' or request.design_mode -%}"))
  fails.push("sections may be hidden only where the script that opens them runs (product.type == 'Laser', class os26-pdp-off when it fails)");

/* Run on its own output the generator must change nothing: the draft's templates are its output already. */
// a popup with one picture: no magnifier, no full screen, two thirds as high with its words beside it (the user, 12-21)
{
  const js = read("src/shopify/pdp.js"), css = read("src/shopify/pdp.css");
  if (!/toggle\("os26-group--one", pics\.length === 1\)/.test(js) || !/if \(pics\.length > 1\) for \(const pic of pics\)/.test(js)) fails.push("pdp.js: a popup with one picture must carry the class os26-group--one and get no magnifier (groupOf)");
  if (!/\.os26-assure \{[^}]*width: 100%/.test(css)) fails.push("pdp.css: the block under the pictures (.os26-assure) keeps the pictures' width in every language");
  if (!js.includes(".os26-group:not(.os26-group--one) .os26-group-pic")) fails.push("pdp.js: the only picture of a popup must not open full screen");
  if (!/\.os26-group \.os26-group-item:not\(\.os26-group-item--wide\):has\(\.os26-group-pic\) \{[^}]*grid-template-columns: minmax\(0, 2fr\) minmax\(0, 1fr\)/.test(css)) fails.push("pdp.css: every picture of a feature popup takes two thirds of the width, so it is two thirds as high without being cut");
}

/* The section bar marks the part the page stands at, however fast the visitor swiped there: the theme's own script only marks a part while its
   top crosses a thin band, and the questions and the footer still read "Specs" (all machine pages, 12-24). partTop and barMark are run as they
   stand in pdp.js (gpt-review 12-24, blocked: a hidden video block counted as passed, the count kept the old part, a resize was not heard). */
{
  const js = read("src/shopify/pdp.js"), topSrc = /const partTop = (\(part\) => \{[\s\S]*?\n {2}\});/.exec(js)?.[1], markSrc = /const barMark = ([\s\S]*?\n {2}\});/.exec(js)?.[1];
  if (!topSrc || !markSrc) fails.push("pdp.js: partTop or barMark is gone, so the section bar is back to the theme's own marking, which skips parts on a quick swipe");
  else {
    const box = (top, more = {}) => ({ shown: top !== null, getBoundingClientRect: () => ({ top: top ?? 0 }), closest: () => null, ...more });
    const seen = (el) => !!el && el.shown, page = (tabsTop) => ({ querySelector: (q) => (q === ".os26-reel-tabs" && tabsTop !== undefined ? { closest: () => box(tabsTop) } : null) });
    const partTop = (part, tabsTop) => new Function("seen", "document", `return ${topSrc}`)(seen, page(tabsTop))(part);
    const off = box(null, { closest: (q) => (q === ".os26-reel-off" ? {} : null) });
    for (const [got, want, when] of [[partTop(box(120)), 120, "a part on the page"], [partTop(off, 900), 900, "the video block behind the other's tab"], [partTop(box(null)), Infinity, "a part hidden in any other way"]])
      if (got !== want) fails.push(`pdp.js: partTop gives ${got} for ${when}, not ${want}`);
    const count = { textContent: "01" }, tabs = ["01", "02", "03"].map((index) => { const on = new Set(), tab = { dataset: { index }, now: false, setAttribute: () => { tab.now = true; }, removeAttribute: () => { tab.now = false; }, classList: { contains: (c) => on.has(c), toggle: (c, yes) => (yes ? on.add(c) : on.delete(c)) } }; return tab; });
    let tops = [], line = 340;
    const mark = new Function(`return ${markSrc}`)()({ querySelector: () => count }, tabs.map((tab, i) => ({ tab, part: i })), (i) => tops[i], () => line);
    for (const [t, l, on, n, when] of [[[-3000, -900, -200], 340, "03", "03", "in the footer, after a jump"], [[900, 1800, 2700], 340, "", "01", "back in the buy area"], [[-900, 300, 1500], 340, "02", "02", "in the middle"], [[-900, 300, 1500], 240, "01", "01", "in a window made lower"], [[100, Infinity, 1500], 340, "01", "01", "with a hidden part"]]) {
      tops = t; line = l; mark();
      const got = tabs.filter((x) => x.classList.contains("is-active")).map((x) => x.dataset.index).join("+"), aria = tabs.filter((x) => x.now).map((x) => x.dataset.index).join("+");
      if (got !== on || aria !== on || count.textContent !== n) fails.push(`pdp.js: ${when} the section bar marks "${got}" (aria "${aria}") and counts ${count.textContent}, not "${on}" and ${n}`);
    }
    // the wiring, run for real with a window, a popup and a page of our own (gpt-review 12-24, blocked: a window made lower under an open popup left the old part marked)
    const wiring = /\n {2}(\{\n {4}const bar = document\.querySelector\("\.sticky-tab-nav"\);[\s\S]*?\n {2}\})\n/.exec(js)?.[1];
    if (!wiring) fails.push("pdp.js: the part that hears scroll, resize and the popup for the section bar was not found");
    else {
      const heard = {}, on = (who) => (name, f) => { (heard[`${who} ${name}`] ??= []).push(f); }, sheet = { open: false, addEventListener: on("sheet") }, view = { innerHeight: 850, addEventListener: on("window") };
      let late = null;
      tabs.forEach((x, i) => { x.dataset.target = String(i); });
      const bar = { querySelector: () => count, querySelectorAll: () => tabs };
      tops = [-900, -100, 300];
      new Function("document", "window", "sheet", "partTop", "barMark", "ResizeObserver", "setTimeout", "clearTimeout", wiring)({ querySelector: () => bar, getElementById: (id) => ({ id }), body: {} }, view, sheet, (part) => tops[Number(part.id)], new Function(`return ${markSrc}`)(), class { constructor(f) { on("page")("height", f); } observe() {} }, (f) => { late = f; return 1; }, () => { late = null; });
      const fire = (name) => (heard[name] || []).forEach((f) => f()), rest = () => { const f = late; late = null; f?.(); }, is = (want, when) => { const got = tabs.filter((x) => x.classList.contains("is-active")).map((x) => x.dataset.index).join("+"); if (got !== want) fails.push(`pdp.js: ${when} the section bar marks "${got}", not "${want}"`); };
      is("03", "when the page opens");
      sheet.open = true; view.innerHeight = 600; fire("window resize"); rest(); is("03", "while a popup is open"); sheet.open = false; fire("sheet close"); is("02", "after a popup closed in a window made lower");
      view.innerHeight = 850; fire("window resize"); is("03", "after a resize");
      tops = [-900, 700, 1500]; fire("page height"); is("01", "after the page grew");
      tops = [-2000, -900, -10]; fire("window scroll"); is("03", "after a scroll");
      tabs[2].classList.toggle("is-active", false); tabs[1].classList.toggle("is-active", true); rest(); is("03", "at rest, after the theme's own script marked another");
      if (js.indexOf('sheet.addEventListener("close", moved)') < js.search(/sheet\.addEventListener\("close", \(\) => \{\n[\s\S]{0,300}?restore\(\);/)) fails.push("pdp.js: the section bar hears the popup close before its sections are back in the page");
    }
  }
}
/* The warranty page has no terms for the Cobra Galvo, but does say "Cobra Series: 1-Year": while its terms are open, its card and the popup say so. */
{
  const open = /^WARRANTY_OPEN = \[[^\]\n]*"galvo"/m.test(read("scripts/pdp-plans.py")), box = read("shopify-theme/snippets/os26-pdp.liquid");
  const said = /contains 'cobra-galvo' %\} data-os26-note="/.test(box) && /contains 'cobra-galvo' %\}Terms will be posted/.test(box), shown = /replaceChildren\(\.\.\.note\(row\), part/.test(read("src/shopify/pdp.js"));
  if (open && !(said && shown)) fails.push("Cobra Galvo: its warranty terms are open, and its warranty card or popup (os26-pdp.liquid, note() in pdp.js) does not say so: the Cobra Series terms read as its own");
  if (!open && /data-os26-note=|Terms will be posted/.test(box)) fails.push("Cobra Galvo: its warranty terms are set now: take \"Terms will be posted\" and data-os26-note out of snippets/os26-pdp.liquid");
}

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
