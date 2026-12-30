/* Every link to a page of the store (/pages/…) leads to a page that is there. On 12-26 the team replaced "Submit a ticket" by a
   page with another address and took the old one away: 26 links of the redesign led to "page not found" until 12-29.
   scripts/fixtures/store-pages.json lists the store's published pages and the addresses that moved. When the team adds, renames
   or takes away a page: read the list again in the admin (Content > Pages, and Navigation > URL redirects) and run this.
   Fix: "is not a page of the store" → link to the page that took its place; "moved to" → use the new address itself. */
import { readFileSync, readdirSync } from "node:fs";
const { pages, moved } = JSON.parse(readFileSync("scripts/fixtures/store-pages.json", "utf8"));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
/** The addresses under /pages/ a text links to: in quotes, in a link or after the store's name; comments do not count. */
export const pageLinks = (text) => [...text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g, "").matchAll(/(?:1laser\.com|shopify:\/|\$\{SITE\}|["'`(=])\/pages\/([a-z0-9][a-z0-9-]*)/g)].map((m) => m[1]);
/* Not links for a visitor: an address made up for a check, and the page of the free samples, which the team opens and closes
   (its words and its link in the assistant are ready for the day it is open). */
const APART = new Set(["sample-testing"]);
export const wrong = (text) => [...new Set(pageLinks(text))].flatMap((h) => (moved[h] ? [`/pages/${h} moved to ${moved[h]}`] : pages.includes(h) || APART.has(h) ? [] : [`/pages/${h} is not a page of the store`]));

const fails = [];
// the check itself: what it must see and what it must leave alone
for (const [text, want] of [['<a href="/pages/after-sales-service">', 1], ["`${SITE}/pages/faq`", 1], ['"https://www.1laser.com/pages/refund-policy"', 1], ['"shopify://pages/customer-feedback"', 1], ['<a href=\\"/pages/submit-a-ticket\\">', 0], ["/* /pages/after-sales-service */", 0], ['"/pages/" + handle', 0]])
  if (wrong(text).length !== want) fails.push(`this check reads ${text} wrongly`);
const files = [...walk("src"), ...walk("shopify-theme").filter((f) => !/\/assets\//.test(f)), ...walk("theme-patches").filter((f) => !/\/before\//.test(f))].filter((f) => /\.(jsx?|liquid|json)$/.test(f));
for (const f of files) for (const w of wrong(readFileSync(f, "utf8"))) fails.push(`${f}: ${w}`);
if (fails.length) { console.error(`\n[store links] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-store-links.mjs for the fix)`); process.exit(1); }
console.log(`store links: ${files.length} files, every /pages/ address is one of the store's ${pages.length} published pages`);
