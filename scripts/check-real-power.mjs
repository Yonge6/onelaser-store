// The real power calculator (src/components/RealPower.jsx) must give the team's own figures (2026-12-10):
// 38 W rated → 33.4–34.2 W at the work surface → 47.3–56.4 W glass-tube equivalent. Fails the build when the
// formula drifts. Fix: REAL_SHARE (0.88–0.90) and GLASS_FACTOR (1.40–1.67, applied to the middle value rounded to 0.1 W).
import fs from "fs";
import esbuild from "esbuild";
const src = fs.readFileSync(new URL("../src/components/RealPower.jsx", import.meta.url), "utf8");
const body = src.slice(src.indexOf("export const REAL_SHARE"), src.indexOf("const w = "));
const { code } = esbuild.transformSync(body, { loader: "js", format: "esm" });
const mod = await import(`data:text/javascript,${encodeURIComponent(code)}`);
const cases = [[38, [33.4, 34.2], [47.3, 56.4]], [70, [61.6, 63], [87.2, 104]]];
const bad = [];
for (const [rated, real, glass] of cases) {
  const r = mod.realPower(rated);
  if (JSON.stringify(r.real) !== JSON.stringify(real) || JSON.stringify(r.glass) !== JSON.stringify(glass)) bad.push(`${rated} W gives ${r.real.join("–")} W / ${r.glass.join("–")} W, expected ${real.join("–")} W / ${glass.join("–")} W`);
}
if (/\b1\.40?\s*[–-]\s*1\.67\b|×\s*1\.(?:4|67)\b/.test(fs.readFileSync(new URL("../src/data/xrfGen2.js", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""))) bad.push("src/data/xrfGen2.js shows the 1.40–1.67 glass factor; the team does not want it on the page");
if (bad.length) { console.error(`real power calculator:\n  - ${bad.join("\n  - ")}`); process.exit(1); }
console.log("real power calculator: 38 W → 33.4–34.2 W → 47.3–56.4 W");
