/* "What you need to run it" on the machine pages (src/shopify/pdp.js): adding the machine and its parts to the cart from
   the list, and the cost box. GPT's review blocked it twice (12-18): a second try after a failed or unanswered add put a
   second chiller in the cart; the machine actually added could differ from the one confirmed (quantity changed while the
   parts were being added); a variant id that matched nothing made the page redraw forever.
   The cart math is one block of plain functions in pdp.js, between "<cart-math>" and "</cart-math>"; this runs it on its
   own, then checks that the page uses it the way that keeps those cases out. Run by npm run theme. */
import { readFileSync } from "node:fs";

const fails = [];
const flows = [];
const js = readFileSync("src/shopify/pdp.js", "utf8");
const at = js.indexOf("/* <cart-math>"), end = js.indexOf("/* </cart-math> */");
if (at < 0 || end < at) fails.push('src/shopify/pdp.js has no "<cart-math>" block (pickVariant, stillToAdd): keep the cart math there, where it can be run on its own');
else {
  const { pickVariant, stillToAdd, runPurchase } = new Function(js.slice(at, end) + "\nreturn { pickVariant, stillToAdd, runPurchase: typeof runPurchase === \"function\" ? runPurchase : null };")();
  if (typeof runPurchase !== "function") fails.push("the <cart-math> block has no runPurchase(plan, io): the whole purchase must be one routine the checks can run");
  else flows.push(...flowCases(runPurchase));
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
/* Whole purchases against a pretend cart (gpt-review 12-18, third round: the checks above passed while these failed).
   A store: what each request does to the cart; "kept" is the tab's saved "before" (it outlives a reload). */
function flowCases(runPurchase) {
  const M = 1, CH = 10, RO = 11;
  const store = (start = {}) => {
    const cart = { ...start };
    let kept = null;
    const s = {
      cart, sent: [],
      lose: 0, // the next n part requests go in but their answer is lost
      machineLands: Infinity, // at most this many machines of one press go in
      io: (over = {}) => ({
        before: kept,
        cart: async () => ({ ...cart }),
        save: (b) => { kept = b; },
        addParts: async (items) => {
          s.sent.push(JSON.stringify(items));
          for (const it of items) cart[it.id] = (cart[it.id] || 0) + it.quantity;
          if (s.lose > 0) { s.lose -= 1; return "unknown"; }
          return "ok";
        },
        buyMachine: async (qty) => { s.sent.push(`machine x${qty}`); cart[M] = (cart[M] || 0) + Math.min(qty, s.machineLands); return true; },
        ...over,
      }),
      reload: () => { /* a new page: the tab keeps "kept" */ },
    };
    return s;
  };
  const out = [];
  const expect = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) out.push(`${what}: cart ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
  return [async () => {
    // normal: everything once
    let s = store();
    await runPurchase({ machine: { id: M, qty: 1 }, parts: [{ id: CH, qty: 1 }] }, s.io());
    expect("one try, nothing goes wrong", s.cart, { 10: 1, 1: 1 });
    // the chiller went in but its answer was lost; the buyer ticks the rotary too and tries again
    s = store();
    s.lose = 1;
    const r1 = await runPurchase({ machine: { id: M, qty: 1 }, parts: [{ id: CH, qty: 1 }] }, s.io());
    if (r1 !== "unknown") out.push(`a lost answer is reported as "${r1}", expected "unknown"`);
    await runPurchase({ machine: { id: M, qty: 1 }, parts: [{ id: CH, qty: 1 }, { id: RO, qty: 1 }] }, s.io());
    expect("lost answer, then the rotary ticked and a second try", s.cart, { 10: 1, 11: 1, 1: 1 });
    // the same, with a reload of the page between the tries
    s = store();
    s.lose = 1;
    await runPurchase({ machine: { id: M, qty: 1 }, parts: [{ id: CH, qty: 1 }] }, s.io());
    s.reload();
    await runPurchase({ machine: { id: M, qty: 1 }, parts: [{ id: CH, qty: 1 }] }, s.io());
    expect("lost answer, reload, second try", s.cart, { 10: 1, 1: 1 });
    // two machines confirmed, only one went in; a second try adds the one missing
    s = store();
    s.machineLands = 1;
    await runPurchase({ machine: { id: M, qty: 2 }, parts: [{ id: CH, qty: 2 }] }, s.io());
    s.machineLands = Infinity;
    await runPurchase({ machine: { id: M, qty: 2 }, parts: [{ id: CH, qty: 2 }] }, s.io());
    expect("two machines, one went in, second try", s.cart, { 10: 2, 1: 2 });
    if (!s.sent.includes("machine x1")) out.push(`the second try pressed the machine button for ${s.sent.at(-1)}, not for the 1 missing`);
    // a chiller already in the cart from before this purchase: this machine still gets its own
    s = store({ 10: 1 });
    await runPurchase({ machine: { id: M, qty: 1 }, parts: [{ id: CH, qty: 1 }] }, s.io());
    expect("a chiller already in the cart before", s.cart, { 10: 2, 1: 1 });
    // the cart cannot be read: nothing is sent
    s = store();
    const r2 = await runPurchase({ machine: { id: M, qty: 1 }, parts: [{ id: CH, qty: 1 }] }, s.io({ cart: async () => null }));
    if (r2 !== "no-cart" || s.sent.length) out.push("with the cart unreadable something was sent");
    return out;
  }];
}
// how the page uses it
const need = [
  [/const r = await runPurchase\(plan, \{\n\s*before: needsBefore\(\),/, "the popup buys through runPurchase, with the tab's kept \"before\""],
  [/String\(form\?\.querySelector\('input\[name="id"\]'\)\?\.value\) !== String\(plan\.machine\.id\) \|\| !canBuy\(\)\) return false;/, "the machine is added only when the page still holds the machine confirmed in the list"],
  [/if \(quantity\(\) !== qty\) return false;/, "the machine button is pressed only for the number still missing"],
  [/sessionStorage\.setItem\(BEFORE_KEY/, "the cart before an unfinished purchase is kept in the tab, across a reload"],
  [/for \(const x of picks\) x\.box\.disabled = on;/, "the ticks are locked while the cart is changed"],
  [/sheet\.addEventListener\("cancel", \(e\) => \{ if \(sheet\.dataset\.os26Busy\) e\.preventDefault\(\); \}\);/, "the popup cannot be closed with Esc while the cart is being changed"],
  [/if \(sheet\.dataset\.os26Busy\) return; \/\/ adding to the cart/, "the popup cannot be closed by a click while the cart is being changed"],
  [/if \(!product\) \{ productOnce\(\)\.then\(\(j\) => j && then\(\)\); return null; \}\n\s*const v = pickVariant\(product\.variants, picked, variantId\(\)\);\n\s*if \(!v\) return null;/, "count() waits only for the product to load; a variant that matches nothing is not asked again (it redrew forever)"],
  [/if \(tries\[handle\] < 3\)/, "a part price that fails is asked again a few times, not forever"],
];
for (const [re, what] of need) if (!re.test(js)) fails.push(`src/shopify/pdp.js: ${what}`);
for (const run of flows) fails.push(...(await run()));
if (fails.length) { console.error(`\n[needs list cart] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-needs-cart.mjs)`); process.exit(1); }
console.log("needs list cart: 10 cases of the cart math and 6 whole purchases (lost answer, change of ticks, reload, half the machines, chiller already in the cart, unreadable cart) add each thing once");
