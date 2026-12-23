/* The store's cart drawer (snippets/cart-drawer.liquid) on the redesign's own pages: the same drawer as on the machine pages
   (the user, 12-23: "配件、材料 的购物车，为什么和其他主页面不一样，统一下"). Those pages do not load the old theme's stylesheets, which
   would restyle everything, so this takes from them the rules the drawer uses and ties each to the drawer.
   Run by hand when the theme's own drawer styles change:
     node scripts/cart-drawer-css.mjs <folder with the theme's assets/ and snippets/> > src/shopify/cart-drawer.css */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";
import { nearest, weight } from "../src/typeScale.js";
import { pseudoElement } from "./css-selector.mjs";

const from = process.argv[2];
const read = (f) => readFileSync(join(from, f), "utf8");
const SHEETS = ["quantity-popover", "base", "new_theme", "component-cart-items", "component-cart-drawer", "component-cart", "component-totals", "component-price", "component-discounts", "onelaser-mobile", "onelaser-responsive-content"];
const snippets = readdirSync(join(from, "snippets")).filter((f) => /^(cart-drawer|os26-cart-|loading-spinner|icon-)/.test(f)).map((f) => read(`snippets/${f}`)).join("\n");
const words = new Set(`${snippets} ${read("assets/cart.js")} ${read("assets/cart-drawer.js")} icon svg-wrapper loading__spinner spinner path no-js js`.match(/[\w-]+/g));
/* what the theme's layout works out from its settings, as a machine page prints it */
const VARS = JSON.parse(readFileSync(new URL("./fixtures/cart-drawer-vars.json", import.meta.url), "utf8"));
const IN = ":is(cart-drawer, cart-drawer *)";

const names = (sel) => [...sel.replace(/:not\([^)]*\)/g, "").matchAll(/[.#]([a-zA-Z_][\w-]*)/g)].map((m) => m[1]);
function tie(sel) {
  const s = sel.trim();
  if (/^(html|body|:root)$/.test(s)) return null;
  if (!names(s).every((n) => words.has(n))) return null;
  const at = pseudoElement(s); // the drawer's mark goes before a pseudo-element, else at the end
  return at < 0 ? s + IN : (at && !/[\s>+~]$/.test(s.slice(0, at)) ? s.slice(0, at) : `${s.slice(0, at)}*`) + IN + s.slice(at);
}
const rem = (v) => v.replace(/(-?\d*\.?\d+)rem\b/g, (_, n) => `${+(n * 10).toFixed(3)}px`); // the theme's rem is 10px, ours is not
const all = postcss.root(), used = new Set();
for (const name of SHEETS) {
  const root = postcss.parse(read(`assets/${name}.css`));
  root.walkComments((c) => c.remove());
  root.walkRules((rule) => {
    for (let up = rule.parent; up && up.type !== "root"; up = up.parent) if (up.type === "atrule" && /keyframes$/.test(up.name)) return;
    const kept = rule.selectors.map(tie).filter(Boolean);
    if (kept.length) rule.selectors = kept; else rule.remove();
  });
  root.walkAtRules("font-face", (r) => r.remove());
  root.walkDecls((d) => {
    d.value = rem(d.value).replace(/calc\(var\(--font-(?:heading|body)-scale\) \* ([\d.]+px)\)/g, "$1");
    // the store's type (docs/ui-spec.md), as src/shopify/oldtype.js gives it to the old pages: one font, the scale's sizes and weights
    if (d.prop === "font-family" || (d.prop === "font-size" && d.value === "inherit")) d.remove();
    else if (d.prop === "font-size" && /^[\d.]+px$/.test(d.value)) d.value = `${nearest(parseFloat(d.value))}px`;
    else if (d.prop === "font-weight" && /^\d+$/.test(d.value)) d.value = String(weight(Number(d.value)));
    else if (d.prop === "color" && /^#(999|999999|aaa|bbb)$/i.test(d.value)) d.value = "#6e6e73"; // too pale to read
  });
  all.append(root.nodes);
}
const text = all.toString();
all.walkAtRules(/keyframes$/, (r) => { if (!new RegExp(`animation[^;]*\\b${r.params}\\b`).test(text)) r.remove(); });
for (let gone = 1; gone; ) { gone = 0; all.walkAtRules((r) => { if (r.nodes && !r.nodes.length) { r.remove(); gone += 1; } }); }
/* values the kept rules, and those values themselves, ask for */
const want = (t) => { for (const m of t.matchAll(/var\((--[\w-]+)/g)) if (!used.has(m[1])) { used.add(m[1]); if (VARS[m[1]]) want(VARS[m[1]]); } };
want(all.toString()); want(snippets);
const vars = [...used].filter((v) => VARS[v]).sort().map((v) => `${v}: ${rem(VARS[v])};`).join(" ");
process.stdout.write(`/* Written by scripts/cart-drawer-css.mjs from the store theme's own stylesheets. Do not edit by hand. */
/* our pages' styles off, inside the drawer */
cart-drawer, cart-drawer :where(:not(svg, svg *, img)) { all: revert; } /* a picture's own width and height count as styles: those stay */
cart-drawer img { display: revert; max-width: revert; }
cart-drawer:is(cart-drawer) { ${vars} box-sizing: border-box; font: 400 16px/1.8 Poppins, Roboto, system-ui, "Segoe UI", sans-serif; letter-spacing: .6px; color: rgba(var(--color-foreground), .75); }
cart-drawer *, cart-drawer *::before, cart-drawer *::after { box-sizing: inherit; }
body.overflow-hidden { overflow: hidden; }
${all.toString().replace(/\n\s*\n+/g, "\n").trim()}
`);
