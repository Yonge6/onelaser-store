// Figures in German, Spanish and French: 2000 and 30 000 (a space that does not break), never 2,000 (there it is 2.0) or 2.000
// (unclear beside "0.07 mm"). Prices are left alone. The rule itself is figure() in src/i18n.js; this holds the word lists to it.
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
globalThis.document = { documentElement: {} };
const { figure, figures, PRICE, setLang, tf } = await import("../src/i18n.js");
const { spec } = await import("../src/shopify/pagetext.js");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/locales");
const bad = [];
for (const [s, code, want] of [["1,200 mm/s · 3G", "de", "1200 mm/s · 3G"], ["Up to 30,000 hours, sealed", "fr", "Up to 30\u00a0000 hours, sealed"], ["2,000, then 1,000,000.", "es", "2000, then 1\u00a0000\u00a0000."], ["$8,399 / $ 8,399 / 3,500 $ / US$8,399.00", "de", "$8,399 / $ 8,399 / 3,500 $ / US$8,399.00"], ["8,399 CAD / CAD 8,399 / 2,000 DPI", "fr", "8,399 CAD / CAD 8,399 / 2000 DPI"], ["0.125 in, 1.200", "de", "0.125 in, 1.200"], ["1,200 mm/s", "en", "1,200 mm/s"], ["1,200 mm/s", "zh", "1,200 mm/s"]])
  if (figure(s, code) !== want) bad.push(`figure("${s}", "${code}") gives "${figure(s, code)}", expected "${want}"`);

for (const code of ["de", "es", "fr"]) {
  for (const [s, want] of [["XRF 1,200 mm/s", "XRF 1200 mm/s"], ["XRF\u00a01,200 mm/s", "XRF\u00a01200 mm/s"], ["SEK\u00a012,345", "SEK\u00a012,345"], ["1,200 CFM", "1200 CFM"], ["3,500–5,000 $", "3,500–5,000 $"], ["$3,000–$5,000", "$3,000–$5,000"], ["$3,000–5,000 at 2,000 DPI", "$3,000–5,000 at 2000 DPI"], ["8,399 CAD", "8,399 CAD"], ["£1,299", "£1,299"], ["0,125 mm", "0,125 mm"], ["6,000–8,000 h", "6000–8000 h"], ["₹12,345", "₹12,345"], ["CA$12,345", "CA$12,345"], ["SEK\u00a012,345", "SEK\u00a012,345"], ["$3,000 to 5,000", "$3,000 to 5,000"], ["$3,000 bis 5,000 im Monat", "$3,000 bis 5,000 im Monat"], ["$3,000 and 2,000 DPI", "$3,000 and 2000 DPI"], ["1,234.5 mm", "1234.5 mm"], ["12,345.67 kg", "12\u00a0345.67 kg"], ["$1,234.50", "$1,234.50"], ["$3,000–5,000 in the US", "$3,000–5,000 in the US"], ["$3,000 to 5,000 in total", "$3,000 to 5,000 in total"], ["$3,000 and 1,200 in, 5 lb", "$3,000 and 1200 in, 5 lb"], ["30 to 1,200 in", "30 to 1200 in"]])
    if (figure(s, code) !== want) bad.push(`figure("${s}", "${code}") gives "${figure(s, code)}", expected "${want}"`);
  setLang(code);
  for (const [s, before, after, want] of [["1,200 mm/s", "", "", "1200 mm/s"], ["1,200 kg", "", "", "1200 kg"], ["20,000–30,000 hrs", "", "", "20\u00a0000–30\u00a0000 hrs"], ["1,200", "", "mm/s Speed", "1200"], ["1,200", "XRF ", " mm/s", "1200"], ["1,200", "XRF\u00a0", " mm/s", "1200"], ["1,200 for 600 mm/s", "$", "", "1,200 for 600 mm/s"], ["1,200 for 2,000 mm/s", "$", "", "1,200 for 2000 mm/s"], ["2,000 mm/s for 1,200", "", " €", "2000 mm/s for 1,200"], ["1,200", "RPM: XRF ", "mm/s", "1200"], ["1,200", "CAD ", " mm", "1,200"], ["1,200", "", " mm/s · $8,399", "1200"], ["1,200", "$8,399 · ", " mm/s", "1200"], ["20,000–30,000", "", " hours", "20\u00a0000–30\u00a0000"], ["1,200", "$", " for 600 mm/s", "1,200"], ["1,200", "$", " h", "1,200"], ["8,399", "", "", "8,399"], ["$8,399", "", "", "$8,399"]])
    if (spec(s, before, after) !== want) bad.push(`pagetext.js spec("${s}", "${before}", "${after}") gives "${spec(s, before, after)}" in ${code}, expected "${want}"`);
  const block = figures({ img: "//cdn/1,200.jpg", rows: [["Speed", "1,200 mm/s"]], stats: [["30,000", "hours"]] });
  if (block.img !== "//cdn/1,200.jpg" || block.rows[0][1] !== "1200 mm/s" || block.stats[0][0] !== "30\u00a0000") bad.push(`figures() on a page block gives ${JSON.stringify(block)}`);
  for (const typed of ["0,125 mm", "1,200 mm/s"]) if (!tf("Results for “{q}”", { q: typed }).includes(typed)) bad.push(`tf() changes what a customer typed ("${typed}", ${code}): {q} must be shown as typed`);
  if (tf("${off} off orders of ${min}+", { off: "100", min: "1,000" }).includes("1000")) bad.push("tf() took a price for a figure: the $ stands outside its slot");
  if (!tf("{n} points", { n: "1,000" }).includes("1000")) bad.push(`tf("{n} points") keeps the comma in ${code}`);
}
setLang("en");
if (spec("1,200 mm/s") !== "1,200 mm/s") bad.push("back in English the comma must return");

const PRICES = new RegExp(PRICE, "gu"); // the same rule the pages use
const read = (code, file, key, value) => {
  if (typeof value !== "string") { for (const [k, v] of Object.entries(value || {})) read(code, file, Array.isArray(value) ? key : k, v); return; }
  const text = value.replace(PRICES, "");
  const groups = [...text.matchAll(/(?<![\d.,])[1-9]\d{0,2}(?:([,. \u00a0\u202f])\d{3})+(?![\d]|[.,]\d)/g)];
  for (const m of key.replace(PRICES, "").matchAll(/(?<![\d.,])[1-9]\d{0,2}(?:,\d{3})+(?!\d|[.,]\d)/g)) { // "30000 heures" for "30,000 hours"
    const digits = m[0].replace(/,/g, "");
    if (digits.length > 4 && new RegExp(`(?<!\\d)${digits}(?!\\d)`).test(text)) bad.push(`${file}: "${digits}" in "${value.slice(0, 70)}": write ${figure(m[0], code).replace(/\u00a0/g, "\\u00a0")}`);
  }
  for (const m of groups) {
    const digits = m[0].replace(/\D/g, "");
    if (!key.replace(/,/g, "").includes(digits)) continue; // 3.937 in, or two figures side by side: not a thousand in the English
    const want = figure(Number(digits).toLocaleString("en-US"), code);
    if (m[0] !== want) bad.push(`${file}: "${m[0]}" in "${value.slice(0, 70)}": write ${want.replace("\u00a0", "\\u00a0")}`);
  }
};
for (const [f, was] of [["components/CompareMachines.jsx", ": figure(v))"], ["components/Assistant.jsx", ": figure(v[i])"], ["components/Assistant.jsx", "<dd>{figure(v)}</dd>"], ["components/Story.jsx", "const blocks = figures(list)"], ["components/Story.jsx", "const items = figures(list)"]]) if (!fs.readFileSync(path.resolve(root, "..", f), "utf8").includes(was)) bad.push(`src/${f}: spec values are shown without t(), so they must go through figure() (${was})`);
let files = 0;
for (const code of ["de", "es", "fr"]) for (const file of fs.readdirSync(root, { recursive: true }).filter((f) => path.basename(f) === `${code}.js` || path.basename(f) === `${code}.json`)) {
  const full = path.join(root, file); files++;
  read(code, file, "", file.endsWith("json") ? JSON.parse(fs.readFileSync(full, "utf8")) : (await import(pathToFileURL(full).href)).default);
}
const lists = (code) => fs.readdirSync(root, { recursive: true }).filter((f) => /^(de|es|fr|zh|ja)\.(js|json)$/.test(path.basename(f)) && path.basename(f).startsWith(code)).map((f) => path.dirname(f)).sort().join(" ");
for (const code of ["de", "es", "fr"]) if (lists(code) !== lists("zh")) bad.push(`src/locales: ${code} does not have the same word lists as zh`);
if (bad.length) { console.error(`check-figures: ${bad.length} to fix\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log(`check-figures: ${files} word lists, every figure written one way`);
