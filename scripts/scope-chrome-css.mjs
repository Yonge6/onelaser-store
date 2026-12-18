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

export const PLACES = ["#os26-header", "#os26-footer", "#os26-layer", "#os26-compare", "#os26-revs"]; // #os26-compare: "Compare models" on machine pages (sections/os26-compare.liquid); #os26-revs: the owners' reviews on machine pages without their own (sections/os26-pdp-highlights.liquid)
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
/* The booking calendar (Appointo) inside the "book a call" popup brings its own stylesheet, written for the old theme's
   pages: our reset would take it away (":is(#id) …" outranks its class rules), leaving a calendar without its grid, past
   days and time buttons (the user, 12-18: "首页有这个样式"). It is left as its app draws it; our own rules for it still
   apply on top. scripts/check-booking-popup.mjs keeps it out of the reset. */
export const BOOKING = ".appointo-modal-content";
const RESET = `/* Written by scripts/scope-chrome-css.mjs. Do not edit by hand. */
${PLACES.join(", ")} { all: initial; display: block; }
#os26-layer { display: contents; }
${SCOPE} :where(*:not(svg, svg *, img, picture, source, video, ${BOOKING}, ${BOOKING} *)), ${SCOPE} :where(*:not(svg *, ${BOOKING} *))::before, ${SCOPE} :where(*:not(svg *, ${BOOKING} *))::after { all: revert; }
${SCOPE} :where(img, video) { width: revert; height: revert; max-width: revert; object-fit: revert; object-position: revert; border-style: revert; vertical-align: revert; }
${SCOPE} *::before, ${SCOPE} *::after { box-sizing: content-box !important; }
${SCOPE} :where(i, em, cite, var, dfn, address) { font-style: italic !important; }
`;
/* Said about the whole document in the full stylesheet; on a place of ours inside someone else's page they would clip
   or move it. */
const PAGE_ONLY = /^(overflow(-[xy])?|overscroll-behavior(-[xy])?|scroll-behavior|margin|min-height)$/;

/* "body.a:has(.b, .c:not(.d)) .x" → { tag: "body", cond: ".a:has(.b, .c:not(.d))", rest: ".x" }; null when the selector
   does not start with a document tag. Brackets are counted, so what stands inside ":has(…)" stays with the tag. */
function splitDoc(s) {
  const m = /^(html|:root|body)(?![\w-])/.exec(s);
  if (!m) return null;
  let i = m[0].length;
  for (let depth = 0; i < s.length; i += 1) {
    if (s[i] === "(" || s[i] === "[") depth += 1;
    else if (s[i] === ")" || s[i] === "]") depth -= 1;
    else if (!depth && /[\s>+~,]/.test(s[i])) break;
  }
  return { tag: m[1], cond: s.slice(m[0].length, i), rest: s.slice(i).trim() };
}

/** True when a selector written by scopeSelector is tied to our places for real: the places stand outside every
    bracket (inside ":has(…)" they would be a condition, or broken text the browser throws away). */
export function tied(sel) {
  if (PLACES.some((id) => sel.trim().startsWith(id))) return true; // the places themselves (RESET)
  let flat = sel.replaceAll(SCOPE, "\u00a7");
  for (let before = ""; before !== flat; ) { before = flat; flat = flat.replace(/\([^()]*\)|\[[^\[\]]*\]/g, ""); }
  return flat.includes("\u00a7") && !/[()[\]]/.test(flat);
}

/** One selector of the full stylesheet → the same selector, tied to our places. null: the rule is dropped.
    "html.has-promo .x" keeps its condition on the document: "html.has-promo :is(places) .x"; a bare ":root" or "body"
    becomes the places themselves. */
export function scopeSelector(sel) {
  let s = sel.trim();
  if (/^#os26-/.test(s)) return null; // layout of the redesign's own pages (shop.css)
  const front = [];
  for (let d = splitDoc(s); d; d = s && splitDoc(s)) {
    if (d.cond) front.push(`${d.tag === ":root" ? "html" : d.tag}${d.cond}`);
    s = d.rest.replace(/^[>+~]\s*/, "");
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
