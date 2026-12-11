// Fails the build when a page, the cart drawer or a team template we keep a copy of gives processing or delivery days
// that differ from the live Shipping Policy. The days live in one place, SHIP_DAYS in src/data/shipping.js (2–4 business
// days to process, 3–12 to deliver, read 2026-12-11). Caught after the drawer, the cart and the finder kept saying
// 3–5 / 3–14 when the policy had changed.
// Fix: take the days from SHIP_DAYS (tf(…, SHIP_VARS) in pages, drawer.process in the drawer) or, in a team template,
// type the policy's own numbers. When the policy itself changes, change SHIP_DAYS and the team templates listed here.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { SHIP_DAYS } from "../src/data/shipping.js";
import { PROCESS, DELIVER } from "../checkout-app/extensions/after-order/src/content.js";

// Sources always; with --out also the theme files scripts/shopify-theme.mjs writes (npm run theme checks them after writing).
const ROOTS = ["src", "scripts/cart-drawer-snippets.mjs", "theme-patches"];
if (process.argv.includes("--out")) ROOTS.push("shopify-theme/sections", "shopify-theme/snippets", "shopify-theme/templates");
// Copies of other people's text, word for word: they say what the policy said when they were read, not what we promise.
const SKIP = [/src\/data\/policies\.json$/, /src\/data\/catalog\.json$/, /\.(webp|png|jpg|mp4)$/];
const ok = new Set([SHIP_DAYS.process.join("-"), SHIP_DAYS.deliver.join("-")]);

const files = [];
const walk = (p) => {
  if (SKIP.some((r) => r.test(p))) return;
  if (statSync(p).isDirectory()) return readdirSync(p).forEach((n) => walk(join(p, n)));
  if (/\.(js|jsx|mjs|json|liquid)$/.test(p)) files.push(p);
};
ROOTS.forEach(walk);

const bad = [];
// the thank-you page (checkout-app) keeps its own copy of the days, since an extension can't import the site's code
if (PROCESS.join("-") !== SHIP_DAYS.process.join("-") || DELIVER.join("-") !== SHIP_DAYS.deliver.join("-"))
  bad.push(`checkout-app/extensions/after-order/src/content.js  PROCESS ${PROCESS.join("–")} / DELIVER ${DELIVER.join("–")}`);
for (const f of files) {
  const text = readFileSync(f, "utf8");
  // "3–5 business days", "3-5 business days", "3 to 5 business days", "3 à 5 jours ouvrés", "3〜5営業日", "3–5 Werktagen"
  const re = /(\d+)\s*(?:–|-|〜|~| to | à | a | bis )\s*(\d+)\s*(?:business days|jours ouvrés|días hábiles|Werktage|営業日|个工作日|個工作日)/g;
  for (const m of text.matchAll(re)) {
    if (ok.has(`${m[1]}-${m[2]}`)) continue;
    const line = text.slice(0, m.index).split("\n").length;
    bad.push(`${f}:${line}  "${m[0]}"`);
  }
}
if (bad.length) {
  console.error(`Shipping days that differ from the Shipping Policy (${SHIP_DAYS.process.join("–")} to process, ${SHIP_DAYS.deliver.join("–")} to deliver):\n  ${bad.join("\n  ")}\nTake the days from SHIP_DAYS in src/data/shipping.js, or fix the team template's text.`);
  process.exit(1);
}
console.log(`shipping days: ${files.length} files match the policy (${SHIP_DAYS.process.join("–")} / ${SHIP_DAYS.deliver.join("–")} business days)`);
