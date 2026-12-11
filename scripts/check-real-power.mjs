// The real power calculator (shopify-theme/snippets/os26-real-power.liquid, shown on the XRF Gen1 / Gen2 product
// templates) must give the team's own figures (2026-12-10): 38 W rated → 33.4–34.2 W at the work surface → 47.3–56.4 W
// glass-tube equivalent, and must not print the 1.40–1.67 glass factor. Fails the build when either drifts.
// Fix: REAL_SHARE (0.88–0.90) and GLASS_FACTOR (1.40–1.67, applied to the middle value rounded to 0.1 W) in the snippet's
// script; keep the factor out of the snippet's visible text.
import fs from "fs";
const file = "shopify-theme/snippets/os26-real-power.liquid";
const src = fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const bad = [];
const body = src.slice(src.indexOf("var REAL_SHARE"), src.indexOf("var root"));
if (!body.includes("function realPower")) bad.push(`${file}: realPower() not found between "var REAL_SHARE" and "var root"`);
const realPower = new Function(`${body}; return realPower;`)();
const cases = [[38, [33.4, 34.2], [47.3, 56.4]], [70, [61.6, 63], [87.2, 104]], [55, [48.4, 49.5], [68.6, 81.8]]];
for (const [rated, real, glass] of cases) {
  const r = realPower(rated);
  if (JSON.stringify(r.real) !== JSON.stringify(real) || JSON.stringify(r.glass) !== JSON.stringify(glass)) bad.push(`${rated} W gives ${r.real.join("–")} W / ${r.glass.join("–")} W, expected ${real.join("–")} W / ${glass.join("–")} W`);
}
const shown = src.replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g, "").replace(/<script>[\s\S]*?<\/script>/g, "");
if (/1\.40?\s*[–-]\s*1\.67|×\s*1\.(?:4|67)\b|1\.67/.test(shown)) bad.push(`${file} shows the 1.40–1.67 glass factor; the team does not want it on the page`);
if (bad.length) { console.error(`real power calculator:\n  - ${bad.join("\n  - ")}`); process.exit(1); }
console.log("real power calculator: 38 W → 33.4–34.2 W → 47.3–56.4 W");
