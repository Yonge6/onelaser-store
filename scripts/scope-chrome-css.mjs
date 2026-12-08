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
   Drawings (svg) are left out, and pictures get only the properties the old theme sets on every img: a full "revert"
   would also drop the width, height and colours written in their tags.
   The old theme forces "box-sizing: border-box !important" on everything, pseudo-elements included. Our own pages
   have border-box on elements (our "*" rule) and the default on pseudo-elements; the few rules of ours that say
   otherwise are marked important in scopeChromeCss so they still win.
   The Christmas campaign layout forces "font-style: normal !important" on everything ("body.xmas26 *"): slanted tags
   get their default back here, and our own font-style rules are marked important the same way. */
const RESET = `/* Written by scripts/scope-chrome-css.mjs. Do not edit by hand. */
${PLACES.join(", ")} { all: initial; display: block; }
#os26-layer { display: contents; }
${SCOPE} :where(*:not(svg, svg *, img, picture, source, video)), ${SCOPE} :where(*:not(svg *))::before, ${SCOPE} :where(*:not(svg *))::after { all: revert; }
${SCOPE} :where(img, video) { width: revert; height: revert; max-width: revert; object-fit: revert; object-position: revert; border-style: revert; vertical-align: revert; }
${SCOPE} *::before, ${SCOPE} *::after { box-sizing: content-box !important; }
${SCOPE} :where(i, em, cite, var, dfn, address) { font-style: italic !important; }
`;
/* Said about the whole document in the full stylesheet; on a place of ours inside someone else's page they would clip
   or move it. */
const PAGE_ONLY = /^(overflow(-[xy])?|overscroll-behavior(-[xy])?|scroll-behavior|margin|min-height)$/;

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
    for (let up = rule.parent; up && up.type !== "root"; up = up.parent) if (up.type === "atrule" && /keyframes$/.test(up.name)) return;
    const kept = rule.selectors.map(scopeSelector).filter(Boolean);
    if (!kept.length) { rule.remove(); return; }
    rule.selectors = kept;
    if (kept.every((k) => k.endsWith(SCOPE))) rule.walkDecls((d) => { if (PAGE_ONLY.test(d.prop)) d.remove(); }); // a rule about the document itself
    let sized = false;
    rule.walkDecls("box-sizing", (d) => { d.important = true; sized = true; });
    if (!sized) rule.walkDecls("all", (d) => { if (/^(unset|initial)$/.test(d.value)) d.after({ prop: "box-sizing", value: "content-box", important: true }); });
    rule.walkDecls("font-style", (d) => { d.important = true; });
    if (!rule.nodes.length) rule.remove();
  });
  return RESET + root.toString();
}
