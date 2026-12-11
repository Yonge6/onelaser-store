// A product page of the old theme with its own word list (src/shopify/pagetext.js, XRF Gen2) must be complete in every
// language of the language switch: each English piece in src/locales/pages/<page>/keys.json has a translation in
// <code>.json for zh, ja, es, fr and de, with the same number gaps ({0}, {1}…), and nothing else. Also, every page in
// PAGES (src/shopify/pagetext.js) has a folder and every folder is in PAGES.
// Fix: add the missing translation to src/locales/pages/<page>/<code>.json (keep each {n} exactly once), or take out a
// key the page no longer shows from keys.json and from every <code>.json.
import fs from "fs";
const root = new URL("../src/locales/pages/", import.meta.url);
const LANGS = ["zh", "ja", "es", "fr", "de"];
const bad = [];
const src = fs.readFileSync(new URL("../src/shopify/pagetext.js", import.meta.url), "utf8");
const listed = [...(src.match(/export const PAGES = \{([^}]*)\}/)?.[1] || "").matchAll(/:\s*"([\w-]+)"/g)].map((m) => m[1]);
const dirs = fs.readdirSync(root).filter((d) => fs.statSync(new URL(d, root)).isDirectory());
for (const d of dirs) if (!listed.includes(d)) bad.push(`src/locales/pages/${d} is not in PAGES (src/shopify/pagetext.js)`);
for (const p of listed) if (!dirs.includes(p)) bad.push(`PAGES has "${p}" but src/locales/pages/${p}/ does not exist`);
const gaps = (s) => (s.match(/\{\d+\}/g) || []).sort().join("");
let total = 0;
for (const page of dirs) {
  const keys = JSON.parse(fs.readFileSync(new URL(`${page}/keys.json`, root), "utf8"));
  total += keys.length;
  if (new Set(keys).size !== keys.length) bad.push(`${page}/keys.json lists a piece twice`);
  for (const code of LANGS) {
    const file = new URL(`${page}/${code}.json`, root);
    if (!fs.existsSync(file)) { bad.push(`src/locales/pages/${page}/${code}.json is missing`); continue; }
    const words = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const k of keys) {
      const v = words[k];
      if (typeof v !== "string" || !v.trim()) bad.push(`${page}/${code}.json: no translation for "${k.slice(0, 70)}"`);
      else if (gaps(v) !== gaps(k)) bad.push(`${page}/${code}.json: "${k.slice(0, 50)}" must keep the gaps ${gaps(k) || "(none)"}, has ${gaps(v) || "(none)"}`);
    }
    const extra = Object.keys(words).filter((k) => !keys.includes(k));
    if (extra.length) bad.push(`${page}/${code}.json has ${extra.length} pieces not in keys.json (first: "${extra[0].slice(0, 60)}")`);
  }
}
if (bad.length) { console.error(`page text:\n  - ${bad.slice(0, 30).join("\n  - ")}${bad.length > 30 ? `\n  … ${bad.length - 30} more` : ""}`); process.exit(1); }
console.log(`page text: ${dirs.length} page(s), ${total} pieces, complete in ${LANGS.length} languages`);
