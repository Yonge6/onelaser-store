/* One way of writing sizes and weights, wherever a machine's or an accessory's figures are listed (the user, 2027-01-01: "你都看下统一标准
   毫米和英寸 还有重量等"): inches and pounds first, millimetres and kilograms in brackets right after, and the two say the same.
     "59.1 × 45.1 × 40.7 in (1,500 × 1,145 × 1,035 mm)", "628 lb (285 kg)", "Up to 8.5 in (216 mm) with Riser Base"
   Looked at: "Compare models" and the versions (src/data/compare.js), the refurbished machines (refurb.js), the accessories
   (supplies.js), the machines' key facts (data-source/machine-specs.json) and the spec list of every machine page (theme-patches/product.*.json).
   Left in one unit, as the trade names them: speed (mm/s), the laser's spot, accuracy, wavelength, lenses and mirrors, hoses and
   fittings, tools, the name of the 5-in screen (ONE below). Not looked at: the XT's page (the user: leave it) and figures still owed (x).
   Fix: give both figures; the metric one from the user manual where there is one. Buy pages: UNIT_PAIRS in scripts/pdp-templates.py. */
import { readFileSync, readdirSync } from "node:fs";
import { SPECS, VERSIONS } from "../src/data/compare.js";
import { REFURB_MODELS } from "../src/data/refurb.js";
import { ACCESSORIES, ROTARY_SPECS } from "../src/data/supplies.js";

const ONE = /\blens|mirror|focal|spot|dot\b|precision|accuracy|speed|positioning|wavelength|aperture|fittings|^hose|^tools|thread|outer diameter|engraving detail|^bracket|^good for/i; // "40 oz tumblers" names the cup
const N = "(?:\\d{1,3}(?:,\\d{3})+|\\d{1,3})(?:\\.\\d+)?", LIST = `${N}(?:(?: × |–)${N})*`;
const PAIR = new RegExp(`(?<![\\d.,/])(${LIST}) (in|lb) \\((${LIST}) (mm|kg)\\)`, "g");
// what may not stand right before a figure that was read: another figure, with or without a sign between ("24 X 12 in", "1/8 in", "24 by 12 in")
const CUT = /\d\s*(?:[^\s\p{L}\d·;()]|[xX]|by|to)?\s*$/u;
const LEFT = /\d[ -]?(?:in|inch(?:es)?|lbs?|pounds?|oz|ounces?|ft|feet|foot|yd|yards?|mm|cm|m|kgs?|g|grams?|kilos?|kilograms?|(?:milli|centi)?met(?:er|re)s?)\b(?!\/)|\d ?(?:[″"”]|'')/;
const nums = (s) => s.split(/ × |–/).map((x) => Number(x.replace(/,/g, ""))), signs = (s) => (s.match(/ × |–/g) || []).join("");
/** Half of the last place a figure is given to: 59.1 → 0.05, 58 → 0.5. */
const half = (s) => s.split(/ × |–/).map((x) => 0.5 / 10 ** (x.split(".")[1] || "").length);
/** What is wrong with one listed figure, or "". part: an optical part, whose own diameter the trade gives in mm. */
export function wrong(label, text, part = false) {
  if (ONE.test(label) || (part && /^(Diameter|Material)$/.test(label))) return "";
  let value = text.replace(/\s+/g, " ").replace(/(?<![\w.])x{2,}[\dx.]*(?: × [\dx.]+)*(?: ?(?:in|lb|mm|kg)\b)?/g, "·") // a figure still owed: only that figure is left out
    .replace(/\d[\d.]* mm (?=(?:laser )?(?:spot|dot)\b)/g, "");
  if (/^(?:control panel|controller)$/i.test(label)) value = value.replace(/\b\d+(?:\.\d+)?-in(?:ch)?(?= (?:touch)?screen)/g, ""); // the screen's own name
  value = value.replace(/\b4-inch(?= exhaust hose)/g, ""); // the size such hoses are sold in
  for (const m of value.matchAll(PAIR)) {
    const [all, us, unit, si, metric] = m;
    if (CUT.test(value.slice(0, m.index))) return `"${value.slice(Math.max(0, m.index - 8), m.index)}${all}": a figure before it was not read, write sizes as "24 × 12 in"`;
    if ((unit === "in") !== (metric === "mm")) return `"${all}" pairs ${unit} with ${metric}`;
    if (signs(us) !== signs(si)) return `"${all}": the two do not give the same measures`;
    const a = nums(us), b = nums(si), k = unit === "in" ? 25.4 : 0.45359237, ha = half(us), hb = half(si);
    // both are rounded to what is shown, a big size in mm to the nearest 10 (Cobra, shipping boxes); never more than 3% apart
    const off = a.findIndex((x, i) => { const d = Math.abs(x * k - b[i]); return d > ha[i] * k + (unit === "in" && b[i] >= 400 && b[i] % 10 === 0 ? 5 : hb[i]) + 1e-9 || d > 0.03 * b[i]; });
    if (off >= 0) return `"${all}": ${a[off]} ${unit} is ${(a[off] * k).toFixed(2)} ${metric}, not ${b[off]}`;
  }
  const rest = value.replace(PAIR, "·"), at = rest.search(LEFT);
  return at < 0 ? "" : `"${rest.slice(Math.max(0, at - 14), at + 10).trim()}" has no partner in the other unit, or is not written as "24 × 12 in (610 × 305 mm)"`;
}
for (const [l, v, ok] of [["Size", "59.1 × 45.1 × 40.7 in", 0], ["Size", "59.1 × 45.1 × 40.7 in (1,500 × 1,145 × 1,035 mm)", 1], ["Size", "59.1 × 45.1 × 40.7 in (1,500 × 1,445 × 1,035 mm)", 0], ["Size", "42.7 × 28.5 in (1085 × 725 mm)", 0], ["Size", "43.2x28.5x10.5''", 0],
  ["Weight", "127 lb", 0], ["Weight", "127\u00a0lb", 0], ["Weight", "127\u00a0lb (58\u00a0kg)", 1], ["Weight", "285 kg", 0], ["Weight", "1,000 g", 0], ["Weight", "12 pounds", 0], ["Weight", "1,050 lb (480 kg)", 0], ["Weight", "1,058 lb (480 kg)", 1], ["Width", "2 ft", 0], ["Weight", "628 lb (285 kg)", 1], ["Weight", "628 lb (385 kg)", 0], ["Weight", "180 oz", 0], ["Weight", "1.0 lb (1.0 kg)", 0], ["Weight", "8.3 lb (3.76 kg)", 1], ["Smallest letter", "0.04 × 0.04 in (1 × 1 mm)", 1], ["Smallest letter", "0.04 × 0.04 in (2 × 2 mm)", 0],
  ["Shipping box", "71 × 48 × 45 in (1,800 × 1,220 × 1,140 mm) · 805 lb", 0], ["Shipping box", "71 × 48 × 45 in (1,800 × 1,220 × 1,140 mm) · 805 lb (365 kg)", 1], ["Length", "1450 mm", 0], ["Largest piece", "Up to 11.5″ across", 0], ["Work area", "24x12 in (305 mm)", 0], ["Work area", "24 x 12 in (305 mm)", 0], ["Work area", "24 X 12 in (305 mm)", 0], ["Work area", "24  ×  12 in (305 mm)", 0], ["Work area", "24 by 12 in (305 mm)", 0], ["Size", "1,500.5 mm", 0], ["Shipping box", "xx × xx × xx in · 805 lb (385 kg)", 0], ["Shipping box", "xx × xx × xx in · 805 lb (365 kg)", 1], ["Net weight", "xx lb", 1], ["Work area", "24 × 12 in (305 mm)", 0],
  ["Work area", "24 × 12 in (610–305 mm)", 0], ["Thickness", "1/8 in (203 mm)", 0], ["Diameter", "3.15 in (8,0 mm)", 0], ["Work area", "6 in (152 kg)", 0], ["Work area", "Ø 16–230 mm cylinders", 0], ["Work area", "Ø 0.62–9.05 in (16–230 mm) cylinders", 1], ["Size", "8-in (400 mm)", 0], ["Control panel", "5-in touchscreen + keypad", 1],
  ["Control panel", "5-in touchscreen, 12 in wide", 0], ["Key capability", "Ø 89–230 mm autofocus range", 0], ["Key capability", "Air-cooled RF · 0.07 mm laser spot", 1], ["Laser spot", "0.07 mm", 1], ["Max engraving speed", "1,200 mm/s", 1], ["Machine size", "xx × xx × xx in", 1], ["Power", "110–240V · 673 W", 1], ["Machine size", "Some builds are 74.8 in long", 0]])
  if (!wrong(l, v) !== !!ok) { console.error(`check-units.mjs reads "${l}: ${v}" wrong: ${wrong(l, v) || "nothing found"}`); process.exit(1); }

const fails = []; let count = 0;
const look = (where, label, value, part) => { if (typeof value !== "string" || !value) return; count++; const w = wrong(label || "", value.replace(/<[^>]+>/g, ""), part); if (w) fails.push(`${where} "${label}": ${w}`); };
for (const [h, s] of Object.entries(SPECS)) for (const [k, v] of Object.entries(s)) look(`compare.js ${h}`, k, v);
for (const [h, x] of Object.entries(VERSIONS)) for (const v of x.list) for (const [k, y] of v.facts) look(`compare.js ${h} ${v.key}`, k, y);
for (const [h, m] of Object.entries(REFURB_MODELS)) for (const [k, v] of Object.entries(m.specs)) look(`refurb.js ${h}`, k, v);
for (const [h, a] of Object.entries(ACCESSORIES)) for (const [k, v] of [...(a.specs || []), ...Object.values(a.version || {}).flat()]) look(`supplies.js ${h}`, k, v, /lens|beam/.test(h));
for (const [k, v] of ROTARY_SPECS) look("supplies.js ROTARY_SPECS", k, v);
for (const m of JSON.parse(readFileSync("data-source/machine-specs.json", "utf8"))) { look(`machine-specs.json ${m.handle}`, "Work area", m.workArea); look(`machine-specs.json ${m.handle}`, "Key capability", m.keyCapability); }
const pages = readdirSync("theme-patches").filter((f) => /^product\..*\.json$/.test(f) && !/xt-model/.test(f));
if (pages.length < 13) fails.push(`theme-patches holds ${pages.length} machine pages, 13 expected`);
for (const f of pages) {
  const { sections } = JSON.parse(readFileSync(`theme-patches/${f}`, "utf8").replace(/^\s*\/\*[\s\S]*?\*\//, "")); let rows = 0;
  for (const s of Object.values(sections)) if (s.type === "Product-specs-accordion" && !s.disabled) for (const b of Object.values(s.blocks)) {
    if (b.type !== "row" || b.disabled) continue;
    rows++; look(f, b.settings.label, b.settings.value); look(f, b.settings.label, b.settings.value_note);
  }
  if (rows < 15) fails.push(`${f}: only ${rows} rows of figures found`);
}
if (fails.length) { console.error(`\n[units] ${fails.length} figure(s) in one unit only, or the two do not agree:\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-units.mjs)`); process.exit(1); }
console.log(`units: ${count} figures, every size and weight in both systems, inches and pounds first`);
