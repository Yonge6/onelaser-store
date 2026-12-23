/* Grey words are readable: 4.5 to 1 on the page's own light grey (#f5f5f7), the least the accessibility rules ask for.
   12-22: some twenty nearly equal greys had grown over the site, most of them too pale (prices, notes, step names).
   One grey for secondary words: var(--muted). Not measured: words on dark areas, switched-off buttons, plain icons. */
import { readFileSync, readdirSync } from "node:fs";
const DARK = /\.dark\b|^\.is-|^\.ai-|^\.lead-|\.cs-pro(gress|of)|\.tdlg-|^\.footer-|\.fi-calc-pick|\.fr-(pick|fine|know|up)\b|\.cs-meta|#appointo-modal|\.rf-hero|\.ip-answers|\.kb-body pre|\.os26-hl-film/; // their ground is black or nearly
const OFF = /:disabled|\[aria-disabled|\.off\b|::(after|before|placeholder)|\bsvg$|-ico\b|\.os26-pdp-go$|\.ai-nudge-x|-(stars|links) i\b/; // and stars, separators
const light = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join("") : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return { L: 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b), grey: Math.max(r, g, b) - Math.min(r, g, b) < 0.08 };
};
const ground = light("#f5f5f7").L + 0.05;
const files = ["src", "src/shopify"].flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".css")).map((f) => `${d}/${f}`));
const fails = [];
// the grey everything points to, where it is set and where a file repeats it for pages that do not set it
const muted = files.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/(?:--muted:\s*|var\(--muted,\s*)(#[0-9a-f]{3,6})\b/gi)].map((m) => [f, m[1]]));
if (!muted.length) fails.push("check-greys: --muted is not set anywhere");
for (const [f, c] of muted) if (ground / (light(c).L + 0.05) < 4.5) fails.push(`${f}: --muted is ${c}, too pale to read on a light page`);
for (const file of files) {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  for (const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) for (const c of m[2].matchAll(/(?<![-\w])color:\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\b/gi)) {
    const { L, grey } = light(c[1]), ratio = ground / (L + 0.05);
    if (!grey || ratio >= 4.5 || ratio < 1) continue; // whiter than the page itself: words on dark ground or on a button
    for (const sel of m[1].split(/,(?![^(]*\))/).map((s) => s.trim().replace(/\s+/g, " "))) if (!DARK.test(sel) && !OFF.test(sel))
      fails.push(`${file}:${css.slice(0, m.index + m[1].length).split("\n").length} ${sel}: ${c[1]} is too pale to read on a light page (${ratio.toFixed(1)} to 1): use var(--muted)`);
  }
}
/* One red for labels, prices and marks on dark cards (the user, 12-23: "这个颜色都换成品牌红"): no pale orange beside it. On the red band of .cs-fin red could not be read. */
for (const file of files) for (const m of readFileSync(file, "utf8").matchAll(/([^{}]*)\{([^{}]*)\}/g)) for (const c of m[2].matchAll(/(?<![-\w])(?:color|background|outline):[^;]*?(#ffb48f|#ffb19f|#ff8a6e|#ff8a5c|#ffd3bf)\b/gi))
  if (!/\.cs-fin|gradient/.test(m[1] + c[0])) fails.push(`${file}: ${m[1].trim().split("\n").pop()}: ${c[1]} is a pale orange: use var(--brand)`);
if (fails.length) { console.error(fails.join("\n")); process.exit(1); }
console.log("check-greys: every grey word on a light page is readable");
