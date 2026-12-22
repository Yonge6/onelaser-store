// Figures in German, Spanish and French: 2000 and 30 000 (a space that does not break), never 2,000 (there it is 2.0) or 2.000
// (unclear beside "0.07 mm"). Prices are left alone. The rule itself is figure() in src/i18n.js; this holds the word lists to it.
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { figure } from "../src/i18n.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/locales");
const bad = [];
for (const [s, code, want] of [["1,200 mm/s · 3G", "de", "1200 mm/s · 3G"], ["Up to 30,000 hours, sealed", "fr", "Up to 30\u00a0000 hours, sealed"], ["2,000, then 1,000,000.", "es", "2000, then 1\u00a0000\u00a0000."], ["$8,399 / $ 8,399 / 3,500 $ / US$8,399.00", "de", "$8,399 / $ 8,399 / 3,500 $ / US$8,399.00"], ["8,399 CAD / CAD 8,399 / 2,000 DPI", "fr", "8,399 CAD / CAD 8,399 / 2000 DPI"], ["0.125 in, 1.200", "de", "0.125 in, 1.200"], ["1,200 mm/s", "en", "1,200 mm/s"], ["1,200 mm/s", "zh", "1,200 mm/s"]])
  if (figure(s, code) !== want) bad.push(`figure("${s}", "${code}") gives "${figure(s, code)}", expected "${want}"`);

const PRICE = /(?:US)?[$€]\s?\d[\d.,\u00a0]*k?|\d[\d.,\u00a0]*(?:[–-]\d[\d.,\u00a0]*)?\s?[$€]/g;
const read = (code, file, key, value) => {
  if (typeof value !== "string") { for (const [k, v] of Object.entries(value || {})) read(code, file, Array.isArray(value) ? key : k, v); return; }
  const text = value.replace(PRICE, "");
  const groups = [...text.matchAll(/(?<![\d.,])[1-9]\d{0,2}(?:([,. \u00a0\u202f])\d{3})+(?![\d]|[.,]\d)/g)];
  for (const m of groups) {
    const digits = m[0].replace(/\D/g, "");
    if (!key.replace(/,/g, "").includes(digits)) continue; // 3.937 in, or two figures side by side: not a thousand in the English
    const want = figure(Number(digits).toLocaleString("en-US"), code);
    if (m[0] !== want) bad.push(`${file}: "${m[0]}" in "${value.slice(0, 70)}": write ${want.replace("\u00a0", "\\u00a0")}`);
  }
};
const { spec } = await import("../src/shopify/pagetext.js");
globalThis.document = { documentElement: {} };
const i18n = await import("../src/i18n.js"); i18n.setLang("de");
for (const [s, around, want] of [["1,200 mm/s", "", "1200 mm/s"], ["1,200", " 1,200mm/s Speed", "1200"], ["1,200", "$1,200 for 600 mm/s", "1,200"], ["8,399", "8,399", "8,399"], ["$8,399", "", "$8,399"]]) if (spec(s, around) !== want) bad.push(`pagetext.js spec("${s}", "${around}") gives "${spec(s, around)}", expected "${want}"`);
if (i18n.tf("${off} off orders of ${min}+", { off: "100", min: "1,000" }).includes("1000")) bad.push("tf() took a price for a figure: the $ stands outside its slot");
for (const [f, was] of [["components/CompareMachines.jsx", ": figure(v))"], ["components/Assistant.jsx", ": figure(v[i])"], ["components/Assistant.jsx", "<dd>{figure(v)}</dd>"]]) if (!fs.readFileSync(path.resolve(root, "..", f), "utf8").includes(was)) bad.push(`src/${f}: spec values are shown without t(), so they must go through figure() (${was})`);
const src = fs.readFileSync(path.resolve(root, "../i18n.js"), "utf8");
if (!/export const tf = \(s, vars = \{\}\) => figure\(Object/.test(src) || !/return figure\(hit \?\? s\)/.test(src)) bad.push("src/i18n.js: t() and tf() must pass the finished sentence through figure(), so a price whose $ stands outside the slot stays a price");
let files = 0;
for (const code of ["de", "es", "fr"]) for (const file of fs.readdirSync(root, { recursive: true }).filter((f) => path.basename(f) === `${code}.js` || path.basename(f) === `${code}.json`)) {
  const full = path.join(root, file); files++;
  read(code, file, "", file.endsWith("json") ? JSON.parse(fs.readFileSync(full, "utf8")) : (await import(pathToFileURL(full).href)).default);
}
if (files < 9) bad.push(`only ${files} word lists found in src/locales`);
if (bad.length) { console.error(`check-figures: ${bad.length} to fix\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log(`check-figures: ${files} word lists, every figure written one way`);
