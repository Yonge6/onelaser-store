/* "What you need to run it" and the cost box on the machine pages (src/shopify/pdp.js).
   - The list is to read, priced: it never puts anything in the cart. Adding from it was built and then taken out by the
     user (12-18, "去掉弹窗加购") after GPT's review blocked it three rounds running: every retry rule after a failed or
     unanswered add left a way to charge a part twice. The page's own Add to Cart is the only way in.
   - The machine counted is the variant the ticked options name (pickVariant, in the "<cart-math>" block, run here on its
     own); a variant id that matches nothing once made the page redraw forever.
   Run by npm run theme. */
import { readFileSync } from "node:fs";

const fails = [];
const js = readFileSync("src/shopify/pdp.js", "utf8");
const at = js.indexOf("/* <cart-math>"), end = js.indexOf("/* </cart-math> */");
if (at < 0 || end < at) fails.push('src/shopify/pdp.js has no "<cart-math>" block (pickVariant): keep it there, where it can be run on its own');
else {
  const { pickVariant } = new Function(js.slice(at, end) + "\nreturn { pickVariant };")();
  const V = [
    { id: 1, options: ["Hydra 13 Pro - 70W RF"] },
    { id: 2, options: ["Hydra 13 Hybrid - 38W RF + 130W DC"] },
    { id: 3, options: ["Red", "Large"] },
    { id: 4, options: ["Large", "Red"] },
  ];
  const same = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) fails.push(`${what}: got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); };
  same(pickVariant(V, ["Hydra 13 Hybrid - 38W RF + 130W DC"], 1)?.id, 2, "the ticked option wins over the form's id, which follows a moment later");
  same(pickVariant(V, ["Large", "Red"], 0)?.id, 4, "options are matched in their order");
  same(pickVariant(V, ["Blue"], 1), null, "ticked options that match no variant: no variant (and so nothing counted, nothing redrawn)");
  same(pickVariant(V, [], 2)?.id, 2, "nothing ticked: the form's variant");
  same(pickVariant(V, [], 99), null, "a form id that matches nothing: no variant");
}
// the list adds nothing to the cart
if (/cart\/add/.test(js.replace(/form\[action\*="\/cart\/add"\]/g, ""))) fails.push("src/shopify/pdp.js sends something to the cart (cart/add): the needs list is to read only; the page's own Add to Cart adds the machine (the user, 12-18)");
if (/os26-needs-(add|buy|tick)/.test(js + readFileSync("src/shopify/pdp.css", "utf8"))) fails.push("the needs list has tick boxes or an add button again (os26-needs-add / -buy / -tick): it is to read only (the user, 12-18)");
// how the cost box counts
const need = [
  [/if \(!product\) \{ productOnce\(\)\.then\(\(j\) => j && then\(\)\); return null; \}\n\s*const v = pickVariant\(product\.variants, picked, variantId\(\)\);\n\s*if \(!v\) return null;/, "count() waits only for the product to load; a variant that matches nothing is not asked again (it redrew forever)"],
  [/if \(tries\[handle\] < 3\)/, "a part price that fails is asked again a few times, not forever"],
];
for (const [re, what] of need) if (!re.test(js)) fails.push(`src/shopify/pdp.js: ${what}`);
if (fails.length) { console.error(`\n[needs list] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-needs-cart.mjs)`); process.exit(1); }
console.log("needs list: to read only, nothing sent to the cart; variant picking holds in 5 cases; the cost box never redraws forever");
