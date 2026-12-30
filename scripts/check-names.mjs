/* Two mistakes nothing else notices before a visitor does (gpt-review 12-23):
   - a file uses t(…), tf(…), toast(…) or another helper of ours without importing it: the page's script stops there;
   - a rule of the cart drawer's stylesheet whose "only in the drawer" mark sits inside ":not(…)": it then restyles forms outside.
   Run by npm run theme. */
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { pseudoElement } from "./css-selector.mjs";

const fails = [];
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "locales" ? [] : walk(`${d}/${e.name}`)) : /\.jsx?$/.test(e.name) ? [`${d}/${e.name}`] : []));
const need = createRequire(import.meta.url);
const { parse } = need("@babel/parser"), traverse = need("@babel/traverse").default;
/* every name the files of src/ export: used as a free name somewhere else, it was meant to be imported */
const files = walk("src"), trees = new Map(files.map((f) => [f, parse(readFileSync(f, "utf8"), { sourceType: "module", plugins: ["jsx"] })])), ours = new Set();
for (const tree of trees.values()) traverse(tree, { ExportNamedDeclaration(p) { for (const n of Object.keys(p.getOuterBindingIdentifiers?.() || {})) ours.add(n); for (const s of p.node.specifiers) ours.add(s.exported.name); } });
const WEB = new Set(["window", "document", "name", "open", "close", "top", "parent", "self", "origin", "status", "length", "event", "history", "location", "screen", "focus", "stop", "find", "print"]);
for (const [f, tree] of trees) traverse(tree, { Program(p) { for (const [n, node] of Object.entries(p.scope.globals)) if (ours.has(n) && !WEB.has(n)) fails.push(`${f}:${node.loc?.start.line}: "${n}" is used but not imported`); } });
if (!ours.has("t") || !ours.has("toast")) fails.push("scripts/check-names.mjs no longer finds our exports: read it again");

for (const [sel, at] of [["input:not(:placeholder-shown)~label", -1], [".a::before", 2], [".a:hover:after", 8], [".a:is(b::after) c", -1], ["input::placeholder", 5], [".x:first-child", -1], [".x[title='a::b']", -1]]) if (pseudoElement(sel) !== at) fails.push(`scripts/css-selector.mjs: pseudoElement("${sel}") is ${pseudoElement(sel)}, expected ${at}`);
const css = readFileSync("src/shopify/cart-drawer.css", "utf8");
css.split("\n").forEach((l, i) => { if (/:not\([^)]*:is\(cart-drawer/.test(l) || /:is\(cart-drawer, cart-drawer \*\)(?!::?[\w-])[^,{]*[ >+~][^\s,{]/.test(l) || /:is\(cart-drawer, cart-drawer \*\)::?[\w-]+[^,{]*[ >+~][^\s,{]/.test(l)) fails.push(`src/shopify/cart-drawer.css:${i + 1}: the drawer's mark is not on the element the rule is about: run scripts/cart-drawer-css.mjs again`); });
/* XRF's slogan was changed twice on 12-29 (the user): each time it stood in 15 files, the team's pages and five languages.
   SERIES_COPY in src/data/site.js has the slogans; a page that writes one out itself must say the same, never an earlier one. */
{
  const EARLIER = /The New King of Desktop Laser|First and Best All-(\\u2060|\u2060|&#8288;)?In-(\\u2060|\u2060|&#8288;)?One RF Desktop Laser/i;
  for (const [s, old] of [["The First and Best All-In-One RF Desktop Laser", true], ["The First and Best All-\\u2060In-\\u2060One RF Desktop Laser.", true], ["The First and Best All-&#8288;In-&#8288;One RF Desktop Laser", true], ["The New King of Desktop Lasers", true], ["The King of RF Desktop Lasers.", false], ["The First and Best All-In-One Rotary", false]]) if (EARLIER.test(s) !== old) fails.push(`the slogan check reads "${s}" wrongly`);
  const all = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(`${d}/${e.name}`) : /\.(jsx?|json|liquid)$/.test(e.name) ? [`${d}/${e.name}`] : []));
  for (const f of ["src", "theme-patches", "shopify-theme/snippets", "shopify-theme/sections", "shopify-theme/templates"].flatMap(all)) if (!f.includes("/os26-pre-") /* written by the build from these sources */ && EARLIER.test(readFileSync(f, "utf8"))) fails.push(`${f}: an earlier slogan of XRF: use SERIES_COPY.xrf.slogan, "The King of RF Desktop Lasers."`);
}
if (fails.length) { console.error(`names and scopes:\n  ${fails.join("\n  ")}`); process.exit(1); }
console.log(`names and scopes: ${files.length} files import what they use; the drawer's rules stay in the drawer`);
