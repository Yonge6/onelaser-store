// The product page's own menu (src/pages/Product.jsx, `const sections`) must name every item differently in every
// language: in Chinese and Japanese "Common questions" and "FAQ" both came out as one word, so the menu showed it twice.
// Fix: give the label in src/locales/<lang>.js a wording no other item in that menu has.
import fs from "fs";
const src = fs.readFileSync(new URL("../src/pages/Product.jsx", import.meta.url), "utf8");
const line = src.split("\n").find((l) => l.includes("const sections = ["));
if (!line) { console.error("page menu: `const sections = [` not found in src/pages/Product.jsx; update scripts/check-page-menu.mjs"); process.exit(1); }
const labels = [...line.matchAll(/\["[\w-]+", "([^"]+)"\]/g)].map((m) => m[1]);
const bad = [];
for (const lang of ["zh", "ja", "es", "fr", "de"]) {
  const loc = fs.readFileSync(new URL(`../src/locales/${lang}.js`, import.meta.url), "utf8");
  const seen = new Map();
  for (const l of labels) {
    const m = loc.match(new RegExp(`^  ${JSON.stringify(l).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: ("(?:[^"\\\\]|\\\\.)*")`, "m"));
    const shown = m ? JSON.parse(m[1]) : l;
    if (seen.has(shown)) bad.push(`${lang}: "${seen.get(shown)}" and "${l}" both show as "${shown}"`);
    else seen.set(shown, l);
  }
}
if (bad.length) { console.error(`page menu: two items share a name:\n  - ${bad.join("\n  - ")}\n  Fix: reword one of them in src/locales/<lang>.js.`); process.exit(1); }
console.log(`page menu: ${labels.length} items, all named differently in 5 languages`);
