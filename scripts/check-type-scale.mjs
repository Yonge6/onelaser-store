/* One type scale for every page (docs/ui-spec.md, sizes in src/typeScale.js): a font size outside it, a weight
   other than 400/500/600/700, or a font other than the store's (Poppins via var(--font) / inherit) fails the build.
   Fix: pick the nearest step of the scale (node scripts/type-scale.mjs --apply <file> does it for a whole file). */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { own, rules, target } from "./css-read.mjs";
import { SIZES, WEIGHTS, EXEMPT, nearest } from "./type-scale.mjs";

const fails = [];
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
/* A page's heading (h1, h2, .xx-h2 of 24 px and more) is 600, as on the home page (12-21: half the pages had 700).
   HEAVY: still 700 (old previews, the blog, the Help Center drafts, the machine pages' own style). Only ever fewer. */
const HEAVY = new Set(JSON.parse(readFileSync("scripts/heading-debt.json", "utf8")));
/* The one heading that is 700: the product's name where it is bought, 32/36, the same on every buy page (scripts/check-buy-pages.mjs). */
const PRODUCT_NAME = ["src/shopify/pdp.css .os26-pdp .product__title h1", "src/styles.css .su .ip-col h1", "src/shopify/refurb.css .rf-buy h1"];
const isHeading = (sel) => {
  const part = target(sel);
  if (part.includes("::")) return false;
  return /^h[12](?![\w-])/.test(part) || /\.(?:[\w-]*-)?h[12](?![\w-])/.test(own(part)) || /:(?:is|where)\([^)]*(?:^|[\s(,>])h[12](?![\w-])/.test(part);
};
const heavy = (text, file) => [...new Set(rules(text, file).filter((r) => isHeading(r.sel) && /^(700|bold)/.test(r.get("font-weight") || "") && Math.max(0, ...(r.get("font-size") || "").match(/\d+(?:\.\d+)?(?=px)/g)?.map(Number) || []) >= 24).map((r) => `${file} ${r.sel}`))];
// the ways past the earlier versions of this check (gpt-review 12-21), and what it must leave alone
for (const [text, n] of [
  ["h2 { font: 700 32px/40px Poppins; }", 1], [".a h1, .b { font-size: 24px; font-weight: 700; }", 1],
  [".a h1, .a h2 { font-weight: 700; } .a h2 { font-size: 24px; }", 1], ["h2 { font-weight: 700; } @media (min-width: 900px) { h2 { font-size: 32px; } }", 1],
  ["h2.title { font-size: 24px; font-weight: 700; }", 1], [".a > h1:first-child, h2[data-x] { font-size: 24px; font-weight: 700; }", 2], [":is(h1, h2) { font-size: 24px; font-weight: 700; }", 1],
  ["h2 { font-size: 32px; font-weight: 600; /* was font-weight: 700 */ }", 0], ["h2 { font-size: 32px; font-weight: 700; } h2 { font-weight: 600; }", 0],
  ["h2 b, h2::before, .x:not(h2) { font-size: 32px; font-weight: 700; }", 0], ["h2 { font-size: 20px; font-weight: 700; }", 0],
]) if (heavy(text, "x").length !== n) fails.push(`scripts/check-type-scale.mjs: the heading check reads "${text}" wrong`);
const now = new Set(Object.entries(css).flatMap(([f, text]) => heavy(text, f)));
for (const h of now) if (!HEAVY.has(h) && !PRODUCT_NAME.includes(h)) fails.push(`${h}: a page's heading is weight 600, not 700`);
for (const h of HEAVY) if (!now.has(h)) fails.push(`"${h}" is not 700 any more: take it off scripts/heading-debt.json`);
if (fails.length) { console.error(`Type scale (docs/ui-spec.md):\n  ${fails.slice(0, 40).join("\n  ")}${fails.length > 40 ? `\n  … ${fails.length - 40} more` : ""}`); process.exit(1); }
console.log(`type scale: every text size is one of ${Object.keys(SIZES).length} steps`);
