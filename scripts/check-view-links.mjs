/* Links between the new pages carry "?view=os26" only in an explicit theme preview (src/shopify/view.js). Once a page has
   the new template as its own (assigned in the admin, or the default after launch), a visitor who came by its plain
   address must not get "?view=" put on the next link: that would override the template the admin chose for that page.
   Also checks that entry.jsx takes the view from previewView and never from the page's template name alone. Run by npm run theme. */
import { readFileSync, readdirSync } from "node:fs";
import { PAGE_VIEW, draftView, linkView, previewView } from "../src/shopify/view.js";

const fails = [];
const cases = [
  ["explicit preview of a new page", { search: "?view=os26&preview_theme_id=1", suffix: "os26", oldPage: false, remembered: "" }, { view: "os26", keep: "os26" }],
  ["plain address, the admin assigned the new template", { search: "", suffix: "os26", oldPage: false, remembered: "" }, { view: "", keep: "" }],
  ["plain address after a preview earlier in this tab: the preview ends", { search: "", suffix: "os26", oldPage: false, remembered: "os26" }, { view: "", keep: "" }],
  ["?view=os26 on a page without that template: not a preview", { search: "?view=os26", suffix: "", oldPage: false, remembered: "" }, { view: "", keep: "" }],
  ["another view asked (christmas page)", { search: "?view=christmas2026", suffix: "christmas2026", oldPage: false, remembered: "os26" }, { view: "christmas2026", keep: "christmas2026" }],
  ["old page during a preview", { search: "", suffix: "", oldPage: true, remembered: "os26" }, { view: "os26", keep: "os26" }],
  ["old page, no preview", { search: "", suffix: "", oldPage: true, remembered: "" }, { view: "", keep: "" }],
  ["topic page (os26-topic) during a preview: the preview goes on", { search: "", suffix: "os26-topic", oldPage: false, remembered: "os26", draft: false }, { view: "os26", keep: "os26" }],
  ["topic page opened straight in the draft's preview: starts one", { search: "", suffix: "os26-topic", oldPage: false, remembered: "", draft: true }, { view: "os26", keep: "os26" }],
  ["machine page opened straight in the draft's preview: leads to the new pages", { search: "", suffix: "hydra", oldPage: true, remembered: "", draft: true }, { view: "os26", keep: "os26" }],
  ["machine page on the published theme: nothing", { search: "", suffix: "hydra", oldPage: true, remembered: "", draft: false }, { view: "", keep: "" }],
  ["all collections / search / 404 (new design in the default template) in the draft's preview", { search: "?q=rotary", suffix: "", oldPage: false, onlyNew: true, remembered: "", draft: true }, { view: "os26", keep: "os26" }],
  ["search during a preview: the preview goes on", { search: "?q=rotary", suffix: "", oldPage: false, onlyNew: true, remembered: "os26", draft: false }, { view: "os26", keep: "os26" }],
  ["search on the published theme: nothing", { search: "?q=rotary", suffix: "", oldPage: false, onlyNew: true, remembered: "", draft: false }, { view: "", keep: "" }],
  ["home in place after launch, after a preview: the preview ends", { search: "", suffix: "", oldPage: false, remembered: "os26", draft: false }, { view: "", keep: "" }],
  ["topic page on the published theme, no preview", { search: "", suffix: "os26-topic", oldPage: false, remembered: "", draft: false }, { view: "", keep: "" }],
];
for (const [name, input, want] of cases) {
  const got = previewView(input);
  if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
}
/* Links during a preview: material / rotary / accessory products open their new template, machines their own page. */
const kindOf = (h) => ({ "laser-acrylic": "material", "riser-base": "accessory" })[h] || "";
const links = [
  ["material product during a preview", ["/products/laser-acrylic", "os26"], "os26-material"],
  ["material product reached through a listing", ["/collections/materials/products/laser-acrylic", "os26"], "os26-material"],
  ["accessory product during a preview", ["/products/riser-base", "os26"], "os26-accessory"],
  ["machine product during a preview: its own page", ["/products/xrf", "os26"], ""],
  ["machine reached through a listing: not the listing's view", ["/collections/lasers/products/xrf", "os26"], ""],
  ["material product, no preview", ["/products/laser-acrylic", ""], ""],
  ["material product during the christmas view", ["/products/laser-acrylic", "christmas2026"], ""],
  ["listing during a preview", ["/collections/materials", "os26"], "os26"],
  ["home during a preview", ["/", "os26"], "os26"],
  ["an old page (trade up)", ["/pages/trade-up", "os26"], ""],
  ["a page with its own new template (contact)", ["/pages/contact-us", "os26"], "os26-contact"],
  ["the same page with a closing slash", ["/pages/contact-us/", "os26"], "os26-contact"],
  ["community page during a preview", ["/pages/laser-engraving-community", "os26"], "os26-community"],
  ["testimonials page during a preview", ["/pages/testimonials", "os26"], "os26-stories"],
  ["rewards page during a preview", ["/pages/onelaser-rewards", "os26"], "os26-rewards"],
  ["partners page during a preview", ["/pages/partners", "os26"], "os26-partners"],
  ["financing page during a preview", ["/pages/financing", "os26"], "os26-financing"],
  ["payment methods during a preview", ["/pages/payment-methods", "os26"], "os26-payment"],
  ["about us during a preview", ["/pages/about-us", "os26"], "os26-about"],
  ["credit application during a preview", ["/pages/onelaser-loan-form", "os26"], "os26-loan"],
  ["help me choose during a preview", ["/pages/help-me-choose", "os26"], "os26-finder"],
  ["reviews page during a preview", ["/pages/reviews", "os26"], "os26-reviews"],
  ["laser settings page during a preview", ["/pages/laser-cutter-engraving-settings-for-different-materials", "os26"], "os26-settings"],
  ["refurbished machines during a preview", ["/collections/refurbished", "os26"], "os26-refurb"],
  ["contact page, no preview", ["/pages/contact-us", ""], ""],
  ["contact page during the christmas view", ["/pages/contact-us", "christmas2026"], ""],
];
/* Every page template of the new design (templates/page.os26-….json) has its address in PAGE_VIEW, and every view named
   there has its template: a new page that is missing here opens as the old page when clicked in the draft.
   "os26" (asked with ?view=os26 by linkView itself) and "os26-topic" (pages that exist only in the new design) are not listed. */
{
  const templates = readdirSync("shopify-theme/templates").map((f) => /^(?:page|collection)\.(os26-[\w-]+)\.json$/.exec(f)?.[1]).filter((x) => x && x !== "os26-topic");
  const views = Object.values(PAGE_VIEW);
  for (const tpl of templates) if (!views.includes(tpl)) fails.push(`templates/page.${tpl}.json has no address in PAGE_VIEW (src/shopify/view.js): add "/pages/<handle>": "${tpl}", or links to that page open the old design in the draft`);
  for (const v of views) if (!templates.includes(v)) fails.push(`PAGE_VIEW names the view "${v}" but shopify-theme/templates/page.${v}.json (or collection.${v}.json) does not exist`);
}
for (const [name, [path, view], want] of links) {
  const got = linkView(path, view, kindOf);
  if (got !== want) fails.push(`link, ${name}: got "${got}", expected "${want}"`);
}
const entry = readFileSync("src/shopify/entry.jsx", "utf8");
if (!/linkView\(u\.pathname, view, supplyKind\)/.test(entry)) fails.push("src/shopify/entry.jsx must choose each link's view with linkView(u.pathname, view, supplyKind), so material and accessory products open their new template in a preview");
// the draft's old home, call page and listings go on to their new version; the published theme, the theme editor and an
// asked-for view never do (the user, 12-20: the draft seemed to be back on the old version)
for (const [what, input, want] of [
  ["draft home", { pathname: "/", search: "" }, "os26"],
  ["draft call page", { pathname: "/pages/sales-consultation", search: "?a=1" }, "os26"],
  ["draft call page, slash at the end", { pathname: "/pages/sales-consultation/", search: "" }, "os26"],
  ["draft listing", { pathname: "/collections/hydra-series", search: "" }, "os26"],
  ["draft machine page stays", { pathname: "/products/hydra-9", search: "" }, ""],
  ["published home", { pathname: "/", search: "", draft: false }, ""],
  ["theme editor", { pathname: "/", search: "", editor: true }, ""],
  ["?view=old", { pathname: "/", search: "?view=old" }, ""],
  ["already new", { pathname: "/", search: "?view=os26", oldPage: false }, ""],
]) {
  const got = draftView({ oldPage: true, draft: true, editor: false, kindOf: () => "", ...input });
  if (got !== want) fails.push(`draftView, ${what}: got "${got}", expected "${want}"`);
}
if (!/previewView\(\{[^}]*search:\s*window\.location\.search/.test(entry)) fails.push("src/shopify/entry.jsx must decide the view with previewView({ search: window.location.search, ... })");
if (/=\s*[^;\n]*shopData\(\)\.view\s*[;:\n]/.test(entry.replace(/suffix:\s*shopData\(\)\.view/, ""))) fails.push("src/shopify/entry.jsx uses shopData().view (the page's template name) directly as the view to carry: an admin-assigned template is not a preview");
/* ob_q comes from a snippet that prints line breaks around it: every capture of it is followed by "| strip". */
for (const f of ["sections/os26-blog.liquid", "sections/os26-topic.liquid", "snippets/os26-blog-card.liquid"]) {
  const src = readFileSync(`shopify-theme/${f}`, "utf8");
  if (/mode: 'q'/.test(src) && !/assign ob_q = ob_q \| strip/.test(src)) fails.push(`${f}: add {%- assign ob_q = ob_q | strip -%} after capturing it, or a line break ends up inside the blog links`);
}
/* Blog links on the new blog pages: every link to the blog's own lists (/blogs/topic, its tag lists, its page numbers)
   ends with the "?view=os26" the topics snippet gives while the blog is still on its old template, or the "All" button,
   breadcrumbs and tags lead from the new pages to the old design in the draft. */
for (const f of ["sections/os26-blog.liquid", "sections/os26-topic.liquid", "snippets/os26-blog-card.liquid", "snippets/os26-blog-topics.liquid"]) {
  const src = readFileSync(`shopify-theme/${f}`, "utf8");
  src.split("\n").forEach((line, i) => {
    for (const m of line.matchAll(/href="\{\{\s*(blog\.url|ob_blog\.url|blogs\.topic\.url)([^}]*)\}\}([^"]*)"/g)) {
      if (!/append:\s*(ob_q|os26_q)\s*$/.test(m[2].trim())) fails.push(`${f}:${i + 1} links to the blog list without ob_q at the end: write {{ ${m[1]} | append: '/tagged/' | append: … | append: ob_q }} (ob_q from render 'os26-blog-topics', mode: 'q')`);
    }
    for (const m of line.matchAll(/assign\s+\w+\s*=\s*(blogs\.topic\.url|blog\.url|ob_blog\.url)\b([^\n%]*)/g)) {
      if (!/append:\s*(ob_q|os26_q)\s*-?$/.test(m[2].trim())) fails.push(`${f}:${i + 1} builds a blog-list address without ob_q at the end`);
    }
  });
}
/* Links written into the page data (banner buttons, cards, menus) never name a preview-only view or a theme preview:
   "/?view=christmas2026" is the December preview copy of the Christmas page and sent shoppers from the home banner to a
   duplicate of the home address. Link to the page itself (the campaign is /pages/xmas26). Views carried during a preview
   are added at run time by linkView, never written into data. */
{
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  for (const f of walk("src").filter((p) => /\.(js|jsx)$/.test(p))) {
    readFileSync(f, "utf8").split("\n").forEach((line, i) => {
      if (/\b(to|link|href|url)\s*:\s*["'`][^"'`]*[?&](view|preview_theme_id)=/.test(line)) fails.push(`${f}:${i + 1} writes a preview address ("?view=" / "preview_theme_id=") into a link: link to the real page instead (Christmas: /pages/xmas26)`);
    });
  }
}
if (fails.length) { console.error(`Preview links (?view=os26):\n  ${fails.join("\n  ")}\nCarry the view only when the address asked for it and the page is drawn with it; a normal visit clears what was remembered (sessionStorage "os26-view").`); process.exit(1); }
console.log(`view links: carried only in an explicit preview (${cases.length} cases)`);
