/* "What you need to run it" and the cost box on the machine pages (src/shopify/pdp.js).
   - The list buys with one button (the user, 12-20: "做一键全部加购，可选配件默认不勾"). Adding part by part was built and taken out
     on 12-18 after three blocked reviews: every retry rule left a way to charge a part twice. So the rule here is that the
     store is asked ONE time for everything together and never again, whatever it answers; what the cart holds already is
     not added; and no extra is ticked beforehand. buyOnce, toAdd and answerOf (the "<cart-math>" block) are run here on
     their own against a make-believe store that is slow, refuses, loses its answer or changes meanwhile.
   - The filter offered is the one its own page names for the machine's size (the Micro is for desktop lasers).
   - The machine counted is the variant the ticked options name (pickVariant); a variant id that matches nothing once made
     the page redraw forever.
   Run by npm run theme. */
import { readFileSync } from "node:fs";
import { FILTRA_FOR } from "../src/data/supplies.js";

const fails = [];
const js = readFileSync("src/shopify/pdp.js", "utf8");
const at = js.indexOf("/* <cart-math>"), end = js.indexOf("/* </cart-math> */");
if (at < 0 || end < at) fails.push('src/shopify/pdp.js has no "<cart-math>" block (pickVariant): keep it there, where it can be run on its own');
else {
  const { pickVariant, toAdd, buyOnce, answerOf, heldFrom, coolerCost, partCost } = new Function(js.slice(at, end) + "\nreturn { pickVariant, toAdd, buyOnce, answerOf, heldFrom, coolerCost, partCost };")();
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

  // one purchase against a store that keeps its own cart
  const HYDRA = { id: 11, quantity: 1 }, CHILLER = { id: 22, quantity: 1 }, LIGHTBURN = { id: 33, quantity: 1 };
  const shop = (start, answer, before) => {
    const cart = { ...start }, sent = [];
    const put = (items) => items.forEach((x) => { cart[x.id] = (cart[x.id] || 0) + x.quantity; });
    return { cart, sent, io: {
      cart: async () => { before?.(cart); return answer === "cart down" ? null : { ...cart }; },
      add: async (items) => { sent.push(items); if (answer === "ok" || answer === "unknown") put(items); return answer; },
    } };
  };
  const run = async (what, want, drawn, s, end, cart, times) => {
    const got = await buyOnce(want, drawn, s.io);
    same(got, end, `${what}: the outcome`);
    same(s.cart, cart, `${what}: the cart afterwards`);
    same(s.sent.length, times, `${what}: requests sent to the store`);
  };
  await run("an empty cart", [HYDRA, CHILLER, LIGHTBURN], {}, shop({}, "ok"), "ok", { 11: 1, 22: 1, 33: 1 }, 1);
  await run("LightBurn in the cart already", [HYDRA, LIGHTBURN], { 33: 1 }, shop({ 33: 1 }, "ok"), "ok", { 11: 1, 33: 1 }, 1);
  await run("two machines, one chiller in the cart", [{ id: 11, quantity: 2 }, { id: 22, quantity: 2 }], { 22: 1 }, shop({ 22: 1 }, "ok"), "ok", { 11: 2, 22: 2 }, 1);
  await run("everything in the cart", [HYDRA], { 11: 1 }, shop({ 11: 1 }, "ok"), "nothing", { 11: 1 }, 0);
  await run("the store refuses", [HYDRA, CHILLER], {}, shop({}, "refused"), "refused", {}, 1);
  await run("the answer is lost", [HYDRA, CHILLER], {}, shop({}, "unknown"), "unknown", { 11: 1, 22: 1 }, 1);
  await run("the cart cannot be read", [HYDRA], {}, shop({}, "cart down"), "no-cart", {}, 0);
  await run("added in another tab meanwhile", [HYDRA], {}, shop({}, "ok", (c) => { c[11] = 1; }), "changed", { 11: 1 }, 0);
  // gpt-review 12-20 (blocked): a second Hybrid of another size took the first one's chiller for its own
  const H13 = { variant_id: 13, quantity: 1, handle: "hydra-13-gen-2-70w-rf-co2-dual-laser-machine", variant_title: "Hydra 13 Hybrid - 38W RF + 130W DC" }, COOLER = { variant_id: 22, quantity: 1, handle: "onelaser-industrial-chiller-for-hydra-laser-engraver" };
  const H16 = [{ id: 16, quantity: 1 }, CHILLER];
  same(toAdd(H16, heldFrom([H13, COOLER], 22, 16)), H16, "another Hybrid and its chiller in the cart: this one needs its own");
  same(toAdd(H16, heldFrom([{ ...H13, variant_title: "Hydra 13 Pro - 70W RF" }, COOLER], 22, 16)), [{ id: 16, quantity: 1 }], "a Pro in the cart needs no chiller: the one there is free");
  same(toAdd(H16, heldFrom([{ variant_id: 5, quantity: 2, handle: "cobra-10-100w-co2-laser-engraver-cutter" }, { ...COOLER, quantity: 3 }], 22, 16)), [{ id: 16, quantity: 1 }], "two Cobras and three chillers: one is free");
  same(toAdd(H16, heldFrom([{ variant_id: 77, quantity: 1, handle: "cw-5200-industrial-water-chiller" }], 22, 16)), [{ id: 16, quantity: 1 }], "a CW-5200 in the cart cools this machine: no second chiller");
  same(toAdd(H16, heldFrom([{ variant_id: 16, quantity: 1, handle: "hydra-16-gen-2-x", variant_title: "Hybrid" }, COOLER], 22, 16)), [], "this machine and its chiller in the cart already");
  // gpt-review 12-21 (blocked): a chiller in the cart is counted at its own price, a missing one at the store's
  const CW = { variant_id: 77, quantity: 1, handle: "cw-5200-industrial-water-chiller", final_price: 55900 }, COBRA = { variant_id: 5, quantity: 1, handle: "cobra-10-100w-co2-laser-engraver-cutter" };
  same(coolerCost([CW], 22, 8, 1, 699), 559, "a CW-5200 in the cart: its price, not a new chiller's");
  same(coolerCost([CW], 22, 8, 2, 699), 1258, "two machines, one CW-5200 in the cart: one of each price");
  same(coolerCost([COBRA, CW], 22, 8, 1, 699), 699, "the CW-5200 in the cart cools the Cobra there: this machine needs a new one");
  const LB = { variant_id: 33, quantity: 1, handle: "lightburn-software-pro-license-key", final_price: 14900 };
  same([partCost([LB], 33, 1, 199), partCost([], 33, 1, 199), partCost([LB], 33, 2, 199)], [149, 199, 348], "a discounted extra in the cart counts at the cart's price, a missing one at the store's (gpt-review 12-21)");
  same(coolerCost([], 22, 8, 1, 699), 699, "an empty cart: the store's price");
  same(toAdd([HYDRA], { 11: 5 }), [], "more in the cart than asked for: nothing to add, nothing taken away");
  same([[200, { items: [] }], [200, { status: 422, errors: "x" }], [422, { status: 422 }], [503, null], [200, null]].map(([a, b]) => answerOf(a, b)), ["ok", "refused", "refused", "unknown", "unknown"], "what the store's answers mean");
}
if (!/const cooling = !c\.hybrid \|\|/.test(js) || !/usd\(c\.sum - c\.chiller \+ cooling \+/.test(js)) fails.push("src/shopify/pdp.js: the list's subtotal counts the chiller by coolerCost (what the cart holds at its own price)");
// the cost box and the list count from the same cart, by the same function (gpt-review 12-21, blocked: $5,197 beside $5,057)
if ((js.match(/\bcoolerCost\(/g) || []).length !== 2 || !/each: partCost\(items, info\.id, 1, info\.price\)/.test(js) || !/cartHeld = first;/.test(js)) fails.push("src/shopify/pdp.js: the cost box (count) and the list (needsPanel) both count the chiller by coolerCost, from the cart (cartHeld), and an extra by partCost");
// "Free" freight is known by its word, which the page translates: the box vanished in every other language
{
  const free = /const FREE = \/(.+)\/i;/.exec(js)?.[1];
  for (const page of ["hydra-gen2", "xrf-gen2", "vertigo", "cobra", "hydra-gen1"]) for (const code of ["zh", "ja", "de", "es", "fr"]) {
    const list = JSON.parse(readFileSync(`src/locales/pages/${page}/${code}.json`, "utf8"));
    for (const word of [list.Free, list["Free shipping"]]) if (word && !(free && new RegExp(free, "i").test(word))) fails.push(`src/shopify/pdp.js: FREE does not know "${word}" (${page}/${code}.json): the cost box would disappear`);
  }
}
// one way in: a single request, in a single place, from the one button; extras start unticked
const sends = js.match(/cart\/add/g).length - (js.match(/form\[action\*="\/cart\/add"\]/g) || []).length;
if (sends !== 1) fails.push(`src/shopify/pdp.js names cart/add ${sends} times outside the page's form: the needs list sends one request, in addAll`);
if ((js.match(/\baddAll\b/g) || []).length !== 2 || (js.match(/\bbuyOnce\(/g) || []).length !== 1 || (js.match(/\bio\.add\(/g) || []).length !== 1) fails.push("src/shopify/pdp.js: addAll goes to the store only through buyOnce, called in one place (the button), and buyOnce asks once: no second try");
if (!/needsPanel\(panel, c, \{[^}]*\}, first \|\| \[\], new Set\(\), ""\)/.test(js) || /checked = true/.test(js)) fails.push("src/shopify/pdp.js: the needs list opens with no extra ticked (new Set())");
if (!/const none = !!holds && want\.every\(/.test(js) || !/if \(end === "no-cart" \|\| none\)/.test(js)) fails.push("src/shopify/pdp.js: when the store refused and the cart holds nothing of the list, say so and let the button be pressed again, never lead to an empty cart");
if (!/else add\.replaceWith\(toCart\(\)\)/.test(js)) fails.push('src/shopify/pdp.js: after an unanswered request, or a refused one with part of the list in the cart, the button becomes "View cart"; it must not be pressed again');
// gpt-review 12-20 (blocked): a page reloaded while the add was on its way could buy the machine again
if (!/const addAll = \(items\) => \(unsure\(true\), Promise\.race\(/.test(js) || !/if \(end !== "unknown"\) unsure\(false\); return end;/.test(js)) fails.push("src/shopify/pdp.js: addAll must mark the add as unsure before the request leaves, and clear the mark only on an answer");
// gpt-review 12-20 (blocked): with the popup closed while its add was on the way, the page's own button bought a second machine
if (!/sheet\.addEventListener\("cancel", \(e\) => \{ if \(buying\) e\.preventDefault\(\); \}\)/.test(js) || !/closest\("\.os26-sheet-x"\)\) \{\n\s*if \(buying\) return;/.test(js)) fails.push("src/shopify/pdp.js: the popup must not close (cross, backdrop, Esc) while an add is on its way (buying)");
if (!/\|\| !unsure\(\)\) return;\n\s*e\.preventDefault\(\);\n\s*e\.stopImmediatePropagation\(\);/.test(js)) fails.push("src/shopify/pdp.js: after an unanswered add the page's own buy buttons (BUY) must lead to the cart for as long as unsure() holds");
// the filter for the size
const filter = /filter: needs\?\.desk \? "filtrabox-micro" : hydraSize > (\d+) \? "([\w-]+)" : "([\w-]+)"/.exec(js);
if (!filter) fails.push("src/shopify/pdp.js: PARTS_OF.filter must go by the machine's size (hydraSize)");
else for (const size of [7, 9, 13, 16]) { const h = size > Number(filter[1]) ? filter[2] : filter[3]; if (!new RegExp(`Hydra[^;]*\\b${size}\\b`).test(FILTRA_FOR[h]?.[1] || "")) fails.push(`Hydra ${size} is offered ${h}, which suits "${FILTRA_FOR[h]?.[1]}" (FILTRA_FOR, src/data/supplies.js)`); }
// every machine page has its list, and a chiller for each glass tube without one of its own (Cobra, first Hydra, Gen2 Hybrid)
{
  const list = /const NEEDS = (\[[\s\S]*?\n  \]);/.exec(js);
  const NEEDS = list ? new Function(`return ${list[1]}`)() : [];
  const WANT = { "hydra-9-gen-2-70w-rf-co2-dual-laser-machine": "hybrid", "onelaser-hydra-9-laser-engraving-machine": "always", "onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube": "always", "cobra-8-90w-co2-laser-engraver-cutter": "always", "cobra-10-100w-co2-laser-engraver-cutter": "always", "cobra-14-130w-co2-laser-engraver-cutter": "always",
    "onelaser-xrf-desktop-laser-machine": undefined, "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube": undefined, "vertigo-vertical-laser-engraver": undefined, "cobra-galvo-fiber-laser-marking-machine": undefined };
  for (const [handle, glass] of Object.entries(WANT)) {
    const hits = NEEDS.filter(([re]) => re.test(handle));
    if (hits.length !== 1) fails.push(`src/shopify/pdp.js, NEEDS: ${handle} matches ${hits.length} entries, it must be one`);
    else if (hits[0][1].glass !== glass) fails.push(`src/shopify/pdp.js, NEEDS: ${handle}: a water-cooled glass tube needs the chiller in the cost and the list ("glass": ${glass}), it says ${hits[0][1].glass}`);
  }
  for (const h of ["onelaser-industrial-chiller-for-hydra-laser-engraver", "piburn-lite-for-onelaser"]) if (NEEDS.some(([re]) => re.test(h))) fails.push(`src/shopify/pdp.js, NEEDS: ${h} is no machine`);
}
// how the cost box counts
const need = [
  [/if \(!product\) \{ productOnce\(\)\.then\(\(j\) => j && then\(\)\); return null; \}\n\s*const v = pickVariant\(product\.variants, picked, variantId\(\)\);\n\s*if \(!v\) return null;/, "count() waits only for the product to load; a variant that matches nothing is not asked again (it redrew forever)"],
  [/if \(tries\[handle\] < 3\)/, "a part price that fails is asked again a few times, not forever"],
];
for (const [re, what] of need) if (!re.test(js)) fails.push(`src/shopify/pdp.js: ${what}`);
if (fails.length) { console.error(`\n[needs list] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-needs-cart.mjs)`); process.exit(1); }
console.log("needs list: one request for everything, never a second, in 8 purchases; a chiller for every glass tube; extras start unticked; the filter fits the size; the cost box never redraws forever");
