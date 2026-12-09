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
];
for (const [name, input, want] of cases) {
  const got = previewView(input);
  if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
}
const entry = readFileSync("src/shopify/entry.jsx", "utf8");
if (!/previewView\(\{[^}]*search:\s*window\.location\.search/.test(entry)) fails.push("src/shopify/entry.jsx must decide the view with previewView({ search: window.location.search, ... })");
if (/=\s*[^;\n]*shopData\(\)\.view\s*[;:\n]/.test(entry.replace(/suffix:\s*shopData\(\)\.view/, ""))) fails.push("src/shopify/entry.jsx uses shopData().view (the page's template name) directly as the view to carry: an admin-assigned template is not a preview");
if (fails.length) { console.error(`Preview links (?view=os26):\n  ${fails.join("\n  ")}\nCarry the view only when the address asked for it and the page is drawn with it; a normal visit clears what was remembered (sessionStorage "os26-view").`); process.exit(1); }
console.log(`view links: carried only in an explicit preview (${cases.length} cases)`);
