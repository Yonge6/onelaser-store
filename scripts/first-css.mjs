/* The part of a stylesheet a page needs before anything can be shown. On a slow phone connection the full stylesheet
   (over 100 KB) kept every page white for 3 to 5 s (measured 12-23); this part is a tenth of it. The full one follows
   without holding the page back (snippets/os26-css.liquid) and the page script waits for it (src/shopify/styled.js).

   A rule stays when it could apply to what the theme prints: every class and id it names is a word somewhere in the
   files that print the page. What stands in brackets (":not(…)", ":has(…)", "[…]") is not looked at, so the rule is
   kept when in doubt. The order of the rules never changes, and the full stylesheet comes right after this one: the page
   looks the same before and after it arrives. */
import postcss from "postcss";
import { readFileSync } from "node:fs";

/* Classes set on <html> or <body> by the layouts and by scripts, not printed in the page's own parts. */
const DOC = ["os26", "js", "no-js", "has-promo", "os26-nopromo", "os26-on"];

/** Every word in the theme files that print a page. A name put together from pieces ("ob-{{ kind }}", "tt_{{ template.suffix }}") counts as every name that starts like it. */
export function wordsOf(files) {
  const words = new Set(DOC);
  const starts = new Set();
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const [w] of text.matchAll(/[\w-]+/g)) words.add(w);
    for (const [, w] of text.matchAll(/([a-zA-Z][\w-]*[-_])\{[{%]/g)) starts.add(w);
  }
  return { has: (w) => words.has(w) || [...starts].some((s) => w.startsWith(s)) };
}

const bare = (sel) => { // without anything in brackets, innermost first
  let s = sel.replace(/\[[^\]]*\]/g, "");
  for (let before = ""; before !== s;) { before = s; s = s.replace(/\([^()]*\)/g, ""); }
  return s;
};
const names = (sel) => [...bare(sel).matchAll(/[.#]((?:\\.|[\w-])+)/g)].map((m) => m[1].replace(/\\/g, ""));
const moving = (node) => node.parent?.type === "atrule" && /keyframes$/.test(node.parent.name);

export function firstCss(css, words) {
  const root = postcss.parse(css);
  root.walkComments((c) => c.remove());
  root.walkRules((rule) => {
    if (moving(rule)) return;
    const kept = rule.selectors.filter((s) => names(s).every((n) => words.has(n)));
    if (!kept.length) rule.remove();
    else if (kept.length < rule.selectors.length) rule.selectors = kept;
  });
  let said = "";
  root.walkDecls((d) => { if (!moving(d.parent)) said += `${d.value} `; });
  root.walkAtRules(/keyframes$/, (a) => { if (!said.includes(a.params)) a.remove(); });
  for (let n = 1; n;) { n = 0; root.walkAtRules((a) => { if (a.nodes && !a.nodes.length) { a.remove(); n += 1; } }); }
  return root.toString();
}
