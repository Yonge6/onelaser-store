/* The redesign's stylesheet for pages of the OLD theme that carry only the new menu and footer (layout/theme.liquid
   with snippets/os26-chrome-*.liquid). On those pages two stylesheets meet, and neither may touch the other's part:

   - ours must not restyle the old page: every rule is tied to our own places, "#os26-header", "#os26-footer" and
     "#os26-layer" (popups and messages over the page). What the full stylesheet says about the whole document
     (:root, html, body) lands on those places instead;
   - the old theme's must not restyle our menu: its rules for bare tags (h2, a, div:empty…) and for class names that
     happen to be ours too are rolled back inside our places (RESET below), and the id in front of every rule of
     ours outranks its class rules.

   Used by scripts/shopify-theme.mjs, which also refuses a result with a rule that is not tied to our places. */
import postcss from "postcss";

export const PLACES = ["#os26-header", "#os26-footer", "#os26-layer"];
const SCOPE = `:is(${PLACES.join(", ")})`;

/* Inside our places every element starts from the browser's own defaults, as on the redesign's own pages, where no
   other stylesheet exists. ":where" keeps these rules as weak as a bare id, so each rule of ours that follows wins.
   Pictures and drawings are left out: "revert" would also drop the width, height and colours written in their tags. */
const RESET = `/* Written by scripts/scope-chrome-css.mjs. Do not edit by hand. */
${PLACES.join(", ")} { all: initial; display: block; }
#os26-layer { display: contents; }
${SCOPE} :where(*:not(svg, svg *, img, picture, source, video)), ${SCOPE} :where(*:not(svg *))::before, ${SCOPE} :where(*:not(svg *))::after { all: revert; }
`;

const DOC = /^(html|:root|body)(?![\w-])((?:[.#:[](?:[^\s>+~,()]|\([^)]*\))*)*)\s*(.*)$/s;

/** One selector of the full stylesheet → the same selector, tied to our places. null: the rule is dropped.
    "html.has-promo .x" keeps its condition on the document: "html.has-promo :is(places) .x"; a bare ":root" or "body"
    becomes the places themselves. */
export function scopeSelector(sel) {
  let s = sel.trim();
  if (/^#os26-/.test(s)) return null; // layout of the redesign's own pages (shop.css)
  const front = [];
  for (let m = DOC.exec(s); m; m = s && DOC.exec(s)) {
    if (m[2]) front.push(`${m[1] === ":root" ? "html" : m[1]}${m[2]}`);
    s = m[3].replace(/^[>+~]\s*/, "");
  }
  return [...front, SCOPE, s].filter(Boolean).join(" ");
}

export function scopeChromeCss(css) {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    let up = rule.parent;
    while (up && up.type !== "root") { if (up.type === "atrule" && /keyframes$/.test(up.name)) return; up = up.parent; }
    const kept = rule.selectors.map(scopeSelector).filter(Boolean);
    if (!kept.length) { rule.remove(); return; }
    rule.selectors = kept;
  });
  return RESET + root.toString();
}
