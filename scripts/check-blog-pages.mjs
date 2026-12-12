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

if (fails.length) { console.error("Blog pages:\n  " + fails.join("\n  ")); process.exit(1); }
console.log("blog pages: nine a page, no load more, each kind of search-engine data once");
