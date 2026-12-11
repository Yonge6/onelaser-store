// What the thank-you page says for real store products (titles and product types as in the admin, 2026-12-11).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { plan, machineOf, stockOf, PROCESS, DELIVER } from "../src/content.js";

// As checkout gives a line: the option title (not the product title), the product id and type.
const line = (id, productType = "Laser", title = "Default Title") => ({ merchandise: { type: "variant", id: `gid://shopify/ProductVariant/${id}0`, title, product: { id: `gid://shopify/Product/${id}`, productType } } });
const CA = { countryCode: "US", provinceCode: "CA" };
const XRF2 = line(7957963440162, "Laser", "38W / XRF Standalone");
const XT = line(7917092405282);
const H16 = line(7917043286050, "Laser", "150W Glass Tube & 38W RF Metal Tube");
const H7 = line(8179133710370);
const COBRA = line(8346224099362);
const VG = line(8116767490082);
const LB = line(7822287863842, "");
const TRAIN = line(8000283639842, "Consultation");
const LENS = line(1, "Optics & Laser Tubes");
const all = (p) => JSON.stringify(p);

test("accessory-only orders keep Shopify's own page", () => {
  assert.equal(plan([LENS, LB], CA, 'in'), null);
  assert.equal(machineOf(LENS), null);
});

test("XRF Gen2: name, air-cooled, X warranty, X guides, policy days", () => {
  const p = plan([XRF2], CA, 'in');
  assert.match(p.lead, /^Your XRF Gen2 ships by freight truck/);
  assert.equal(p.steps[1].when, `${PROCESS[0]}–${PROCESS[1]} business days`);
  assert.equal(p.steps[4].when, `${DELIVER[0]}–${DELIVER[1]} business days on average`);
  assert.match(p.ready[0].text, /air-cooled/);
  assert.match(p.help.warranty, /3 years on mechanical/);
  assert.deepEqual(p.ready[3].links.map((l) => l[1]), ["X Series setup guides"]);
  assert.equal(p.help.training, true);
  assert.doesNotMatch(p.ready[2].text, /license is on this order/);
});

test("LightBurn and training in the order change the software card and drop the training offer", () => {
  const p = plan([XRF2, LB, TRAIN], CA, 'in');
  assert.match(p.ready[2].text, /Your LightBurn Pro license is on this order/);
  assert.equal(p.help.training, false);
});

test("Hydra 16: no curbside, plan the unloading; not called air-cooled", () => {
  const p = plan([H16], CA, 'in');
  assert.equal(p.steps[3].title, "Plan the unloading");
  assert.match(p.steps[3].text, /loading dock or a forklift with extended forks/);
  assert.doesNotMatch(all(p), /liftgate/);
  assert.doesNotMatch(p.ready[0].text, /air-cooled|chiller/);
});

test("Hydra 7 Gen2 is RF only: air-cooled, liftgate delivery", () => {
  const p = plan([H7], CA, 'in');
  assert.match(p.ready[0].text, /air-cooled/);
  assert.match(p.steps[3].text, /liftgate/);
});

test("Cobra: chiller sold separately, 1-year warranty, Cobra manual", () => {
  const p = plan([COBRA], CA, 'in');
  assert.match(p.ready[0].text, /Cobra needs a water chiller \(sold separately\)/);
  assert.match(p.help.warranty, /^Warranty on your Cobra 10: 1 year/);
  assert.equal(p.ready[3].links[0][1], "Cobra user manual");
});

test("XT is glass: no air-cooled promise", () => {
  assert.doesNotMatch(plan([XT], CA, 'in').ready[0].text, /air-cooled/);
});

test("two different machines: plural words, both guides, no single warranty line", () => {
  const p = plan([XRF2, VG], CA, 'in');
  assert.match(p.lead, /^Your machines ship by freight truck/);
  assert.equal(p.help.warranty, null);
  assert.equal(p.ready[3].links.length, 2);
  assert.match(p.ready[0].text, /air-cooled/); // both are RF only
});

test("no promise the store doesn't make", () => {
  const text = all(plan([XRF2], CA, 'in')) + all(plan([H16], CA, 'in')) + all(plan([COBRA], CA, 'in'));
  for (const banned of [/restocking/i, /\d+\s*%/, /support hours/i, /1–2 days before/, /free shipping/i, /guarantee/i]) assert.doesNotMatch(text, banned);
});

test("every icon is one checkout allows", () => {
  const dts = readFileSync(fileURLToPath(new URL("../../../node_modules/@shopify/ui-extensions/src/surfaces/checkout/components/Icon.d.ts", import.meta.url)), "utf8");
  const start = dts.indexOf("CHECKOUT_AVAILABLE_ICONS");
  const allowed = new Set([...dts.slice(start, start + 6000).matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]));
  const src = readFileSync(fileURLToPath(new URL("../src/content.js", import.meta.url)), "utf8") + readFileSync(fileURLToPath(new URL("../src/ThankYou.jsx", import.meta.url)), "utf8");
  const used = [...src.matchAll(/icon: "([\w-]+)"|<s-icon type="([\w-]+)"/g)].map((m) => m[1] || m[2]);
  assert.ok(used.length > 10);
  for (const u of used) assert.ok(allowed.has(u), `icon "${u}" is not available in checkout; pick one from CHECKOUT_AVAILABLE_ICONS in @shopify/ui-extensions Icon.d.ts`);
});

test("a machine the page doesn't know yet (type Laser) still gets the page, general guide, no warranty", () => {
  const p = plan([line(999, "Laser")], CA, 'in');
  assert.match(p.lead, /^Your machine ships/);
  assert.equal(p.help.warranty, null);
  assert.equal(p.ready[3].links[0][1], "OneLaser knowledge base");
});

test("Hawaii: quote first, about 14 business days, no lower-48 days, policy link", () => {
  const p = plan([H16], { countryCode: "US", provinceCode: "HI" }, "in");
  assert.equal(p.steps[1].title, "Your shipping quote");
  assert.equal(p.steps[4].when, "About 14 business days");
  assert.doesNotMatch(JSON.stringify(p.steps), /3–12|2–4|48 hours/);
  assert.ok(p.policy);
});

test("outside the U.S. or in a territory: no day promises", () => {
  for (const a of [{ countryCode: "CA", provinceCode: "ON" }, { countryCode: "US", provinceCode: "PR" }]) {
    const p = plan([XRF2], a, "in");
    assert.doesNotMatch(JSON.stringify(p.steps), /business days|48 hours/);
    assert.ok(p.policy);
  }
});

test("address not readable, or a U.S. address without a state: no day promises, policy link", () => {
  for (const a of [undefined, { countryCode: "US" }]) {
    const p = plan([XRF2], a, "in");
    assert.doesNotMatch(JSON.stringify(p.steps), /business days|48 hours/);
    assert.ok(p.policy);
  }
});

test("stock: what is left after the order says in stock or backorder; unknown when the store doesn't say", () => {
  const id = XRF2.merchandise.id;
  assert.equal(stockOf([XRF2, LB], { [id]: 0 }), "in");
  assert.equal(stockOf([XRF2], { [id]: -1 }), "back");
  assert.equal(stockOf([XRF2], { [id]: null }), "unknown");
  assert.equal(stockOf([XRF2], null), "unknown");
});

test("backorder in the lower 48: waiting-for-stock step, no 48-hour or 3–12 promise, backorder policy link", () => {
  const p = plan([XRF2], CA, "back");
  assert.equal(p.steps[1].title, "Waiting for stock");
  assert.doesNotMatch(JSON.stringify(p.steps), /48 hours|3–12|2–4 business/);
  assert.match(p.policy[0], /pre-order-backorder-policy/);
});

test("stock not known in the lower 48: no day promises", () => {
  assert.doesNotMatch(JSON.stringify(plan([H16], CA, "unknown").steps), /business days|48 hours/);
});
