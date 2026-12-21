/* The store's phone number is written one way everywhere a visitor reads it: (626) 800-4130. Three spellings stood next
   to each other on one page (12-21). Also "U.S.", never "US", in our own sentences. Links (tel:) are not touched.
   Reads the source, the hand-written theme sections and the kept team pages. Run by npm run theme. */
import { readFileSync, readdirSync, statSync } from "node:fs";
const walk = (d) => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : [p]; });
const bad = [];
for (const f of ["src", "shopify-theme/sections", "theme-patches/pages"].flatMap(walk).filter((x) => /\.(jsx?|json|liquid)$/.test(x) && !/wiki|catalog\.json|stories\.json|\/pages\/[^/]+\/(keys|zh|ja|es|fr|de)\.json$/.test(x)))
  readFileSync(f, "utf8").split("\n").forEach((l, i) => {
    for (const m of l.matchAll(/(?<![\d+])\(?626\)?[ .-]*800[ .-]*4130/g)) if (m[0] !== "(626) 800-4130") bad.push(`${f}:${i + 1} "${m[0]}": write (626) 800-4130`);
    if (/["'>][^"'<>]*\bUS (support|engineers?|team|warehouse|company)\b/.test(l)) bad.push(`${f}:${i + 1} "US": write "U.S."`);
  });
/* The team pages' translations are found by the English sentence with its numbers left out: the number's new spelling needs it in the key too. */
for (const f of walk("src/locales/pages/team-pages")) for (const m of readFileSync(f, "utf8").matchAll(/"[^"]*(?:Call |Phone: |call us at )\{(\d)\}-\{\d\}-\{\d\}[^"]*"/g)) bad.push(`${f} ${m[0].slice(0, 60)}: write ({n}) {n}-{n}, or the sentence stays English`);
if (bad.length) { console.error(`phone number and "U.S.": ${bad.length} other spelling(s)\n  ${bad.slice(0, 20).join("\n  ")}`); process.exit(1); }
console.log("phone number: one spelling everywhere");
