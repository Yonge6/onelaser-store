/* Every link to a page of the store (/pages/…) leads to a page that is there. On 12-26 the team replaced "Submit a ticket" by a
   page with another address and took the old one away: 26 links of the redesign led to "page not found" until 12-29.
   scripts/fixtures/store-pages.json lists the store's published pages and the addresses that moved. When the team adds, renames
   or takes away a page: read the list again in the admin (Content > Pages, and Navigation > URL redirects) and run this.
   Fix: "is not a page of the store" → link to the page that took its place; "moved to" → use the new address itself.
   Scripts are read by their syntax (strings and templates only), templates as data, Liquid without its comments. */
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
const { parse } = createRequire(import.meta.url)("@babel/parser");
const { pages, moved } = JSON.parse(readFileSync("scripts/fixtures/store-pages.json", "utf8"));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));

/** The texts of a file a link can stand in. */
const strings = (o) => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(strings) : []);
const ofScript = (code) => {
  const out = [];
  const visit = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(visit);
    if (n.type === "StringLiteral" || n.type === "JSXText") out.push(n.value);
    if (n.type === "TemplateLiteral") out.push(n.quasis.map((q) => q.value.cooked ?? q.value.raw).join("\u0000")); // \0: where a value goes in
    for (const k in n) if (!/^(loc|start|end|extra|leadingComments|trailingComments|innerComments|comments|tokens)$/.test(k)) visit(n[k]);
  };
  visit(parse(code, { sourceType: "unambiguous", plugins: ["jsx"], errorRecovery: true }).program);
  return out;
};
const ofLiquid = (t) => [t
  .replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g, "").replace(/\{%-?\s*#[\s\S]*?%\}/g, "").replace(/<!--[\s\S]*?-->/g, "")
  .replace(/(^|[\s;{}(,])\/\*[\s\S]*?\*\//g, "$1").replace(/(^|[\s;{}])\/\/ .*$/gm, "$1")];
export const texts = (file, t) => (file.endsWith(".json") ? strings(JSON.parse(t.replace(/^\s*\/\*[\s\S]*?\*\//, ""))) : file.endsWith(".liquid") ? ofLiquid(t) : ofScript(t));

/** The page names a text links to: "/pages/x" after nothing, the store's own name, or a value ({{ shop.url }}, ${SITE}). */
export const pageLinks = (text) => [...text.matchAll(/(?<!\.)(?:https?:)?(?:\/\/([\w.-]+))?\/pages\/([^\s"'`<>?#&()[\]|,;\\/]*)/g)]
  .filter((m) => !m[1] || /^(www\.)?1laser\.com$/i.test(m[1]))
  .map((m) => m[2].replace(/[.:]+$/, "")).filter((h) => h && !/^[\u0000${*]/.test(h));
const shopify = (text) => [...text.matchAll(/shopify:\/\/pages\/([^\s"'<>?#\\]+)/g)].map((m) => m[1]);
/* Not links: the page of the free samples, which the team opens and closes (its words are ready for the day it is open); a
   subtitle listed by address. */
const LISTED = { "src/shopify/pagetext.js": ["sample-testing"], "shopify-theme/snippets/ol-shipping-policy.liquid": ["pre-order-backorder-policy"] };
export const wrong = (file, t) => [...new Set(texts(file, t).flatMap((s) => [...pageLinks(s), ...shopify(s)]))]
  .flatMap((h) => (LISTED[file]?.includes(h) ? [] : moved[h] ? [`/pages/${h} moved to ${moved[h]}`] : pages.includes(h) ? [] : [`/pages/${h} is not a page of the store`]));

const fails = [];
// the check itself: what it must see and what it must leave alone (the last six: gpt-review 12-29)
const L = "x.liquid", J = "x.js";
for (const [f, text, want] of [[L, '<a href="/pages/after-sales-service">', 1], [J, "f(`${SITE}/pages/faq`)", 1], [L, '<a href="https://www.1laser.com/pages/refund-policy">', 1], ["x.json", '{"a":{"url":"shopify://pages/customer-feedback"}}', 1],
  ["x.json", '{"a":"<a href=\\"/pages/submit-a-ticket\\">"}', 0], [J, 'f("/pages/" + handle, `/pages/${handle}`, "https://lightburnsoftware.com/pages/download-trial")', 0],
  [L, '{% comment %} /policies/* {% endcomment %}<a href="/pages/after-sales-service">{{ x | replace: "*/", "" }}', 1], [L, '<a href="/pages/contact-us_old">', 1], [L, '<a href="{{ shop.url }}/pages/after-sales-service">', 1],
  [J, "// the old /pages/after-sales-service\n/* /pages/faq */ f(1)", 0], [L, "<script>\n  // was /pages/after-sales-service\n</script>", 0], [J, 'import A from "./pages/Home.jsx"', 0], [J, 'f("/policies/*", "/pages/after-sales-service", /x*/)', 1]])
  if (wrong(f, text).length !== want) fails.push(`this check reads ${text} wrongly: ${JSON.stringify(wrong(f, text))}`);
const files = [...walk("src"), ...walk("shopify-theme").filter((f) => !/\/assets\//.test(f)), ...walk("theme-patches").filter((f) => !/\/before\//.test(f)), ...walk("checkout-app/extensions").filter((f) => !/node_modules|\/dist\//.test(f)), ...walk("public/wiki-data")]
  .filter((f) => /\.(jsx?|liquid|json)$/.test(f));
for (const f of files) { try { for (const w of wrong(f, readFileSync(f, "utf8"))) fails.push(`${f}: ${w}`); } catch (e) { fails.push(`${f} could not be read: ${e.message}`); } }
if (fails.length) { console.error(`\n[store links] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-store-links.mjs for the fix)`); process.exit(1); }
console.log(`store links: ${files.length} files, every /pages/ address is one of the store's ${pages.length} published pages`);
