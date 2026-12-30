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

/** The texts of a file a link can stand in. \0 stands for a value only known in the browser. */
const strings = (o) => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(strings) : []);
const ofScript = (code) => {
  const out = [], known = {};
  const fold = (n) => { // what an expression says as text, null when it is no text at all
    if (!n) return null;
    if (n.type === "StringLiteral" || n.type === "NumericLiteral") return String(n.value);
    if (n.type === "Identifier") return known[n.name] ?? null;
    if (n.type === "TemplateLiteral") return n.quasis.map((q, i) => (q.value.cooked ?? q.value.raw) + (i < n.expressions.length ? fold(n.expressions[i]) ?? "\0" : "")).join("");
    if (n.type === "BinaryExpression" && n.operator === "+") { const l = fold(n.left), r = fold(n.right); return l === null && r === null ? null : (l ?? "\0") + (r ?? "\0"); }
    return null;
  };
  const visit = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(visit);
    if (n.type === "VariableDeclaration" && n.kind === "const") for (const d of n.declarations) if (d.id.type === "Identifier") { const v = fold(d.init); if (v !== null && !v.includes("\0")) known[d.id.name] = v; }
    if (n.type === "JSXText") out.push(n.value);
    if (n.type !== "Identifier") {
      const v = fold(n);
      if (v !== null) { // the whole text once; its parts are not links of their own, what is inside an unknown part may be
        out.push(v);
        const unknown = (m) => (fold(m) === null ? visit(m) : m.type === "TemplateLiteral" ? m.expressions.forEach(unknown) : m.type === "BinaryExpression" ? (unknown(m.left), unknown(m.right)) : null);
        unknown(n); return;
      }
    }
    for (const k in n) if (!/^(loc|start|end|extra|leadingComments|trailingComments|innerComments|comments|tokens)$/.test(k)) visit(n[k]);
  };
  visit(parse(code, { sourceType: "unambiguous", plugins: ["jsx"], errorRecovery: true }).program);
  return out;
};
/* Only a script has "//" and "/*" comments; in the page's own words they are words. */
const ofLiquid = (t) => {
  const out = [];
  const page = t.replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g, "").replace(/\{%-?\s*#[\s\S]*?%\}/g, "").replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (all, attrs, code) => {
      if (/type=["']?[^"'>]*json/i.test(attrs)) return all;
      const js = code.replace(/\{\{[\s\S]*?\}\}/g, "LQ_VALUE").replace(/\{%[\s\S]*?%\}/g, " ");
      try { out.push(...ofScript(js).map((s) => s.replaceAll("LQ_VALUE", "\0"))); return `<script${attrs}></script>`; } catch { return all; } // Liquid that writes half a statement: read as it is
    });
  return [page, ...out];
};
export const texts = (file, t) => (file.endsWith(".json") ? strings(JSON.parse(t.replace(/^\s*\/\*[\s\S]*?\*\//, ""))) : file.endsWith(".liquid") ? ofLiquid(t) : ofScript(t));

/** The page names a text links to: whole addresses first (only the store's own count, and only when /pages/ starts the path), then "/pages/x". */
const NAME = "([^\\s\"'`<>?#&()[\\]|,;\\\\/\\0]*)(\\0?)", LANG = "(?:\\/[a-z]{2}(?:-[a-z]{2})?)?";
const real = (h, open) => (open && !pages.includes(h) && !moved[h] && pages.some((p) => p.startsWith(h)) ? "" : h); // "/pages/contact-${x}": the rest is not known here
export const pageLinks = (text) => {
  const out = [], take = (path) => { const m = new RegExp(`^${LANG}\\/pages\\/${NAME}`, "i").exec(path); if (m) out.push(real(m[1], m[2])); };
  const rest = text.replace(/shopify:\/\/pages\/([^\s"'<>?#\\]+)/g, (_, h) => { out.push(h); return " "; })
    .replace(/(?:(?:https?:)?\/\/((?:[\w-]+\.)+[\w-]+)|(?<![\w.@/-])((?:www\.)?1laser\.com))(?::\d+)?(\/[^\s"'`<>\\)]*)?/gi, (_, host, bare, path) => { if (/^(www\.)?1laser\.com$/i.test(host || bare)) take(path || ""); return " "; });
  for (const m of rest.matchAll(new RegExp(`(?<![\\w./-])${LANG}\\/pages\\/${NAME}`, "gi"))) out.push(real(m[1], m[2]));
  return out.map((h) => h.replace(/[.:]+$/, "")).filter((h) => h && !/^[${*]/.test(h));
};
/* Not links: the page of the free samples, which the team opens and closes (its words are ready for the day it is open); a
   subtitle listed by address. */
const LISTED = { "src/shopify/pagetext.js": ["sample-testing"], "shopify-theme/snippets/ol-shipping-policy.liquid": ["pre-order-backorder-policy"] };
export const wrong = (file, t) => [...new Set(texts(file, t).flatMap(pageLinks))]
  .flatMap((h) => (LISTED[file]?.includes(h) ? [] : moved[h] ? [`/pages/${h} moved to ${moved[h]}`] : pages.includes(h) ? [] : [`/pages/${h} is not a page of the store`]));

const fails = [];
// the check itself: what it must see and what it must leave alone (most of them: gpt-review 12-29, two rounds)
const L = "x.liquid", J = "x.js";
for (const [f, text, want] of [[L, '<a href="/pages/after-sales-service">', 1], [J, "f(`${SITE}/pages/faq`)", 1], [L, '<a href="https://www.1laser.com/pages/refund-policy">', 1], ["x.json", '{"a":{"url":"shopify://pages/customer-feedback"}}', 1],
  ["x.json", '{"a":"<a href=\\"/pages/submit-a-ticket\\">"}', 0], [J, 'f("/pages/" + handle, `/pages/${handle}`, "https://lightburnsoftware.com/pages/download-trial")', 0],
  [L, '{% comment %} /policies/* {% endcomment %}<a href="/pages/after-sales-service">{{ x | replace: "*/", "" }}', 1], [L, '<a href="/pages/contact-us_old">', 1], [L, '<a href="{{ shop.url }}/pages/after-sales-service">', 1],
  [J, "// the old /pages/after-sales-service\n/* /pages/faq */ f(1)", 0], [L, "<script>\n  // was /pages/after-sales-service\n</script>", 0], [L, '<span>Help // <a href="/pages/after-sales-service">Submit</a></span>', 1], [L, '<p>a /* <a href="/pages/after-sales-service">b</a> */</p>', 1], [L, '<script>var u = "{{ shop.url }}/pages/after-sales-service", v = {{ x | json }}; {% if a %}f("/pages/faq"){% endif %}</script>', 2],
  [J, 'f("https://docs.example.com/en/pages/faq", "https://wiki.1laser.com/pages/faq")', 0], [J, "f(`/pages/contact-us${location.search}`, `/pages/contact-${x}`)", 0], [J, "f(`/pages/after-sales-service${location.search}`)", 1],
  [J, 'f("/pages/" + "after-sales-service")', 1], [J, 'const A = "after-sales"; f(`/pages/${A}-service`)', 1], [J, 'f("/pages/contact" + "-us", "a" + g("/pages/faq"))', 1], [L, "see www.1laser.com/pages/faq.", 1], [L, '<a href="/de/pages/faq">', 1], [J, 'import A from "./pages/Home.jsx"', 0], [J, 'f("/policies/*", "/pages/after-sales-service", /x*/)', 1]])
  if (wrong(f, text).length !== want) fails.push(`this check reads ${text} wrongly: ${JSON.stringify(wrong(f, text))}`);
const files = [...walk("src"), ...walk("shopify-theme").filter((f) => !/\/assets\//.test(f)), ...walk("theme-patches").filter((f) => !/\/before\//.test(f)), ...walk("checkout-app/extensions").filter((f) => !/node_modules|\/dist\//.test(f)), ...walk("public/wiki-data")]
  .filter((f) => /\.(jsx?|liquid|json)$/.test(f));
for (const f of files) { try { for (const w of wrong(f, readFileSync(f, "utf8"))) fails.push(`${f}: ${w}`); } catch (e) { fails.push(`${f} could not be read: ${e.message}`); } }
if (fails.length) { console.error(`\n[store links] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-store-links.mjs for the fix)`); process.exit(1); }
console.log(`store links: ${files.length} files, every /pages/ address is one of the store's ${pages.length} published pages`);
