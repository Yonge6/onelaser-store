/* One way of writing sizes and weights, wherever a machine's or an accessory's figures are listed (the user, 2027-01-01: "你都看下统一标准
   毫米和英寸 还有重量等"): inches and pounds first, millimetres and kilograms in brackets right after, and the two say the same.
     "59.1 × 45.1 × 40.7 in (1,500 × 1,145 × 1,035 mm)", "628 lb (285 kg)", "Up to 8.5 in (216 mm) with Riser Base"
   Looked at: "Compare models" and the versions (src/data/compare.js), the refurbished machines (refurb.js), the accessories
   (supplies.js), the machines' key facts (data-source/machine-specs.json) and the spec list of every machine page (theme-patches/product.*.json).
   Left in one unit, as the trade names them: speed (mm/s), the laser's spot, accuracy, wavelength, lenses and mirrors, hoses and
   fittings, tools, the 5-in screen (ONE below). Not looked at: the XT's page (the user: leave it) and figures still owed (x).
   Fix: give both figures; the metric one from the user manual where there is one. Buy pages: BOTH in scripts/pdp-templates.py. */
import { readFileSync, readdirSync } from "node:fs";
import { SPECS, VERSIONS } from "../src/data/compare.js";
import { REFURB_MODELS } from "../src/data/refurb.js";
import { ACCESSORIES, ROTARY_SPECS } from "../src/data/supplies.js";

const ONE = /\blens|mirror|focal|spot|dot\b|precision|accuracy|speed|positioning|wavelength|aperture|fittings|^hose|^tools|control panel|thread|outer diameter|engraving detail|^bracket|^good for/i; // "40 oz tumblers" names the cup
const N = "\\d[\\d,]*(?:\\.\\d+)?", LIST = `${N}(?:(?: × |–)${N})*`;
const PAIR = new RegExp(`(?<![\\d.,])(${LIST}) (in|lb) \\((${LIST}) (mm|kg)\\)`, "g");
const LEFT = new RegExp(`${N} ?(?:in|inch(?:es)?|lbs?|oz|ft|mm|cm|kg)\\b(?!/)|${N} ?[″"]`);
const nums = (s) => s.split(/ × |–/).map((x) => Number(x.replace(/,/g, "")));
/** What is wrong with one listed figure, or "". */
export function wrong(label, value, kind = "") {
  if (ONE.test(label) || (kind === "lens" && /^(Diameter|Material)$/.test(label)) || /(?<!\w)x{2,}|\d+-in\b/i.test(value)) return "";
  for (const [all, us, unit, si, metric] of value.matchAll(PAIR)) {
    if ((unit === "in") !== (metric === "mm")) return `"${all}" pairs ${unit} with ${metric}`;
    const a = nums(us), b = nums(si), k = unit === "in" ? 25.4 : 0.45359237;
    if (a.length !== b.length) return `"${all}" gives ${a.length} figures and ${b.length}`;
    const off = a.findIndex((x, i) => Math.abs(x * k - b[i]) > Math.max(unit === "in" ? 2 : 0.6, b[i] * 0.02));
    if (off >= 0) return `"${all}": ${a[off]} ${unit} is ${(a[off] * k).toFixed(1)} ${metric}, not ${b[off]}`;
    if (/(?<![\d,.])\d{4,}(?![\d.])/.test(all)) return `"${all}": write thousands with a comma`;
  }
  const rest = value.replace(PAIR, "").match(LEFT);
  return rest ? `"${rest[0]}" stands alone` : "";
}
for (const [l, v, ok] of [["Size", "59.1 × 45.1 × 40.7 in", 0], ["Size", "59.1 × 45.1 × 40.7 in (1,500 × 1,145 × 1,035 mm)", 1], ["Size", "59.1 × 45.1 × 40.7 in (1,500 × 1,445 × 1,035 mm)", 0], ["Size", "43.2x28.5x10.5''", 1], ["Size", "42.7 × 28.5 in (1085 × 725 mm)", 0],
  ["Weight", "127 lb", 0], ["Weight", "285 kg", 0], ["Weight", "628 lb (285 kg)", 1], ["Weight", "628 lb (385 kg)", 0], ["Weight", "180 oz", 0], ["Shipping box", "71 × 48 × 45 in (1,800 × 1,220 × 1,140 mm) · 805 lb", 0], ["Length", "1450 mm", 0], ["Largest piece", "Up to 11.5″ across", 0],
  ["Work area", "Ø 16–230 mm cylinders", 0], ["Laser spot", "0.07 mm", 1], ["Max engraving speed", "1,200 mm/s", 1], ["Control panel", "5-in touchscreen + keypad", 1], ["Machine size", "xx × xx × xx in", 1], ["Power", "110–240V · 673 W", 1], ["Work area", "6 in (152 kg)", 0]])
  if (!wrong(l, v) !== !!ok) { console.error(`check-units.mjs reads "${l}: ${v}" wrong: ${wrong(l, v) || "nothing found"}`); process.exit(1); }

const fails = []; let count = 0;
const look = (where, label, value, kind) => { if (typeof value !== "string" || !value) return; count++; const w = wrong(label || "", value.replace(/<[^>]+>/g, ""), kind); if (w) fails.push(`${where} "${label}": ${w}`); };
for (const [h, s] of Object.entries(SPECS)) for (const [k, v] of Object.entries(s)) look(`compare.js ${h}`, k, v);
for (const [h, x] of Object.entries(VERSIONS)) for (const v of x.list) for (const [k, y] of v.facts) look(`compare.js ${h} ${v.key}`, k, y);
for (const [h, m] of Object.entries(REFURB_MODELS)) for (const [k, v] of Object.entries(m.specs)) look(`refurb.js ${h}`, k, v);
for (const [h, a] of Object.entries(ACCESSORIES)) for (const [k, v] of [...(a.specs || []), ...Object.values(a.version || {}).flat()]) look(`supplies.js ${h}`, k, v, /lens|beam/.test(h) ? "lens" : "");
for (const [k, v] of ROTARY_SPECS) look("supplies.js ROTARY_SPECS", k, v);
for (const m of JSON.parse(readFileSync("data-source/machine-specs.json", "utf8"))) look(`machine-specs.json ${m.handle}`, "Work area", m.workArea);
const pages = readdirSync("theme-patches").filter((f) => /^product\..*\.json$/.test(f) && !/xt-model/.test(f));
if (pages.length < 13) fails.push(`theme-patches holds ${pages.length} machine pages, 13 expected`);
for (const f of pages) {
  const { sections } = JSON.parse(readFileSync(`theme-patches/${f}`, "utf8").replace(/^\s*\/\*[\s\S]*?\*\//, "")); let rows = 0;
  for (const s of Object.values(sections)) if (s.type === "Product-specs-accordion" && !s.disabled) for (const b of Object.values(s.blocks)) {
    if (b.type !== "row" || b.disabled) continue;
    rows++; look(f, b.settings.label, b.settings.value);
    if (/^[\d.,× –]+ ?(mm|kg|in|lb)$/.test(b.settings.value_note || "")) fails.push(`${f} "${b.settings.label}": the other unit ("${b.settings.value_note}") belongs in brackets after the value`);
  }
  if (rows < 15) fails.push(`${f}: only ${rows} rows of figures found`);
}
if (!/^        data = follow\([^\n]*\n        both_units\(data\["sections"\]\)$/m.test(readFileSync("scripts/pdp-templates.py", "utf8"))) fails.push("scripts/pdp-templates.py must run both_units() on every page, last");
if (fails.length) { console.error(`\n[units] ${fails.length} figure(s) in one unit only, or the two do not agree:\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-units.mjs)`); process.exit(1); }
console.log(`units: ${count} figures, every size and weight in both systems, inches and pounds first`);
