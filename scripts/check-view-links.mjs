/* Links between the new pages carry "?view=os26" only in an explicit theme preview (src/shopify/view.js). Once a page has
   the new template as its own (assigned in the admin, or the default after launch), a visitor who came by its plain
   address must not get "?view=" put on the next link: that would override the template the admin chose for that page.
   Also checks that entry.jsx takes the view from previewView and never from the page's template name alone. Run by npm run theme. */
import { readFileSync } from "node:fs";
import { previewView } from "../src/shopify/view.js";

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
  ["topic page on the published theme, no preview", { search: "", suffix: "os26-topic", oldPage: false, remembered: "", draft: false }, { view: "", keep: "" }],
];
for (const [name, input, want] of cases) {
  const got = previewView(input);
  if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
}
const entry = readFileSync("src/shopify/entry.jsx", "utf8");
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
if (fails.length) { console.error(`Preview links (?view=os26):\n  ${fails.join("\n  ")}\nCarry the view only when the address asked for it and the page is drawn with it; a normal visit clears what was remembered (sessionStorage "os26-view").`); process.exit(1); }
console.log(`view links: carried only in an explicit preview (${cases.length} cases)`);
