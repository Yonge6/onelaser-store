// The machine pages' generator (scripts/pdp-templates.py) on drafts that are not today's (gpt-review 12-21, blocked three times):
// it must bring a draft with an earlier version of ours up to date, and must stop, writing nothing, when the team changed
// something it would overwrite or drop. The drafts are made here from today's templates, so no git history is needed.
// Fix: an earlier version of ours it does not know → "python3 -I scripts/pdp-templates.py --known"; an earlier sentence outside
// those parts → EARLIER in scripts/pdp-templates.py.
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
const V = "product.vertigo-new-202610126.json", FAQ = "product_feature_faq_os26", SPARE = "one_grid_video_images_prA8hE", H7 = "product.hydra-7-gen2-new20261012.json", C8 = "product.cobra8.json";
const parse = (t) => JSON.parse(t.replace(/^\s*\/\*[\s\S]*?\*\//, ""));
const names = readdirSync("theme-patches").filter((f) => /^product\..+\.json$/.test(f));
const today = Object.fromEntries(names.map((n) => [n, readFileSync(`theme-patches/${n}`, "utf8")]));
const before = parse(readFileSync(`theme-patches/before/${H7}`, "utf8")).sections[SPARE];
const tmp = mkdtempSync(join(tmpdir(), "pdp-up-"));
const fails = [];
const without = (d, k) => { delete d.sections[k]; d.order = d.order.filter((x) => x !== k); };
// the draft of 12-20: no question list, the switched-off picture still there, the shorter return line
const older = (d) => { without(d, FAQ); if (!d.sections[SPARE]) { d.sections[SPARE] = { ...before, disabled: true }; d.order.push(SPARE); } };
const OLD_LINE = ["30 days from delivery. Non-defect: 25% restocking fee, no shipping refund. Leased or financed: no refunds.", "Return it within 30 days of delivery. Non-defect returns: 25% restocking fee; shipping isn't refunded."];
let n = 0;
function draft(what, file, change, stop, line, old, skip = []) {
  const src = join(tmp, `in${++n}`), out = join(tmp, `out${n}`);
  mkdirSync(src); mkdirSync(out);
  for (const f of names) {
    let t = today[f];
    if (f === file) { const d = parse(t); change(d); t = JSON.stringify(d); if (line) { if (!t.includes(OLD_LINE[0])) fails.push(`${what}: the return line is not in ${f}, update OLD_LINE here`); t = t.replaceAll(OLD_LINE[0], OLD_LINE[1]); } }
    writeFileSync(join(src, f), t);
  }
  let err = "";
  try { execFileSync("python3", ["-I", "scripts/pdp-templates.py", src, out], { stdio: "pipe" }); } catch (e) { err = String(e.stderr || e.message).trim().split("\n").at(-1); }
  if (stop) {
    if (!stop.test(err)) fails.push(`${what}: must stop with ${stop}, ${err ? `stopped with "${err.slice(0, 160)}"` : "went through"}`);
    if (readdirSync(out).length) fails.push(`${what}: stopped, but pages were written`);
  } else if (err) fails.push(`${what}: must go through, stopped with "${err.slice(0, 200)}"`);
  else for (const f of names) {
    const now = readFileSync(join(out, f), "utf8");
    if (now === today[f] || (old && f === file) || skip.includes(f)) continue;
    if (f !== file || !kept(parse(readFileSync(join(src, f), "utf8")), parse(now), f)) fails.push(`${what}: ${f} comes out different from theme-patches/${f}`);
  }
}
/* A setting of the team's differs between an old sample and today (picker_type "button", now "dropdown"): the page may come out with the sample's
   own value, as long as the generator leaves that setting alone in today's page too (gpt-review 12-24, blocked: it stopped the build).
   Anything the generator writes, and any part more or less, still has to come out as today. */
function kept(sample, now, file) {
  const twin = parse(today[file]), same = (d) => { const c = structuredClone(d); for (const s of Object.values(c.sections)) for (const b of [s, ...Object.values(s.blocks || {})]) delete b.settings; return c; };
  if (!isDeepStrictEqual(same(twin), same(now))) return false;
  for (const [k, s] of Object.entries(now.sections)) for (const id of [null, ...Object.keys(s.blocks || {})]) {
    const at = (d) => (id ? d.sections[k]?.blocks?.[id] : d.sections[k])?.settings || {}, a = at(now), b = at(twin), was = at(sample);
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (!isDeepStrictEqual(a[key], b[key])) {
      if (!isDeepStrictEqual(a[key], was[key])) return false; // the generator wrote it
      if (key in a) b[key] = a[key]; else delete b[key];
    }
  }
  const src = join(tmp, `in${++n}`), out = join(tmp, `out${n}`);
  mkdirSync(src); mkdirSync(out);
  for (const f of names) writeFileSync(join(src, f), f === file ? JSON.stringify(twin) : today[f]);
  try { execFileSync("python3", ["-I", "scripts/pdp-templates.py", src, out], { stdio: "pipe" }); } catch { return false; }
  return isDeepStrictEqual(parse(readFileSync(join(out, file), "utf8")), twin);
}
try {
  draft("today's draft", H7, () => {});
  draft("the draft of 12-20", H7, older, null, true);
  draft("a draft with our first question list", H7, (d) => { d.sections[FAQ] = JSON.parse(readFileSync("scripts/fixtures/hydra-7-faq-first-version.json", "utf8")); }, null, true);
  draft("VertiGo with its heavy animated pictures", V, (d) => {
    const t = JSON.stringify(d), was = t.replace(/(vertical-(?:motion|rotary))-light-20261222/g, "$1-animated-20261020").replace(/(workflow-(?:positioning|ready))-light-20261222/g, "$1-animated-20261021");
    if (was === t) fails.push("VertiGo: no light pictures left in the template, update this test");
    Object.assign(d, JSON.parse(was));
  });
  // the page as it was on 12-21 (commit fd63664): older cards and the heavy pictures together; its team parts differ from today's, so only "goes through"
  draft("VertiGo as it was on 12-21", V, (d) => { for (const k of Object.keys(d)) delete d[k]; Object.assign(d, parse(gunzipSync(readFileSync("scripts/fixtures/vertigo-12-21.json.gz")).toString())); }, null, false, true);
  // the Cobra Galvo page from before its videos and their tab (gpt-review 12-24, blocked)
  const GV = "product.cobra-galvo.json", REEL = "slide_introduction_imgs_os26t";
  draft("Cobra Galvo before its videos", GV, (d) => { for (const k of Object.keys(d)) delete d[k]; Object.assign(d, parse(gunzipSync(readFileSync("scripts/fixtures/cobra-galvo-before-videos.json.gz")).toString())); });
  // the team chooses how the versions are picked; an old sample keeps its own choice, whatever today's is
  const pick = (to) => (d) => { let hits = 0; for (const s of Object.values(d.sections)) for (const b of Object.values(s.blocks || {})) if (b.settings?.picker_type) { b.settings.picker_type = to; hits++; } if (!hits) fails.push("Cobra Galvo: no picker_type in the page, update this test"); };
  for (const to of ["button", "dropdown"]) draft(`Cobra Galvo before its videos, versions as ${to}`, GV, (d) => { for (const k of Object.keys(d)) delete d[k]; Object.assign(d, parse(gunzipSync(readFileSync("scripts/fixtures/cobra-galvo-before-videos.json.gz")).toString())); pick(to)(d); });
  const notab = (d) => { for (const s of Object.values(d.sections)) if (s.type === "sticky-tab-nav") s.block_order = s.block_order.filter((k) => s.blocks[k].settings.target_id !== "Reviews" || !delete s.blocks[k]); };
  draft("Cobra Galvo with its videos and their tab taken out", GV, (d) => { without(d, REEL); notab(d); }, /slide_introduction_imgs_os26t(, sticky_tab_nav_os26)? edited/);
  draft("Cobra Galvo with its videos taken out", GV, (d) => without(d, REEL), /slide_introduction_imgs_os26t edited/);
  draft("a Cobra whose banner the team named itself", C8, (d) => { d.sections.one_grid_video_images_VzAijb.settings.section_id = "team-banner"; }, /is named "team-banner"/);
  draft("a question list taken out", C8, (d) => without(d, FAQ), /question list .* was taken out/);
  draft("a question the team changed", H7, (d) => { Object.values(d.sections[FAQ].blocks)[0].settings.answer = "<p>New.</p>"; }, /product_feature_faq_os26 edited/);
  draft("a card the team changed", C8, (d) => { Object.values(d.sections.os26_highlights.blocks)[0].settings.title = "New."; }, /os26_highlights edited/);
  draft("the picture switched on again", H7, (d) => { older(d); delete d.sections[SPARE].disabled; }, /switched on again/, true);
  draft("the picture changed", H7, (d) => { older(d); d.sections[SPARE].settings = { ...d.sections[SPARE].settings, title: "New" }; }, /the team changed one_grid_video_images_prA8hE/, true);
  draft("a new section of the team's in its place", H7, (d) => { older(d); without(d, SPARE); d.sections.new_1 = { type: "custom-html", settings: {} }; d.order.push("new_1"); }, /none of SPARE is left/, true);
  // the XRF Gen2 page from before its bar of machines and its delivery card, and what the team may have set there (gpt-review 12-22, blocked)
  // both XRF pages from before the power note went from the buy box to the specs (gpt-review 12-23, blocked)
  const specLine = (d) => Object.values(d.sections).filter((s) => s.type === "Product-specs-accordion").flatMap((s) => Object.values(s.blocks)).find((b) => b.settings.label === "RF metal tube").settings;
  const noted = (own) => (d) => { const m = d.sections.main; m.blocks.os26_rf_note = { type: "custom_liquid", settings: { custom_liquid: "{% render 'os26-rf-note' %}" } }; m.block_order.splice(3, 0, "os26_rf_note"); specLine(d).value_note = own; };
  for (const f of ["product.xrf-model.json", "product.demo-host-detail.json"]) draft(`${f} with the power note in the buy box`, f, noted(""));
  draft("a note of the team's in the power line", "product.xrf-model.json", noted("Ours."), /already has a note of the team's/);
  const G2 = "product.demo-host-detail.json", BAR = "product_list_nav_os26", POSTER = "one_grid_video_images_rypbe6";
  const unbar = (d) => { without(d, BAR); d.sections[POSTER] = JSON.parse(readFileSync("theme-patches/before/xrf-gen2-poster.section.json", "utf8")); d.order.push(POSTER); };
  const KINDS = ["shipping_cost", "delivery_estimate"], main = () => parse(readFileSync(join(tmp, `out${n}`, G2), "utf8")).sections.main;
  const nocard = (d) => { const m = d.sections.main; for (const k of KINDS) { delete m.blocks[k]; m.block_order = m.block_order.filter((x) => x !== k); } };
  const rename = (d, k, to) => { const m = d.sections.main; m.blocks[to] = m.blocks[k]; delete m.blocks[k]; m.block_order = m.block_order.map((x) => (x === k ? to : x)); };
  const oldG2 = (d) => { unbar(d); nocard(d); };
  // comes out as today's page: bar, freight, card and their places; the poster gone. The words in the two delivery blocks are the team's to change, so they are not compared
  const asToday = (what) => { if (fails.length) return; const [a, b] = [readFileSync(join(tmp, `out${n}`, G2), "utf8"), today[G2]].map((t) => { const d = parse(t); for (const k of KINDS) if (d.sections.main.blocks[k]) d.sections.main.blocks[k].settings = {}; return d; }); { const f = main().blocks.shipping_cost?.settings, c = main().blocks.delivery_estimate?.settings; if (f?.rate_mode !== "fixed" || f.rate_usd !== 399) fails.push(`${what}: the freight is not $399`); if (!c?.enabled || c.mode !== "auto" || c.preorder_date !== "" || c.dispatch_hours !== 24 || c.transit_min !== 5 || c.transit_max !== 7) fails.push(`${what}: the delivery card is off, not on "auto", or has another machine's date or days`); } if (JSON.stringify([a.order, a.sections.main.block_order]) !== JSON.stringify([b.order, b.sections.main.block_order]) || !isDeepStrictEqual(a, b)) fails.push(`${what}: comes out different from today's page`); };
  draft("XRF Gen2 before the bar and the delivery card", G2, oldG2, null, false, true); asToday("XRF Gen2 before the bar and the delivery card");
  // a block of the team's own under our block's name stays as it is
  draft("a text of the team's named shipping_cost", G2, (d) => { oldG2(d); const m = d.sections.main; m.blocks.shipping_cost = { type: "text", settings: { text: "Ask us." } }; m.block_order.push("shipping_cost"); }, null, false, true);
  if (!fails.length) { const m = main(); if (m.blocks.shipping_cost?.settings.text !== "Ask us." || new Set(m.block_order).size !== m.block_order.length || m.block_order.filter((k) => m.blocks[k].type === "shipping_cost" && m.blocks[k].settings.rate_usd === 399).length !== 1) fails.push("a text of the team's named shipping_cost: lost, or the freight is not there once"); }
  draft("the price under another name", G2, (d) => { oldG2(d); rename(d, "price", "price_abc"); }, null, false, true);
  if (!fails.length) { const o = main().block_order, at = o.indexOf("price_abc"); if (!KINDS.includes(main().blocks[o[at + 1]]?.type)) fails.push("the price under another name: the delivery blocks do not follow it"); }
  draft("no price on the page", G2, (d) => { oldG2(d); const m = d.sections.main; delete m.blocks.price; m.block_order = m.block_order.filter((k) => k !== "price"); }, /has no price block/);
  // the sample page's card under another name (the sample is another file, so the draft is made by hand here)
  {
    const s = "product.hydra-9-gen2-new202610.json", was = today[s], d = parse(was); rename(d, "delivery_estimate", "delivery_estimate_abc"); today[s] = JSON.stringify(d);
    draft("the sample page's delivery card under another name", G2, oldG2, null, false, true, [s]); asToday("the sample page's delivery card under another name");
    const own = parse(was); Object.assign(Object.values(own.sections.main.blocks).find((b) => b.type === "delivery_estimate").settings, { enabled: false, mode: "regular", preorder_date: "March 1, 2027", dispatch_hours: 72, transit_min: 9, transit_max: 12 });
    for (const b of Object.values(own.sections.main.blocks)) if (KINDS.includes(b.type)) b.disabled = true; // switched off in the sample: still on in the page made from it
    for (const x of Object.values(own.sections)) if (x.type === "product-list-nav") { x.disabled = true; x.settings.show_btn = true; }
    today[s] = JSON.stringify(own);
    draft("the sample machine ships in its own way", G2, oldG2, null, false, true, [s]); asToday("the sample machine ships in its own way"); today[s] = was;
  }
  // words and icons put right in a block copied from another machine: the team's own ones stop the run (gpt-review 12-23, blocked)
  const VG = "product.vertigo-new-202610126.json", MAT = "one_material_showcase_tabs_9DHTic";
  draft("the team's own words over VertiGo's materials", VG, (d) => { d.sections[MAT].settings.description = "Ours."; }, /description of one_material_showcase_tabs_9DHTic edited/);
  draft("the team's own icon in VertiGo's materials", VG, (d) => { Object.values(d.sections[MAT].blocks)[0].settings.tab_icon = "<svg></svg>"; }, /tab_icon of one_material_showcase_tabs_9DHTic edited/);
  const G1 = "product.xrf-model.json", REL = "related-products", rel = () => JSON.parse(readFileSync("theme-patches/before/xrf-related.section.json", "utf8"));
  draft("the first XRF's page before the bar", G1, (d) => { without(d, BAR); d.sections[REL] = rel(); d.order.push(REL); });
  draft("the first XRF's page with \"You may also like\" in use", G1, (d) => { without(d, BAR); d.sections[REL] = rel(); delete d.sections[REL].disabled; d.order.push(REL); }, /related-products or switched it on again/);
  // the Cobra Galvo's page from before its bar and its two wide pictures comes up to date; what was changed or taken out in today's stops the run (gpt-review 12-24, blocked)
  const CG = "product.cobra-galvo.json", WIDE = [BAR, "os26_banner", "os26_overview"];
  // its videos, its reviews and their tab: on show (the page until the evening of 12-24) or left out, each by itself too
  const menu = (d) => Object.values(d.sections).find((x) => x.type === "sticky-tab-nav");
  const videos = (on) => (d) => { if (on) delete d.sections[REEL].disabled; else d.sections[REEL].disabled = true; };
  const says = (on) => (d) => { if (on) delete d.sections.os26_highlights.settings.hide_owners; else d.sections.os26_highlights.settings.hide_owners = true; };
  const tab = (on) => (d) => { const m = menu(d); delete m.blocks.tab_Reviews; m.block_order = m.block_order.filter((k) => k !== "tab_Reviews"); if (on) { m.blocks.tab_Reviews = { type: "tab", settings: { title: "Reviews", target_id: "Reviews" } }; m.block_order.splice(2, 0, "tab_Reviews"); } };
  const owners = (a, b = a, c = a) => (d) => { videos(a)(d); says(b)(d); tab(c)(d); };
  const nofilm = (d) => { const h = d.sections.os26_highlights.settings; for (const k of Object.keys(h)) if (/^film/.test(k)) delete h[k]; };
  draft("the Cobra Galvo before its film", CG, (d) => { owners(true)(d); nofilm(d); });
  draft("the Cobra Galvo before its wide pictures", CG, (d) => { owners(true)(d); WIDE.forEach((k) => without(d, k)); delete d.sections.os26_highlights.name; nofilm(d); }); // the film came later the same day
  draft("the Cobra Galvo with its videos and reviews on show", CG, owners(true));
  draft("the Cobra Galvo with its videos and reviews left out", CG, owners(false));
  for (const [a, b, c] of [[true, false, false], [false, true, false], [false, false, true], [false, true, true], [true, false, true], [true, true, false]])
    draft(`the Cobra Galvo, videos ${a ? "on" : "off"}, reviews ${b ? "on" : "off"}, tab ${c ? "on" : "off"}`, CG, owners(a, b, c), /changed in the theme editor, these three go together/);
  // a machine with videos of its own and no reviews: "What owners say" and the menu's "Reviews" (then "Videos") are on or off together
  const called = (word) => (d) => { const m = menu(d); if (word) m.blocks.tab_Reviews.settings.title = word; else { delete m.blocks.tab_Reviews; m.block_order = m.block_order.filter((k) => k !== "tab_Reviews"); } };
  const reel = (on) => (d) => { const hit = Object.values(d.sections).filter((x) => x.type === "Slide-introduction-imgs" && x.settings.section_id === "Reviews"); if (hit.length !== 1) fails.push(`${hit.length} video blocks named "Reviews", one is meant; update this test`); for (const x of hit) if (on) delete x.disabled; else x.disabled = true; };
  // the videos of these pages stay: switched off by somebody they stop the run too, and the line says what is really off (gpt-review 12-24, blocked)
  for (const [name, f] of [["Cobra 8", C8], ["Cobra 10", "product.cobra-2.json"], ["Cobra 14", "product.cobra14.json"], ["VertiGo", V]]) for (const [films, own, word, stop] of [
    [true, true, "Reviews", null], [true, false, "Videos", null], [true, true, "Videos", /the videos are on, "What owners say" is on and the menu says "Videos"/], [true, false, "Reviews", /the videos are on, "What owners say" is off and the menu says "Reviews"/],
    [false, true, "Reviews", /the videos are off, "What owners say" is on and the menu says "Reviews"/], [false, false, "Videos", /the videos are off, "What owners say" is off and the menu says "Videos"/], [false, true, "", /the videos are off, "What owners say" is on and the menu says ""/], [false, false, "", / edited in the theme editor/]])
    draft(`${name}: videos ${films ? "on" : "off"}, reviews ${own ? "on" : "off"}, menu "${word}"`, f, (d) => { reel(films)(d); says(own)(d); called(word)(d); }, stop);
  draft("the Cobra Galvo's bar and wide pictures all taken out", CG, (d) => WIDE.forEach((k) => without(d, k)), /product_list_nav_os26.* edited/);
  draft("one wide picture taken out", CG, (d) => without(d, "os26_overview"), /os26_overview edited/);
  draft("another banner chosen by the team", CG, (d) => { d.sections.os26_banner.settings.asset = "os26-galvo-both.webp"; }, /os26_banner edited/);
  draft("a wide picture switched off", CG, (d) => { d.sections.os26_overview.disabled = true; }, /os26_overview edited/);
  draft("the bar of machines taken out", G2, (d) => without(d, BAR), /product_list_nav_os26 edited/);
  draft("the poster switched on again", G2, (d) => { unbar(d); delete d.sections[POSTER].disabled; }, /one_grid_video_images_rypbe6 or switched it on again/);
  draft("another freight set by the team", G2, (d) => { d.sections.main.blocks.shipping_cost.settings.rate_usd = 499; }, /the freight on the page is 499/);
  for (const k of KINDS) {
    const what = `${k} under another name`;
    draft(what, G2, (d) => rename(d, k, `${k}_x1`), null, false, true);
    if (!fails.length) { const a = main(), b = parse(today[G2]).sections.main; if (!isDeepStrictEqual(a.blocks[`${k}_x1`], b.blocks[k]) || JSON.stringify(a.block_order) !== JSON.stringify(b.block_order.map((x) => (x === k ? `${k}_x1` : x)))) fails.push(`${what}: its settings or its place changed, or there are two`); }
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
if (!existsSync("theme-patches/known.json")) fails.push("theme-patches/known.json is missing");
if (fails.length) { console.error(`machine page generator:\n  - ${fails.join("\n  - ")}`); process.exit(1); }
console.log(`machine page generator: ${n} drafts, the earlier ones come up to date and the team's changes stop it`);
