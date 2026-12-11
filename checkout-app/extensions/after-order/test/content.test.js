// What the thank-you page says for real store products (titles and product types as in the admin, 2026-12-11).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { plan, machineOf, PROCESS, DELIVER } from "../src/content.js";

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
  assert.equal(plan([LENS, LB], CA), null);
  assert.equal(machineOf(LENS), null);
});

test("XRF Gen2: name, air-cooled, X warranty, X guides, policy days", () => {
  const p = plan([XRF2], CA);
  assert.match(p.lead, /^Your XRF Gen2 ships by freight truck/);
  assert.match(p.steps[1].text, new RegExp(`${PROCESS[0]}–${PROCESS[1]} business days`));
  assert.match(p.steps[4].text, new RegExp(`${DELIVER[0]}–${DELIVER[1]} business days on average`));
  assert.match(p.ready[0].text, /air-cooled/);
  assert.match(p.help.warranty, /3 years on mechanical/);
  assert.deepEqual(p.ready[3].links.map((l) => l[1]), ["X Series setup guides"]);
  assert.equal(p.help.training, true);
  assert.doesNotMatch(p.ready[2].text, /license is on this order/);
});

test("LightBurn and training in the order change the software card and drop the training offer", () => {
  const p = plan([XRF2, LB, TRAIN], CA);
  assert.match(p.ready[2].text, /Your LightBurn Pro license is on this order/);
  assert.equal(p.help.training, false);
});

test("Hydra 16: no curbside, plan the unloading; not called air-cooled", () => {
  const p = plan([H16], CA);
  assert.equal(p.steps[3].title, "Plan the unloading");
  assert.match(p.steps[3].text, /loading dock or a forklift with extended forks/);
  assert.doesNotMatch(all(p), /liftgate/);
  assert.doesNotMatch(p.ready[0].text, /air-cooled|chiller/);
});

test("Hydra 7 Gen2 is RF only: air-cooled, liftgate delivery", () => {
  const p = plan([H7], CA);
  assert.match(p.ready[0].text, /air-cooled/);
  assert.match(p.steps[3].text, /liftgate/);
});

test("Cobra: chiller sold separately, 1-year warranty, Cobra manual", () => {
  const p = plan([COBRA], CA);
  assert.match(p.ready[0].text, /Cobra needs a water chiller \(sold separately\)/);
  assert.match(p.help.warranty, /^Warranty on your Cobra 10: 1 year/);
  assert.equal(p.ready[3].links[0][1], "Cobra user manual");
});

test("XT is glass: no air-cooled promise", () => {
  assert.doesNotMatch(plan([XT], CA).ready[0].text, /air-cooled/);
});

test("two different machines: plural words, both guides, no single warranty line", () => {
  const p = plan([XRF2, VG], CA);
  assert.match(p.lead, /^Your machines ship by freight truck/);
  assert.equal(p.help.warranty, null);
  assert.equal(p.ready[3].links.length, 2);
  assert.match(p.ready[0].text, /air-cooled/); // both are RF only
});

test("no promise the store doesn't make", () => {
  const text = all(plan([XRF2], CA)) + all(plan([H16], CA)) + all(plan([COBRA], CA));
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
  const p = plan([line(999, "Laser")], CA);
  assert.match(p.lead, /^Your machine ships/);
  assert.equal(p.help.warranty, null);
  assert.equal(p.ready[3].links[0][1], "OneLaser knowledge base");
});

test("lower 48: the policy's usual times, with the in-stock condition and backorders named; never a date for this order", () => {
  const all = JSON.stringify(plan([XRF2], CA).steps);
  assert.match(all, /In-stock machines are usually processed in 2–4 business days; backorders/);
  assert.match(all, /lower 48 states, delivery takes 3–12 business days on average after it ships/);
  assert.doesNotMatch(all, /48 hours|will arrive|arrives on/);
  assert.ok(plan([XRF2], CA).steps.slice(1).every((x) => !x.when || /Before dispatch/.test(x.when)), "no step heading gives this order a time");
});

test("Hawaii: quote first, about 14 business days after it ships, no lower-48 days", () => {
  const p = plan([H16], { countryCode: "US", provinceCode: "HI" });
  assert.equal(p.steps[1].title, "Your shipping quote");
  assert.match(JSON.stringify(p.steps), /about 14 business days after it ships/);
  assert.doesNotMatch(JSON.stringify(p.steps), /3–12|2–4/);
});

test("outside the U.S., in a territory, no address or no state: no delivery days", () => {
  for (const a of [{ countryCode: "CA", provinceCode: "ON" }, { countryCode: "US", provinceCode: "PR" }, undefined, { countryCode: "US" }]) {
    assert.doesNotMatch(plan([XRF2], a).steps.at(-1).text, /business days/);
  }
});

test("both policies are always linked", () => {
  assert.deepEqual(plan([XRF2], CA).policy.map((x) => x[1]), ["Shipping Policy", "Pre-order & Backorder Policy"]);
});
