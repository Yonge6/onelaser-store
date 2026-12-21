/* The old pages the menu and footer lead to, in the new look: nothing the team wrote may be lost.
   1. Financing, payment methods, about us, credit application (src/pages/Finance.jsx, Payment.jsx, About.jsx, LoanForm.jsx):
      every sentence, link, picture and form of the old page (scripts/old-pages.json, taken from www.1laser.com) is in the
      page the theme build draws ahead of time (shopify-theme/snippets/os26-pre-<page>.liquid), word for word.
      With --live the list is compared with the published old pages; with --write it is taken from them anew.
   2. Policies and terms (src/shopify/doc.css) and the Help Center (src/shopify/kb.css): the pages' own markup stays the
      team's, so every class their old stylesheet knew (theme-patches/before/) still has a rule in ours.
   3. Policy pages have one main heading: snippets/ol-shipping-policy.liquid takes the store's own hidden one out.
   4. The financing page's OneLaser loan examples are above the subsidy's $10,000 and their payments are worked out right.
   Fix: a sentence is missing → put it back (or, when the team changed the page, --write and bring the page in line);
        a class is missing → give it a rule. */
import { readFileSync, writeFileSync } from "node:fs";

const LIST = new URL("./old-pages.json", import.meta.url);
const PAGES = { financing: "/pages/financing", payment: "/pages/payment-methods", about: "/pages/about-us", loan: "/pages/onelaser-loan-form" };
/* Said another way on purpose: [how the old sentence starts, the pieces that stand for it on the new page]. */
const TURNED = [
  ["Rates from 0%–36% APR. Subject to", ["Rates from 0%–36% APR. Subject to an eligibility check; provided by these lending partners. Options depend on purchase amount and a down payment may be required.", "Lending partners", "State notices to consumers", "Affirm lending disclosures"]], // the links stand in a row of their own
  ["Learn more: OneLaser Financing Options", ["OneLaser Financing Options"]], // a button
  ["Apply Use our ClickLease link.", ["Apply now Use our ClickLease link."]], // "Apply" alone is the coupon button's word and is translated as such
];
/* A figure we show differently on purpose: [as the old page has it, as ours has it]. The subsidy asks for more than $10,000. */
const CORRECTED = [["$10,000 machine with the OneLaser loan", "$12,000 machine with the OneLaser loan"], ["$198", "$238"]];
/* Left out on purpose: the banner of the partner programme that stood over the payment methods. */
const LEFT_OUT = ["OneLaser_Partners_desktop.jpg"];
const fails = [];
const unescape = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const words = (s) => unescape(s.replace(/<[^>]+>/g, " ")).toLowerCase().replace(/[^\p{L}\p{N}$%@+]+/gu, " ").trim();
const INLINE = "a|b|i|u|em|strong|span|small|sup|sub";
/** What a page shows: its sentences (one per block of text), links and pictures. */
function read(html) {
  html = html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ");
  const text = html.replace(new RegExp(`<(?!/?(?:${INLINE})\\b)[^>]+>`, "gi"), "\n").replace(new RegExp(`</?(?:${INLINE})\\b[^>]*>`, "gi"), " ").split("\n").map((x) => unescape(x).replace(/\s+/g, " ").trim()).filter((x) => /[\p{L}\d]/u.test(x));
  const links = [...html.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map((m) => unescape(m[1])).filter((u) => !/^(#|javascript)/.test(u));
  const pictures = [...html.matchAll(/(?:src|srcset)="([^"\s]+)/gi)].map((m) => unescape(m[1]).split("?")[0].split("/").pop()).filter((f) => /\.(png|jpe?g|webp|svg)$/i.test(f));
  /* a table row, and a short text with a figure ("$72/mo", "0%–36%") together with what stands before it: the figure must
     stay with its own option, not only somewhere on the page */
  const rows = [...html.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)].map((m) => words(m[0]));
  const figures = text.flatMap((x, i) => (i && /[$%]/.test(x) && x.length < 40 ? [`${words(text[i - 1])} ${words(x)}`] : []));
  return { together: [...new Set([...rows, ...figures])], text: [...new Set(text)], links: [...new Set(links)], pictures: [...new Set(pictures)] };
}
const ours = (s, page) => page !== "financing" ? s : CORRECTED.reduce((x, [a, b]) => x.replaceAll(a, b).replaceAll(words(a), words(b)), s);
const path = (u) => u.replace(/^https?:\/\/(www\.)?1laser\.com/, "").replace(/\?.*$/, "").replace(/\/$/, "") || "/";

if (process.argv.includes("--live") || process.argv.includes("--write")) {
  const now = Object.fromEntries(await Promise.all(Object.entries(PAGES).map(async ([k, url]) => {
    const res = await fetch(`https://www.1laser.com${url}`);
    const html = await res.text();
    // nothing is written or compared from a page that is not the one asked for
    if (!res.ok || new URL(res.url).pathname !== url || !html.includes('id="MainContent"')) { console.error(`${url}: HTTP ${res.status}, ended at ${res.url}; the list stays as it is`); process.exit(1); }
    if (html.includes('id="os26-root"')) { console.error(`${url}: the published page is the new one now; the list stays as it is`); process.exit(1); }
    const main = html.slice(html.indexOf('id="MainContent"'));
    let body = main.slice(main.indexOf(">") + 1, main.indexOf("</main>"));
    if (k === "about") body = body.slice(0, body.search(/<[^>]+id="[^"]*featured_blog/)); // the latest blog posts change by themselves; the theme prints them (sections/os26-info.liquid)
    const got = read(body);
    if (k === "loan") got.form = /data-pd-webforms="([^"]+)"/.exec(main)[1];
    if (got.text.length < (k === "loan" ? 1 : 10)) { console.error(`${url}: hardly any text was read; the list stays as it is`); process.exit(1); }
    return [k, got];
  })));
  if (process.argv.includes("--write")) writeFileSync(LIST, JSON.stringify(now, null, 1) + "\n");
  else {
    const was = JSON.parse(readFileSync(LIST, "utf8"));
    if (now.loan.form !== was.loan.form) fails.push(`${PAGES.loan} uses another form now: ${now.loan.form}`);
    for (const k of Object.keys(PAGES)) for (const part of ["text", "together", "links", "pictures"]) {
      for (const x of now[k][part]) if (!was[k][part].includes(x)) fails.push(`${PAGES[k]} has something new (${part}): ${x.slice(0, 140)}`);
      for (const x of was[k][part]) if (!now[k][part].includes(x)) fails.push(`${PAGES[k]} no longer has (${part}): ${x.slice(0, 140)}`);
    }
  }
}

const list = JSON.parse(readFileSync(LIST, "utf8"));
let count = 0;
for (const [k, old] of Object.entries(list)) {
  const html = readFileSync(`shopify-theme/snippets/os26-pre-${k}.liquid`, "utf8");
  const flat = ` ${words(html)} `;
  const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => path(unescape(m[1])));
  for (const x of old.text) { count++; const to = TURNED.find(([a]) => x.startsWith(a))?.[1] || [ours(x, k)]; if (!to.every((p) => flat.includes(` ${words(p)} `))) fails.push(`${PAGES[k]}: the new page no longer says "${x.slice(0, 160)}"`); }
  for (const x of old.together) { count++; if (!flat.includes(` ${ours(x, k)} `)) fails.push(`${PAGES[k]}: these no longer stand together on the new page: "${x.slice(0, 200)}"`); }
  for (const x of old.links) { count++; if (!links.includes(path(x))) fails.push(`${PAGES[k]}: the new page has no link to ${x}`); }
  for (const x of old.pictures) { if (LEFT_OUT.includes(x)) continue; count++; if (!html.includes(x)) fails.push(`${PAGES[k]}: the new page does not show ${x}`); }
  if (old.form && !readFileSync("shopify-theme/sections/os26-info.liquid", "utf8").includes(old.form)) fails.push(`${PAGES[k]}: the form is not the old page's (${old.form})`);
}

/* A loan example must be one the subsidy is open to, with the payment its own terms give (60 months at 7% APR). */
const loans = [...readFileSync("src/pages/Finance.jsx", "utf8").matchAll(/t\("\$([\d,]+) machine with the OneLaser loan"\), "\$([\d,]+)"/g)].map((m) => m.slice(1).map((n) => +n.replace(/,/g, "")));
if (loans.length !== 2) fails.push(`src/pages/Finance.jsx: ${loans.length} OneLaser loan examples found, 2 expected (MONTHLY)`);
for (const [price, pay] of loans) {
  const due = Math.round((price * 0.07 / 12) / (1 - (1 + 0.07 / 12) ** -60));
  if (price <= 10000) fails.push(`src/pages/Finance.jsx: the loan example of $${price} gets no subsidy (it asks for more than $10,000); take a dearer machine`);
  if (pay !== due) fails.push(`src/pages/Finance.jsx: $${price} over 60 months at 7% APR is $${due} a month, not $${pay}`);
}

const classes = (css) => new Set([...css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{[^{}]*\}/g, " ").matchAll(/\.(-?[a-z][\w-]*)/gi)].map((m) => m[1]));
for (const [before, ours] of [["ol-shipping-policy.liquid", "doc.css"], ["kb-help-center.css", "kb.css"]]) {
  const text = readFileSync(`theme-patches/before/${before}`, "utf8");
  const had = classes(before.endsWith(".css") ? text : /<style>([\s\S]*?)<\/style>/.exec(text)[1]);
  const have = classes(readFileSync(`src/shopify/${ours}`, "utf8"));
  // names without a look of their own (kb-sec--g was a grey ground): "gen" and "olpc" mark a whole page, "b" a bar whose place comes from ol-b-15-45 and the like
  for (const c of had) if (!have.has(c) && !["ol-gen", "olpc", "ol-b", "kb-sec--g"].includes(c)) fails.push(`src/shopify/${ours}: no rule for .${c}, which the team's pages use`);
}
if (!/os26-about'[\s\S]*?blogs\['topic'\]\.articles limit: 3[\s\S]*?os26-blog-card/.test(readFileSync("shopify-theme/sections/os26-info.liquid", "utf8"))) fails.push("sections/os26-info.liquid: about us must show the store's latest three blog posts, as the old page does");
const doc = readFileSync("shopify-theme/snippets/ol-shipping-policy.liquid", "utf8");
if (!/querySelectorAll\('\.shopify-policy__title, \.main-page-title'\)[^;]*remove\(\)/.test(doc)) fails.push("snippets/ol-shipping-policy.liquid must take the store's own hidden title out (one <h1> on a page)");
for (const h of ["sms-terms", "onelaser-giveaway-general-terms-conditions", "data-sharing-opt-out"]) if (!readFileSync("shopify-theme/snippets/os26-chrome.liquid", "utf8").includes(h)) fails.push(`snippets/os26-chrome.liquid: /pages/${h} would show its old look (os26_doc_pages)`);

if (fails.length) { console.error(`\n[old pages] ${fails.length} problem(s):\n  ${fails.slice(0, 40).join("\n  ")}\n(see the notes at the top of scripts/check-old-pages.mjs for the fix)`); process.exit(1); }
console.log(`old pages in the new look: ${count} sentences, links and pictures kept; every class of the policies and the Help Center has its rule`);
