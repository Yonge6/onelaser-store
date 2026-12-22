/* One type scale for every page (docs/ui-spec.md, sizes in src/typeScale.js): a font size outside it, a weight
   other than 400/500/600/700, or a font other than the store's (Poppins via var(--font) / inherit) fails the build.
   Fix: pick the nearest step of the scale (node scripts/type-scale.mjs --apply <file> does it for a whole file). */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { SIZES, WEIGHTS, EXEMPT, nearest } from "./type-scale.mjs";

const fails = [];
const HEAVY = new Set([".ob-head h1", ".ob-row-head h2, .ob-mats h2", ".ob-help h2, .ob-news h2", ".os26-pdp .product__title h1", ".rf-head h1", ".rf-none h2", ".rf-facts h2", ".rf-buy h1", ".hero-copy h1", ".module h2", ".pdp-overview h2", ".pdp-glance h2", ".ls-head h2", ".pdp-section > h2", ".is h2", ".iw > h2", ".ik-done h1", ".fr-copy h2", ".lead-body h2", ".wk-hero h1", ".wk-h1", ".wk-h2"]), heavySeen = new Set(); // still 700: old previews, the blog and the Help Center drafts. Only ever fewer.
// every stylesheet the pages load (src/**/*.css), not a list that a new file can slip past
const walk = (d) => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : [p]; });
const css = Object.fromEntries(walk("src").filter((f) => f.endsWith(".css")).map((f) => [f, readFileSync(f, "utf8")]));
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
    for (const [, w] of m[2].matchAll(/font-weight:\s*([^;]+)/g)) {
      const n = w.trim().replace(/\s*!important$/, "");
      if (/^\d+$/.test(n) && !WEIGHTS.includes(Number(n))) fails.push(`${at}: font-weight ${w.trim()} (use ${WEIGHTS.join(", ")})`);
    }
    // a page's heading (h1, h2, .xx-h2 of 24 px and more) is 600, as on the home page (12-21: half the pages had 700)
    if (/(^|[\s>.-])h[12]$/.test(sel) && /font-weight:\s*700/.test(m[2]) && Number(m[2].match(/font-size:\s*(\d+)/)?.[1]) >= 24) {
      if (HEAVY.has(sel)) heavySeen.add(sel); else fails.push(`${at}: a page's heading is font-weight 600, not 700`);
    }
    // the shorthand "font: 500 14px/20px Poppins" carries a size, a weight and a font too
    for (const [, f] of m[2].matchAll(/(?:^|[;\s])font:\s*([^;]+)/g)) {
      const v = f.trim().replace(/\s*!important$/, "");
      if (/^(inherit|initial|unset)$/.test(v)) continue;
      const size = v.match(/(?:^|\s)([\d.]+)px(?:\/|\s|$)/);
      if (!size || !SIZES[Number(size[1])]) fails.push(`${at}: font ${v} (size not on the scale${size ? `: use ${nearest(Number(size[1]))}px` : ""})`);
      const w = v.match(/^(\d{3})\s/);
      if (w && !WEIGHTS.includes(Number(w[1]))) fails.push(`${at}: font ${v} (weight: use ${WEIGHTS.join(", ")})`);
      if (!/poppins|inherit|var\(--font\)/i.test(v)) fails.push(`${at}: font ${v} (the store has one font: Poppins)`);
    }
    for (const [, f] of m[2].matchAll(/font-family:\s*([^;]+)/g)) if (!/^(inherit|var\(--font\))$|^"Poppins"/.test(f.trim())) fails.push(`${at}: font-family ${f.trim()} (the store has one font: Poppins)`);
  }
}
for (const f of walk("src").filter((f) => /\.jsx?$/.test(f))) readFileSync(f, "utf8").split("\n").forEach((l, i) => {
  for (const [, n] of l.matchAll(/fontSize:\s*["'`]?(\d+)/g)) if (!SIZES[Number(n)]) fails.push(`${f}:${i + 1}: fontSize ${n} is not on the scale: use ${nearest(Number(n))}`);
  for (const [, n] of l.matchAll(/font-size:\s*(\d+)px/g)) if (!SIZES[Number(n)]) fails.push(`${f}:${i + 1}: font-size ${n}px is not on the scale: use ${nearest(Number(n))}px`);
});
for (const h of HEAVY) if (!heavySeen.has(h)) fails.push(`"${h}" is not 700 any more: take it off HEAVY (scripts/check-type-scale.mjs)`);
if (fails.length) { console.error(`Type scale (docs/ui-spec.md):\n  ${fails.slice(0, 40).join("\n  ")}${fails.length > 40 ? `\n  … ${fails.length - 40} more` : ""}`); process.exit(1); }
console.log(`type scale: every text size is one of ${Object.keys(SIZES).length} steps`);
