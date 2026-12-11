/* What the thank-you page says after an order, worked out from the order's lines alone (no network, no page), so it can be
   tested in Node. Every promise here comes from a store page, read 2026-12-11:
   - Shipping Policy (1laser.com/policies/shipping-policy): orders processed in 2–4 business days; dispatch typically within
     48 hours after processing; lower-48 delivery 3–12 business days on average; LTL freight, most with a liftgate; someone
     must be available to receive and inspect; keep all packaging and contact us when it arrives damaged; Hydra 13 / 16 need
     a loading dock or a forklift with extended forks, and Customer Service emails before dispatch.
   - Refund Policy: report damage immediately, with photos or video.
   - Warranty: the FAQ in src/data/site.js ("What warranty is included?").
   - Installation manuals in the knowledge base: an adequate exhaust is required; grounded outlet with matching voltage;
     Cobra needs a water chiller (not included) on its own circuit.
   - Contact: 626-800-4130, cs@1laser.com (orders), ts@1laser.com (tech support).
   Keep PROCESS / DELIVER in step with SHIP_DAYS in src/data/shipping.js (check-ship-days reads this file too). */

export const PROCESS = [2, 4];
export const DELIVER = [3, 12];

export const SITE = "https://www.1laser.com";
export const PHONE = { label: "626-800-4130", href: "tel:+16268004130" };
export const CS_EMAIL = "cs@1laser.com";
export const TS_EMAIL = "ts@1laser.com";
export const LIGHTBURN_DOWNLOAD = "https://lightburnsoftware.com/pages/download-trial";
export const TRAINING_HANDLE = "engineer-1-on-1-training-support";

const FAMILIES = {
  x: {
    guide: [`${SITE}/blogs/knowledge/x-series`, "X Series setup guides"],
    warranty: "3 years on mechanical parts, 2 years on electrical parts, 1 year on optics and the laser source",
  },
  hydra: {
    guide: [`${SITE}/blogs/knowledge/hydra-series`, "Hydra setup guides"],
    warranty: "3 years on mechanical parts, 2 years on electrical parts, 1 year on optics and the laser source",
  },
  cobra: {
    guide: [`${SITE}/blogs/knowledge/onelaser-cobra-user-manual`, "Cobra user manual"],
    warranty: "1 year on mechanical and electrical parts; optical lenses are not covered",
  },
  vertigo: {
    guide: [`${SITE}/blogs/knowledge/first-time-setup-guide`, "VertiGo setup guide"],
    warranty: "1 year on mechanical and electrical parts, 6 months on the laser source, 1 month on the lens and mirrors",
  },
};

/* Every machine in the store, by product id (admin, 2026-12-11). The thank-you page only gets each line's product id,
   product type and the *option* title ("38W / XRF Standalone"), not the product title, so the id is what says which
   machine it is. A machine added to the store later (product type "Laser") still gets the page, with the general guide
   link and no warranty line, until it is added here. */
const P = (n) => `gid://shopify/Product/${n}`;
export const MACHINES = {
  [P(7830641672226)]: { family: "x", name: "XRF", airCooled: true },
  [P(7957963440162)]: { family: "x", name: "XRF Gen2", airCooled: true },
  [P(7917092405282)]: { family: "x", name: "XT" },
  [P(8116767490082)]: { family: "vertigo", name: "VertiGo", airCooled: true },
  [P(8213191688226)]: { family: "cobra", name: "Cobra 8" },
  [P(8346224099362)]: { family: "cobra", name: "Cobra 10" },
  [P(8346224328738)]: { family: "cobra", name: "Cobra 14" },
  [P(7910668075042)]: { family: "hydra", name: "Hydra 7" },
  [P(7821428719650)]: { family: "hydra", name: "Hydra 9" },
  [P(7910720405538)]: { family: "hydra", name: "Hydra 13", big: true },
  [P(7917043286050)]: { family: "hydra", name: "Hydra 16", big: true },
  [P(8179133710370)]: { family: "hydra", name: "Hydra 7 Gen2", airCooled: true }, // 70W RF only
  [P(8129456963618)]: { family: "hydra", name: "Hydra 9 Gen2" },
  [P(8179134070818)]: { family: "hydra", name: "Hydra 13 Gen2", big: true },
  [P(8179134103586)]: { family: "hydra", name: "Hydra 16 Gen2", big: true },
};
export const LIGHTBURN_ID = P(7822287863842);
export const TRAINING_ID = P(8000283639842);

/** Which machine a line is, or null for anything that is not a machine. */
export function machineOf(line) {
  const m = line?.merchandise;
  const id = m?.product?.id;
  if (!m || m.type !== "variant") return null;
  if (MACHINES[id]) return { big: false, airCooled: false, ...MACHINES[id] };
  return /^laser$/i.test(m.product?.productType || "") ? { family: null, name: "machine", big: false, airCooled: false } : null;
}

/* Where it ships, from the order's shipping address (needs protected-customer-data access; without it the address is
   unknown). The Shipping Policy's days are for the lower 48 states; Alaska and Hawaii are quoted and take about 14
   business days; anywhere else is arranged with the team. */
export function regionOf(address) {
  if (!address?.countryCode) return "unknown";
  if (address.countryCode !== "US") return "other";
  if (!address.provinceCode) return "unknown"; // U.S., but which state is not known
  if (address.provinceCode === "AK" || address.provinceCode === "HI") return "akhi";
  if (["PR", "GU", "VI", "AS", "MP", "UM", "AA", "AE", "AP"].includes(address.provinceCode)) return "other";
  return "lower48";
}

/* Whether every machine was in stock when the order was placed. The page runs after the order took its units, so a
   machine's available quantity now is what was left: 0 or more = it was in stock; below 0 = (part of) it is on backorder
   or pre-order (the store keeps selling those, Pre-order & Backorder Policy: backorders usually 2–10 weeks).
   qty: { variant id: available quantity, or null when the store does not say }. Another order placed in the meantime can
   only make this say "backorder" too early, never the other way round. */
export function stockOf(lines = [], qty) {
  const ids = lines.filter((l) => machineOf(l)).map((l) => l.merchandise.id);
  if (!qty || ids.some((id) => typeof qty[id] !== "number")) return "unknown";
  return ids.some((id) => qty[id] < 0) ? "back" : "in";
}

const span = ([a, b]) => `${a}–${b}`;

/** Everything the page shows, or null when the order has no machine (parcel orders keep Shopify's own page).
    Day ranges are shown only when both are known: the machines were in stock, and it ships to one of the lower 48. */
export function plan(lines = [], address, stock = "unknown") {
  const machines = lines.map(machineOf).filter(Boolean);
  const ids = lines.map((l) => l?.merchandise?.product?.id);
  const hasLightBurn = ids.includes(LIGHTBURN_ID);
  const hasTraining = ids.includes(TRAINING_ID);
  const region = regionOf(address);
  if (!machines.length) return null;

  const one = machines.length === 1 || machines.every((m) => m.name === machines[0].name);
  const name = one ? machines[0].name : "machines";
  const your = one ? `your ${name}` : "your machines";
  const big = machines.some((m) => m.big);
  const families = [...new Set(machines.map((m) => m.family))];
  const known = families.filter(Boolean);

  const days = region === "lower48" && stock === "in";
  const steps = [
    { icon: "check", title: "Order confirmed", when: "Today", text: "Your receipt is on its way to your inbox.", done: true },
    stock === "back"
      ? { icon: "order", title: "Waiting for stock", when: "Backorders usually 2–10 weeks", text: `Part of your order is on backorder or pre-order. We'll email you when ${your} is ready to ship.` }
      : null,
    region === "akhi"
      ? { icon: "order", title: "Your shipping quote", when: "Before it ships", text: `Shipping to Alaska and Hawaii is quoted separately. We email you the rate; ${your} ships once it's paid.` }
      : region === "other"
        ? { icon: "order", title: "Shipping arranged with you", when: "", text: `We contact you by email to arrange shipping for ${your} to your address.` }
        : { icon: "order", title: "Preparing and crating", when: days ? `${span(PROCESS)} business days` : "", text: days ? `We process your order and crate ${your} for freight.` : `We crate ${your} for freight. Your order confirmation email has the latest on when it ships.` },
    { icon: "delivery", title: "On its way", when: days ? "Usually within 48 hours after that" : "", text: "We email you the tracking number." },
    big
      ? { icon: "mobile", title: "Plan the unloading", when: "Before dispatch", text: "Hydra 13 and 16 can't be delivered curbside. Have a loading dock or a forklift with extended forks ready; we'll email you before it ships to arrange it." }
      : { icon: "mobile", title: "The carrier contacts you", when: "", text: "Most deliveries come by freight truck with a liftgate. Answer the carrier's calls and messages so you can agree on a delivery time." },
    {
      icon: "delivered",
      title: "Delivery day",
      when: days ? `${span(DELIVER)} business days on average` : region === "akhi" && stock === "in" ? "About 14 business days" : "",
      text: "Someone must be there to receive and inspect the crate. Check it before you sign, using the list below.",
    },
  ].filter(Boolean);

  const inspect = [
    { icon: "search", title: "Walk around the crate", text: "Look for dents, holes, broken boards or wet spots while the driver is still there." },
    { icon: "clipboard", title: "Count the pieces", text: "Match the number of boxes to the delivery receipt." },
    { icon: "alert-triangle", title: "Write damage on the receipt", text: "Note any damage before you sign, for example “crate damaged.”" },
    { icon: "camera", title: "Take photos and tell us", text: `Send photos or video of the crate and the signed receipt to ${CS_EMAIL} right away. Keep all packaging.` },
  ];

  const cooling = machines.every((m) => m.airCooled)
    ? " Its RF tube is air-cooled, so there's no chiller to set up."
    : machines.some((m) => m.family === "cobra")
      ? " Cobra needs a water chiller (sold separately) on its own circuit."
      : "";
  const guides = known.length ? known.map((f) => FAMILIES[f].guide) : [[`${SITE}/blogs/knowledge`, "OneLaser knowledge base"]];
  if (known.length && families.includes(null)) guides.push([`${SITE}/blogs/knowledge`, "OneLaser knowledge base"]);
  const ready = [
    { icon: "location", title: "Prep your space", text: `Use a stable, level surface in a dry, well-ventilated room near a grounded 3-prong outlet that matches the machine's voltage.${cooling}` },
    { icon: "info", title: "Plan for the smoke", text: "Every OneLaser needs venting: run the exhaust hose outside, or use a fume extractor.", link: [`${SITE}/collections/fume-extractors`, "See fume extractors"] },
    {
      icon: "settings",
      title: "Install your software",
      text: `Works with LightBurn, MakerBoost AI and RDWorks. LightBurn runs on Windows and macOS.${hasLightBurn ? " Your LightBurn Pro license is on this order." : ""}`,
      link: [LIGHTBURN_DOWNLOAD, "Download LightBurn"],
      external: true,
    },
    { icon: "list-bulleted", title: "Read the setup guide", text: "From unboxing to your first project, step by step.", links: guides },
  ];

  const warranty = families.length === 1 && families[0] ? FAMILIES[families[0]].warranty : null;
  const help = {
    title: "Get help from a support engineer",
    text: "Questions about setup, focus or your first settings? Reach OneLaser's U.S.-based support engineers.",
    phone: PHONE,
    email: TS_EMAIL,
    contact: `${SITE}/pages/contact-us`,
    warranty: warranty && `Warranty on ${one ? `your ${name}` : "your machines"}: ${warranty}.`,
    training: !hasTraining,
  };

  const policy = days ? null : stock === "back" ? [`${SITE}/pages/pre-order-backorder-policy`, "Pre-order & Backorder Policy"] : [`${SITE}/policies/shipping-policy`, "Shipping Policy"];
  return { title: "What happens next", policy, lead: `${one ? `Your ${name} ships` : "Your machines ship"} by freight truck, not as a regular package. Here's what to expect.`, steps, inspect, ready, help };
}
