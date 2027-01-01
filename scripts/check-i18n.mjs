// Fails the build when an interface string has no translation, so Chinese (or any other) pages never show stray English.
// Strings come from src/locales/_keys.json plus every t("...") literal in src. Brand names and units that read the same
// in every language may be listed in scripts/i18n-same.json. Gaps that existed when this check was added are recorded
// in scripts/i18n-debt.json: that list may only shrink. Fix: add the missing key to each src/locales/<lang>.js.
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const langs = ["zh", "ja", "es", "fr", "de"];
const keys = new Set(JSON.parse(fs.readFileSync(path.join(root, "src/locales/_keys.json"), "utf8")));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "locales" ? [] : walk(path.join(d, e.name))) : /\.(jsx?|mjs)$/.test(e.name) ? [path.join(d, e.name)] : []));
for (const f of walk(path.join(root, "src"))) {
  if (f === path.join(root, "src", "shopify", "spin.js")) continue; // its own five languages: check-spin.mjs
  const s = fs.readFileSync(f, "utf8");
  const code = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1"); // skip comments
  for (const m of code.matchAll(/\bt[fx]?\("((?:[^"\\]|\\.)+)"/g)) keys.add(JSON.parse(`"${m[1]}"`));
  for (const m of code.matchAll(/\bt[fx]?\('((?:[^'\\]|\\.)+)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
}
// the rewards programme's own questions and answers, shown through t(variable) on the rewards page
const sup = await import(pathToFileURL(path.join(root, "src/data/supportPages.js")).href);
sup.REWARDS_FAQ.flat().forEach((k) => keys.add(k));
// the community page's project titles, shown through t(what)
sup.OWNERS_MADE.forEach(([, , what]) => keys.add(what));
sup.WORKSHOP.forEach(([, what]) => keys.add(what));
// the big quote in "What owners say" is shown translated, on the home page and on the machine pages (reviewSets, HOME_QUOTES)
const site = await import(pathToFileURL(path.join(root, "src/data/site.js")).href);
["", ...Object.keys(site.reviewSets)].forEach((k) => site.reviewSet(k).quotes.forEach((x) => keys.add(x.q)));
// shipping rules shown through t(variable) in the cart and checkout
const ship = await import(pathToFileURL(path.join(root, "src/data/shipping.js")).href);
Object.values(ship.SHIP_TEXT).flat().forEach((k) => keys.add(k));
const sameFile = JSON.parse(fs.readFileSync(path.join(root, "scripts/i18n-same.json"), "utf8"));
const same = new Set([...sameFile.text, ...(sameFile.ids || [])]);
// Read the code structure too: strings in t(a ? "x" : "y"), text kept in data and shown through t(variable),
// and English written straight into the markup (which never gets translated).
const { scan } = await import(pathToFileURL(path.join(root, "scripts/i18n-scan.mjs")).href);
// pdp.js works on the team's own machine pages, which are in English only; spin.js carries its own five languages, kept whole by check-spin.mjs; swap.js writes on those pages in English, its words are in the pages' own lists (check-swap.mjs)
const sources = ["src/pages", "src/components", "src/shopify"].flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => /\.jsx?$/.test(f) && f !== "pdp.js" && !(d === "src/shopify" && ["spin.js", "swap.js"].includes(f))).map((f) => path.join(root, d, f))).concat([path.join(root, "src/App.jsx")]);
const found = scan(sources);
found.needed.forEach((k) => keys.add(k));
// site.js data the pages show through t(variable). Exports not listed here are either not shown or quoted
// word for word (reviews, video titles); add an export here when a page starts showing it.
const { scanExports } = await import(pathToFileURL(path.join(root, "scripts/i18n-scan.mjs")).href);
const SHOWN = ["promo", "nav", "footer", "benefits", "heroSlides", "homeTabs", "shortSlogans", "homeFaq", "homeStandard", "faq", "ownerVideos", "buildQuality", "SERIES_COPY"];
scanExports(path.join(root, "src/data/site.js"), SHOWN).forEach((k) => keys.add(k));
// the listing pages' sentences (src/pages/Collection.jsx, Catalog.jsx)
Object.values((await import(pathToFileURL(path.join(root, "src/data/listPages.js")).href)).LIST_LEAD).forEach((k) => keys.add(k));
// the store's own names of its collections, shown through t(name)
(await import(pathToFileURL(path.join(root, "src/data/listPages.js")).href)).LIST_TITLES.forEach((k) => keys.add(k));
// material and accessory pages (src/pages/Supply.jsx): product names, sizes and speeds stay as they are, the rest is shown through t()
const SIZE = /^[\d.,\/″×() a-z%]+$|^\d+ (mm\/s|DPI)$/;
scanExports(path.join(root, "src/data/supplies.js"), ["MATERIALS", "FAMILIES", "ROTARIES", "MODES", "ROTARY_SPECS", "CLOSER"]).forEach((k) => { if (!SIZE.test(k)) keys.add(k); });
for (const v of Object.values((await import(pathToFileURL(path.join(root, "src/data/supplies.js")).href)).MATERIALS)) for (const k of ["short", "made", "back", "finish", "line", "uses", "tip"]) if (v[k]) keys.add(v[k]);
// a machine's bed on its card, "23.6 × 11.8 in": in Chinese some read 英寸 and some "in" side by side (12-21), so every size is asked for
const beds = JSON.parse(fs.readFileSync(path.join(root, "src/data/catalog.json"), "utf8"));
for (const p of Array.isArray(beds) ? beds : beds.products) { const a = p.series !== "vertigo" && p.specs?.["Work area"]; if (a && / in\b/.test(a)) /* VertiGo has no bed: its cards say "Ø 0.62–9.05 in" */ keys.add(a.replace(/\s*\(.*?\)/g, "").replace(/\d+\.\d{2,}/g, (n) => String(Math.round(parseFloat(n) * 10) / 10))); }
// a machine card's first line, "90W Glass CO₂" and "3W / 5W IR optional": English in the middle of Chinese cards (12-22)
for (const p of Array.isArray(beds) ? beds : beds.products) for (const x of (p.specs?.["Laser source"] || "").split(";")) if (/[a-z]{4}/.test(x)) keys.add(x.trim());
{ // accessory facts: labels always, values when they hold an ordinary word (numbers, units and names read the same everywhere)
  const sup = await import(pathToFileURL(path.join(root, "src/data/supplies.js")).href);
  // a lowercase word, or one that opens the value ("Included", "Under 150W": 12-21 they stayed English); "Up to …" goes through tf
  const worded = (v) => !sup.UP_TO.test(v) && (/^Up to /.test(v) || /\b[a-z]{3,}\b/.test(v) || /^[A-Z][a-z]{3,}(?![A-Za-z])/.test(v));
  // a figure with a unit is shown through "Up to {x}"; with other words it must have a translation (gpt-review 12-21: "Up to 5 kg" was neither)
  for (const [v, own] of [["Up to 5 kg", false], ["Up to 8 in", false], ["Up to 4.5×", false], ["Up to 300 mm/s", false], ["Up to 3 of us", true], ["Up to 5 kg, dry", true], ["Under 150W", true], ["150 × 90 mm", false]]) if (worded(v) !== own || (/^Up to /.test(v) && sup.UP_TO.test(v) === own)) { console.error(`check-i18n.mjs reads the accessory fact "${v}" wrong (UP_TO in src/data/supplies.js)`); process.exit(1); }
  for (const a of Object.values(sup.ACCESSORIES)) {
    for (const k of ["lead", "works", "note", "box"]) if (a[k]) keys.add(a[k]);
    if (a.needs?.[1]) keys.add(a.needs[1]);
    for (const [k, v] of [...(a.specs || []), ...Object.values(a.version || {}).flat()]) { keys.add(k); if (worded(v)) keys.add(v); }
  }
  Object.values(sup.FILTRA_FOR).flat().forEach((k) => keys.add(k));
  sup.SISTERS.flat().forEach(([h, n]) => { if (sup.MATERIALS[h]) keys.add(n); });
  for (const p of Array.isArray(beds) ? beds : beds.products) if (p.kind !== "machine") { if (p.optionName) keys.add(p.optionName); if (p.kind === "accessory" && p.tagline && !sup.ROTARIES[p.handle]) keys.add(p.tagline); } // "Laser Machine" over the versions stayed English (12-21)
}
// "Compare models" (src/data/compare.js): the row and group names, and every spec value made of words (SPEC_WORDS).
// A value with an ordinary lowercase word that is not in SPEC_WORDS would show in English on every page: refuse it.
{
  const cmp = await import(pathToFileURL(path.join(root, "src/data/compare.js")).href);
  cmp.ROW_GROUPS.forEach(([g, rows]) => { keys.add(g); rows.forEach((r) => keys.add(r)); });
  cmp.SPEC_WORDS.forEach((k) => keys.add(k));
  for (const { list } of Object.values(cmp.VERSIONS)) for (const v of list) { keys.add(v.bestFor); for (const [k, x] of v.facts) { keys.add(k); if (!/^[\d.]+ ×/.test(x)) keys.add(x); } } // CompareVersions.jsx
  const words = new Set(cmp.SPEC_WORDS);
  const bare = [...new Set(Object.values(cmp.SPECS).flatMap((m) => Object.values(m)))].filter((v) => /\b[a-z]{3,}\b/.test(v) && !words.has(v));
  if (bare.length) { console.error(`\n[i18n] src/data/compare.js: these spec values have words but are not in SPEC_WORDS, so they would never be translated. Add each to SPEC_WORDS and to every src/locales/<lang>.js:\n  ${bare.join("\n  ")}`); process.exit(1); }
}
// Text the code builds at runtime and shows through t(variable), which the scan above cannot follow:
// the assistant's "Based on" source labels (src: [...]) and the machine finder's reasons (add(score, "reason")).
const lits = (str) => [...str.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`)).filter((x) => /[A-Za-z]{2}/.test(x) && / /.test(x));
for (const m of fs.readFileSync(path.join(root, "src/components/Assistant.jsx"), "utf8").matchAll(/\bsrc: \[([^\]]*)\]/g)) lits(m[1]).forEach((k) => keys.add(k));
for (const line of fs.readFileSync(path.join(root, "src/components/finderRules.js"), "utf8").split("\n")) if (/\badd\(/.test(line)) lits(line.slice(line.indexOf("add("))).forEach((k) => keys.add(k));
const loose = found.hardcoded.filter((h) => !sameFile.markup.includes(h.text));
if (loose.length) {
  console.error("\n[i18n] English written straight into the page, so it never gets translated. Wrap it in t(\"...\") and add translations (or, for a brand name, list it under \"markup\" in scripts/i18n-same.json):\n  " + loose.map((h) => `${path.relative(root, h.file)}: ${JSON.stringify(h.text)}`).join("\n  "));
  process.exit(1);
}
const debtFile = path.join(root, "scripts/i18n-debt.json");
const debt = fs.existsSync(debtFile) ? JSON.parse(fs.readFileSync(debtFile, "utf8")) : {};
const missing = {};
for (const l of langs) {
  const dict = (await import(pathToFileURL(path.join(root, `src/locales/${l}.js`)).href)).default;
  missing[l] = [...keys].filter((k) => !(k in dict) && !same.has(k) && /[A-Za-z]{2}/.test(k)).sort();
}
// A translation must keep every {slot} of its English key, or tf/tx would drop the price, link or number it stands for.
const slotErrors = [];
for (const l of langs) {
  const dict = (await import(pathToFileURL(path.join(root, `src/locales/${l}.js`)).href)).default;
  for (const [k, v] of Object.entries(dict)) {
    const want = (k.match(/\{\w+\}/g) || []).sort().join(" ");
    const got = (String(v).match(/\{\w+\}/g) || []).sort().join(" ");
    if (want !== got) slotErrors.push(`${l}: ${JSON.stringify(k)} -> ${JSON.stringify(v)} (needs ${want || "no slots"})`);
  }
}
// A key written twice in one language file: the later line silently replaces the earlier translation.
for (const l of langs) {
  const seen = new Map();
  fs.readFileSync(path.join(root, `src/locales/${l}.js`), "utf8").split("\n").forEach((line, n) => {
    const m = line.match(/^\s*("(?:[^"\\]|\\.)*")\s*:/);
    if (!m) return;
    if (seen.has(m[1])) slotErrors.push(`${l}: ${m[1]} is defined twice (lines ${seen.get(m[1])} and ${n + 1}). Keep one line.`);
    else seen.set(m[1], n + 1);
  });
}
if (slotErrors.length) {
  console.error("\n[i18n] Translations to fix (a lost or added {slot}: keep the same {name} slots as the English key; a key written twice: keep one line):\n  " + slotErrors.join("\n  "));
  process.exit(1);
}

if (process.argv.includes("--write-debt")) {
  // Only shrinks the recorded debt: entries that are translated now are dropped, new gaps are never added.
  const next = Object.fromEntries(langs.map((l) => [l, debt[l] ? missing[l].filter((k) => debt[l].includes(k)) : missing[l]]));
  if (!Object.keys(debt).length) console.log("No debt file yet: recording current gaps as the starting debt.");
  fs.writeFileSync(debtFile, JSON.stringify(next, null, 1) + "\n");
  Object.assign(missing, next);
  console.log("i18n debt recorded:", Object.fromEntries(langs.map((l) => [l, missing[l].length])));
  process.exit(0);
}
// One name for the finder, in the visitor's own voice: "Find my machine", "My match …", "See my match". The header button,
// the home card, the popup and the assistant must not drift back to "Find your machine" / "Find my laser" / "Your match".
const offVoice = [...keys].filter((k) => /^(Find your (machine|laser)|Find my laser|Your (best )?match\b)/.test(k));
if (offVoice.length) {
  console.error("\n[i18n] Finder labels use “my”, as in the header button. Rename (and its translations):\n  " + offVoice.map((k) => JSON.stringify(k)).join("\n  ") + "\n  e.g. \"Find your machine\" → \"Find my machine\", \"Your match is ready\" → \"My match is ready\"");
  process.exit(1);
}
let bad = 0;
for (const l of langs) {
  const allowed = new Set(debt[l] || []);
  const fresh = missing[l].filter((k) => !allowed.has(k));
  const paid = [...allowed].filter((k) => !missing[l].includes(k));
  if (fresh.length) { bad++; console.error(`\n[i18n] ${l}: ${fresh.length} string(s) without a translation. Add them to src/locales/${l}.js:\n  ` + fresh.map((k) => JSON.stringify(k)).join("\n  ")); }
  if (paid.length) { bad++; console.error(`\n[i18n] ${l}: ${paid.length} string(s) are translated now. Remove them from scripts/i18n-debt.json (run: node scripts/check-i18n.mjs --write-debt):\n  ` + paid.map((k) => JSON.stringify(k)).join("\n  ")); }
}
if (bad) process.exit(1);
console.log("i18n: every interface string is translated (or recorded as existing debt).");
