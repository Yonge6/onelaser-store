// Fails the build when a link that only opens a page is labelled as if it bought something.
// The team asked (finder result card, then every such place): a button that leads to the product page says "Learn more",
// not "Buy now" / "Buy it now" / "Shop now" / "Order now". Only a control that really adds to the cart or goes to checkout
// may use buying words, and those are <button>s or AddButton, not <Link>/<a>.
// Fix: label the link t("Learn more"), or make it a real add-to-cart / checkout control.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== "locales") walk(p); } else if (/\.(jsx|js)$/.test(e.name)) files.push(p); } };
walk(root);
const BUY = /t\(\s*["'](Buy now|Buy it now|Shop now|Order now)["']\s*\)/;
// a <Link …> or <a …> element whose text is one of the buying labels (same element, no nested tags of its own)
const LINK = /<(Link|a)\b[^>]*>\s*\{t\(\s*["'](?:Buy now|Buy it now|Shop now|Order now)["']\s*\)\}\s*<\/\1>/g;
const bad = [];
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  if (!BUY.test(s)) continue;
  for (const m of s.matchAll(LINK)) if (!/checkout|\/cart\b/.test(m[0])) bad.push(`${path.relative(path.dirname(root), f)}:${s.slice(0, m.index).split("\n").length}  ${m[0].slice(0, 90)}`);
}
if (bad.length) { console.error("[link labels] A link to a page must say \"Learn more\", not a buying word:\n  " + bad.join("\n  ")); process.exit(1); }
console.log("link labels: no page link is labelled as a purchase.");
