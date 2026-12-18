/* "What you need to run it" on the machine pages (src/shopify/pdp.js): adding the machine and its parts to the cart from
   the list, and the cost box. GPT's review blocked it twice (12-18): a second try after a failed or unanswered add put a
   second chiller in the cart; the machine actually added could differ from the one confirmed (quantity changed while the
   parts were being added); a variant id that matched nothing made the page redraw forever.
   The cart math is one block of plain functions in pdp.js, between "<cart-math>" and "</cart-math>"; this runs it on its
   own, then checks that the page uses it the way that keeps those cases out. Run by npm run theme. */
import { readFileSync } from "node:fs";

const fails = [];
const js = readFileSync("src/shopify/pdp.js", "utf8");
const at = js.indexOf("/* <cart-math>"), end = js.indexOf("/* </cart-math> */");
if (at < 0 || end < at) fails.push('src/shopify/pdp.js has no "<cart-math>" block (pickVariant, stillToAdd): keep the cart math there, where it can be run on its own');
else {
  const { pickVariant, stillToAdd } = new Function(js.slice(at, end) + "\nreturn { pickVariant, stillToAdd };")();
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
  const want = [{ id: 10, qty: 1 }, { id: 11, qty: 1 }];
  same(stillToAdd(want, {}, {}), [{ id: 10, quantity: 1 }, { id: 11, quantity: 1 }], "first try: every part");
  same(stillToAdd(want, {}, { 10: 1 }), [{ id: 11, quantity: 1 }], "the chiller went in, the rest did not: only the rest");
  same(stillToAdd(want, {}, { 10: 1, 11: 1 }), [], "an add whose answer was lost but that went in: nothing again");
  same(stillToAdd(want, { 10: 2 }, { 10: 2 }), [{ id: 10, quantity: 1 }, { id: 11, quantity: 1 }], "a chiller already in the cart before: still one more for this machine");
  same(stillToAdd([{ id: 5, qty: 2 }], {}, { 5: 1 }), [{ id: 5, quantity: 1 }], "two machines confirmed, one in the cart: one more");
}
// how the page uses it
const need = [
  [/const parts = stillToAdd\(plan\.parts, needsBuy\.before, now\);/, "the parts added are only what the cart does not show yet (stillToAdd against the cart before the purchase)"],
  [/if \(!now\) \{ say\(/, "when the cart cannot be read, nothing is sent again"],
  [/String\(form\?\.querySelector\('input\[name="id"\]'\)\?\.value\) !== String\(plan\.machine\.id\) \|\| quantity\(\) !== plan\.machine\.qty/, "the machine is added only when the page still holds the machine and quantity confirmed in the list"],
  [/sheet\.addEventListener\("cancel", \(e\) => \{ if \(sheet\.dataset\.os26Busy\) e\.preventDefault\(\); \}\);/, "the popup cannot be closed with Esc while the cart is being changed"],
  [/if \(sheet\.dataset\.os26Busy\) return; \/\/ adding to the cart/, "the popup cannot be closed by a click while the cart is being changed"],
  [/if \(!product\) \{ productOnce\(\)\.then\(\(j\) => j && then\(\)\); return null; \}\n\s*const v = pickVariant\(product\.variants, picked, variantId\(\)\);\n\s*if \(!v\) return null;/, "count() waits only for the product to load; a variant that matches nothing is not asked again (it redrew forever)"],
  [/if \(tries\[handle\] < 3\)/, "a part price that fails is asked again a few times, not forever"],
];
for (const [re, what] of need) if (!re.test(js)) fails.push(`src/shopify/pdp.js: ${what}`);
if (fails.length) { console.error(`\n[needs list cart] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-needs-cart.mjs)`); process.exit(1); }
console.log("needs list cart: variant picking and add-only-what-is-missing hold in 10 cases; the page locks, checks and never sends twice");
