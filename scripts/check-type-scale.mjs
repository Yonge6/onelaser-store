/* One type scale for every page (docs/ui-spec.md, sizes in src/typeScale.js): a font size outside it, a weight
   other than 400/500/600/700, or a font other than the store's (Poppins via var(--font) / inherit) fails the build.
   Fix: pick the nearest step of the scale (node scripts/type-scale.mjs --apply <file> does it for a whole file). */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { SIZES, WEIGHTS, EXEMPT, nearest } from "./type-scale.mjs";

const fails = [];
const css = { "src/styles.css": readFileSync("src/styles.css", "utf8"), "src/shopify/shop.css": readFileSync("src/shopify/shop.css", "utf8") };
for (const [file, text] of Object.entries(css)) {
  const lineOf = (i) => text.slice(0, i).split("\n").length;
  for (const m of text.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().split("\n").pop().trim();
    if (EXEMPT.some((e) => sel.includes(e))) continue;
    const at = `${file}:${lineOf(m.index + m[1].length)} ${sel.slice(0, 60)}`;
    for (const [, v] of m[2].matchAll(/font-size:\s*([^;]+)/g)) {
      const px = v.trim().match(/^([\d.]+)px(\s*!important)?$/);
      if (!px || !SIZES[Number(px[1])]) fails.push(`${at}: font-size ${v.trim()} is not on the scale (${Object.keys(SIZES).join(", ")} px)${px ? `: use ${nearest(Number(px[1]))}px` : ""}`);
    }
    for (const [, w] of m[2].matchAll(/font-weight:\s*([^;]+)/g)) if (/^\d+$/.test(w.trim()) && !WEIGHTS.includes(Number(w))) fails.push(`${at}: font-weight ${w.trim()} (use ${WEIGHTS.join(", ")})`);
    for (const [, f] of m[2].matchAll(/font-family:\s*([^;]+)/g)) if (!/^(inherit|var\(--font\))$|^"Poppins"/.test(f.trim())) fails.push(`${at}: font-family ${f.trim()} (the store has one font: Poppins)`);
  }
}
const walk = (d) => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : /\.jsx?$/.test(f) ? [p] : []; });
for (const f of walk("src")) readFileSync(f, "utf8").split("\n").forEach((l, i) => {
  for (const [, n] of l.matchAll(/fontSize:\s*(\d+)/g)) if (!SIZES[Number(n)]) fails.push(`${f}:${i + 1}: fontSize ${n} is not on the scale: use ${nearest(Number(n))}`);
  for (const [, n] of l.matchAll(/font-size:\s*(\d+)px/g)) if (!SIZES[Number(n)]) fails.push(`${f}:${i + 1}: font-size ${n}px is not on the scale: use ${nearest(Number(n))}px`);
});
if (fails.length) { console.error(`Type scale (docs/ui-spec.md):\n  ${fails.slice(0, 40).join("\n  ")}${fails.length > 40 ? `\n  … ${fails.length - 40} more` : ""}`); process.exit(1); }
console.log(`type scale: every text size is one of ${Object.keys(SIZES).length} steps`);
