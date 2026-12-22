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
// The samples lab says how long a tested sample takes to come back: not an order.
const SKIP = [/theme-patches\/pages\/page\.sample-lab\.json$/, /src\/data\/policies\.json$/, /src\/data\/catalog\.json$/, /\.(webp|png|jpg|mp4)$/];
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
    // which of the two it is, from the words just before it: processing (2–4) or delivery (3–12)
    const before = text.slice(Math.max(0, m.index - 90), m.index);
    if (/refunds? (are|is) typically processed within $/i.test(before)) continue; // paying money back, not sending an order
    const last = (re) => Math.max(-1, ...[...before.matchAll(re)].map((x) => x.index));
    const d = last(/deliver|arriv|送达|livr|lleg|ankommen|お届け|transit/gi), p = last(/process|处理|trait|procesa|bearbeit|処理|ship within|ships in/gi);
    const kind = d < 0 && p < 0 ? null : d > p ? "deliver" : "process"; // the nearer word decides
    const got = `${m[1]}-${m[2]}`;
    if (kind ? got === SHIP_DAYS[kind].join("-") : ok.has(got)) continue;
    const line = text.slice(0, m.index).split("\n").length;
    bad.push(`${f}:${line}  "${m[0]}"${kind ? ` (${kind === "process" ? "processing" : "delivery"} days should be ${SHIP_DAYS[kind].join("–")})` : ""}`);
  }
}
if (bad.length) {
  console.error(`Shipping days that differ from the Shipping Policy (${SHIP_DAYS.process.join("–")} to process, ${SHIP_DAYS.deliver.join("–")} to deliver):\n  ${bad.join("\n  ")}\nTake the days from SHIP_DAYS in src/data/shipping.js, or fix the team template's text.`);
  process.exit(1);
}
console.log(`shipping days: ${files.length} files match the policy (${SHIP_DAYS.process.join("–")} / ${SHIP_DAYS.deliver.join("–")} business days)`);
