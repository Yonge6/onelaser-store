/* What the SEO team asked of the blog pages (Trung, 2026-12): nine articles a page, page links and no "load more", no
   "More new articles" on the blog home, and each kind of search-engine data on a page once. The StoreSEO app prints
   breadcrumbs, the article list of a blog page, the page and the article itself, so the theme must not. */
import { readFileSync } from "node:fs";
const T = "shopify-theme/";
const read = (f) => readFileSync(f, "utf8");
const code = (s) => s.replace(/\{%-?\s*(comment|doc)\s*-?%\}[\s\S]*?\{%-?\s*end\1\s*-?%\}/g, "").replace(/\n\s*comment\n[\s\S]*?\n\s*endcomment/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const fails = [];
const blog = code(read(T + "sections/os26-blog.liquid"));
const topic = code(read(T + "sections/os26-topic.liquid"));
const pager = code(read(T + "snippets/os26-blog-pager.liquid"));
const css = code(read("src/shopify/blog.css"));
const seo = code(read(T + "snippets/os26-seo.liquid"));
const article = code(read("theme-patches/main-article.liquid"));

for (const [f, s] of [["sections/os26-blog.liquid", blog], ["sections/os26-topic.liquid", topic], ["snippets/os26-blog-pager.liquid", pager], ["src/shopify/blog.css", css]]) {
  if (/load[\s-]?more|show[\s-]?more|ob-later|ob-folded/i.test(s)) fails.push(`${f}: a "load more" is back. Give every page its nine articles and link the other pages with snippets/os26-blog-pager.liquid.`);
  if (/More new articles/i.test(s)) fails.push(`${f}: the "More new articles" section is back. The SEO team had it removed from the blog home.`);
}
const sizes = [...blog.matchAll(/paginate blog\.articles by (\d+)/g)].map((m) => +m[1]).filter((n) => n !== 250); // 250 = the blog home's topic rows read the newest articles, they are not a list with pages
if (sizes.length !== 1 || sizes[0] !== 9) fails.push(`sections/os26-blog.liquid: article lists must be "paginate blog.articles by 9" (found ${sizes.join(", ") || "none"}).`);
if (!/if ob_n < 10\b/.test(topic)) fails.push("sections/os26-topic.liquid: page 1 of a topic must stop at nine articles (if ob_n < 10).");
if (!/'\/tagged\/'/.test(topic) || /current_page/.test(topic)) fails.push("sections/os26-topic.liquid: page 2 onwards is the tag list /blogs/topic/tagged/<topic>?page=N, not /pages/<topic>?page=N.");

if (/ld\+json|structured_data/.test(blog)) fails.push("sections/os26-blog.liquid prints search-engine data that StoreSEO already prints (BreadcrumbList, ItemList). Take it out.");
if (/BreadcrumbList|CollectionPage|"WebPage"/.test(topic) || (topic.match(/ld\+json/g) || []).length > 1) fails.push("sections/os26-topic.liquid may print only the ItemList: StoreSEO prints the breadcrumbs and the page.");
if (/ld\+json|structured_data/.test(article)) fails.push("theme-patches/main-article.liquid prints the Article data again: StoreSEO already does.");
if (!/request\.page_type != 'index'[\s\S]*"Organization"[\s\S]*\{%-? else -?%\}[\s\S]*"WebSite"/.test(seo)) fails.push("snippets/os26-seo.liquid: no Organization on the home page (StoreSEO prints it there), WebSite only there.");

/* The machine cards inside an article (snippets/os26-article-offers.liquid, the user 12-23), drawn for real: the article's own words
   stay as they were, the right card for the subject, none for owners and in news, three at most, no heading of its own (the list of
   contents gathers h2). */
{
  const { Liquid } = await import("liquidjs"), e = new Liquid();
  e.registerFilter("asset_url", (x) => x); e.registerFilter("money_without_trailing_zeros", (c) => `$${c / 100}`);
  const tpl = e.parse(read(T + "snippets/os26-article-offers.liquid").replace(/\{% doc %\}[^]*?\{% enddoc %\}/, ""));
  const all = (available) => ({ // the cheapest XRF is sold out: its price is not the one to show (gpt-review 12-23, blocked)
    "onelaser-xrf-desktop-laser-machine": { available, title: "XRF", price_min: 439900, price_varies: true, url: "/products/xrf", variants: [{ available: false, price: 439900 }, { available, price: 499900 }, { available, price: 449900 }] },
    "vertigo-vertical-laser-engraver": { available, title: "VertiGo", price_min: 499900, url: "/products/vertigo", variants: [{ available, price: 499900 }] } });
  const body = (n, size, h = "h2") => "<p>intro</p>" + Array.from({ length: n }, (_, i) => `<${i ? h : "h2"}>Part ${i}</${i ? h : "h2"}><p>${"x".repeat(size)}</p>`).join("");
  const cards = async (handle, tags, html = body(8, 3500), sold = true) => {
    const out = await e.render(tpl, { html, article: { handle, tags }, all_products: all(sold), routes: { root_url: "/" } }), found = [...out.matchAll(/<aside class="os26-offer[^]*?<\/aside>/g)].map((m) => m[0]);
    if (out.replace(/<aside class="os26-offer[^]*?<\/aside>/g, "").replace(/<style>[^]*$/, "").replace(/\s+/g, "") !== html.replace(/\s+/g, "")) fails.push(`os26-article-offers.liquid changes the words of an article (${handle})`);
    if (/ data-os26-finder>/.test(out) && !/href="[^"]*\/pages\/help-me-choose" data-os26-finder/.test(out)) fails.push("os26-article-offers.liquid: \"Find my laser\" must lead to /pages/help-me-choose by itself, for a new tab or a page whose script is not there yet");
    if (handle === "headings-in-boxes" && !/<\/aside>\s*<h2>free/.test(out)) fails.push("os26-article-offers.liquid: a card inside a folded part, a quote, a table or a list; it belongs before a heading of the text itself");
    if (found.some((c) => /<h[1-6]/.test(c))) fails.push("os26-article-offers.liquid: no heading in a card, or it lands in the list of contents");
    return found.map((c) => (c.includes("data-os26-finder") ? "finder" : c.includes("/products/vertigo") ? "vertigo" : /From \$4499/.test(c) ? "xrf" : "?")).join(",");
  };
  for (const [want, ...args] of [["xrf", "laser-cutting-wood", ["How-To"]], ["xrf", "christmas-laser-engraving-ideas", ["Ideas", "Business Ideas"]], ["vertigo", "laser-engrave-stanley-tumbler", ["Tumblers"]], ["vertigo", "how-to-engrave-cups", []],
    ["finder", "aluminum-laser-engraving", ["How-To", "Tumblers"]], ["finder", "laser-marking-on-metal", ["How-To"]], ["finder", "used-laser-engraver", ["Buyer Guide"]], ["finder", "laser-cutting-wood", [], undefined, false],
    ["", "co2-laser-tube-arcing", ["How-To"]], ["", "fume-extractor", ["Accessories"]], ["", "spring-sale", ["News"]], ["", "short", [], body(2, 9000)], ["xrf", "headings-in-boxes", [], `<p>${"x".repeat(4000)}</p><details><h2>a</h2></details><blockquote><h2>b</h2></blockquote><table><tr><td><h2>c</h2></td></tr></table><div><ul><li><h2>d</h2></li></ul></div><h2>free</h2><p>x</p><h2>end</h2>`],
    ["xrf,finder", "many-headings", ["How-To"], body(90, 700)], ["", "sale-page", [], `<article>${body(8, 3500)}</article>`],
    ["xrf,finder,xrf", "laser-engraving-projects", ["Laser Projects"], body(40, 3500)], ["xrf", "one-long-chapter", ["Ideas"], body(8, 3500, "h3")]]) {
    const got = await cards(...args);
    if (got !== want) fails.push(`os26-article-offers.liquid: "${args[0]}" [${args[1]}] should show "${want}", shows "${got}"`);
  }
  if (/\b(three|3|six|6) (quick )?questions/.test(read(T + "snippets/os26-article-offers.liquid"))) fails.push("os26-article-offers.liquid: no number of questions, the finder's own number changes (it was said as three while it asks six)");
  if (!/render 'os26-article-offers', html: os26_article, article: article/.test(article)) fails.push("theme-patches/main-article.liquid no longer renders the machine cards (os26-article-offers)");
}

if (fails.length) { console.error("Blog pages:\n  " + fails.join("\n  ")); process.exit(1); }
console.log("blog pages: nine a page, no load more, each kind of search-engine data once");
