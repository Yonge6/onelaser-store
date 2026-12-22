/* "Our pick for you" under the machine finder, after the result panel on thunderlaserusa.com: what the pick is, how it
   fits the visitor's answers, and a detailed "Good to know" list. No spec table. Every fact comes from the catalog
   (catalog.json), the product pages (stories.json), the Warranty Policy and the Shipping Policy (policies.json):
   - XRF: 1085 × 725 × 268 mm, 127 lb, 110–240V, air-cooled RF up to 30,000 h, 0.07 mm spot, Riser Base → 8.5 in height
     and straight-through feeding.
   - VertiGo: base 630 × 550 mm, 710 mm tall, 64 kg, factory 115V or 220V, 4-inch exhaust hose included, Ø 16–230 mm.
   - Cobra: glass CO₂ (water-cooled), front and rear feed door for stock up to 45 mm thick.
   - Hydra Gen2: 70W RF Pro (air-cooled) or 38W RF + 100/130/150W glass Hybrid; 20 mm pass-through; Hydra 9 is
     1,500 (Pro) or 1,900 (Hybrid) × 1,045 × 1,035 mm; 110V 60Hz / 220V 50Hz; fiber upgrade on 70W only.
   - Shipping Policy: Hydra 13 and 16 need a loading dock or a forklift with extended forks (no residential curbside);
     most deliveries are LTL freight with a liftgate; orders are processed in 2–4 business days after payment (SHIP_DAYS).
   - Warranty Policy: X & Hydra 3/2/1 years; Cobra 1 year (lenses not covered); VertiGo 1 year, 6 months on the laser
     source, 1 month on lens and mirrors. */
import { t, tf } from "../i18n.js";
import { SHIP_VARS } from "../data/shipping.js";
import { byHandle, money as usdText } from "../lib.js";
import { SHOP, cur, lowestOption } from "../shopify/shop.js";
import { M, SIZES, fits, fitsExactly, hasRound, roundFocus } from "./finderRules.js";

/* In the store every price carries the visitor's currency label, as on the cards ("$4,499 USD"). */
const money = (n) => (SHOP ? `${usdText(n)} ${cur()}` : usdText(n));

const fill = (str, vars) => Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), str);
const price = (h) => (byHandle[h] ? money(byHandle[h].price) : "");
/** A machine's price for an upgrade line: "From $12,999" when its versions differ (Pro / Hybrid), so it is never read as the
    price of the version the panel recommends. "" when the product is missing. */
const priceFrom = (h) => (!byHandle[h] ? "" : byHandle[h].priceVaries ? fill(t("from {price}"), { price: price(h) }) : price(h));
/** One option's price, by its variant id (a product whose lowest price is a single part, e.g. the 3-stage filter set);
    "" when the option is missing. */
const optionPrice = (h, id) => { const v = byHandle[h]?.variants?.find((x) => String(x.id) === id); return v ? money(v.price) : ""; };
/* the "3-Stage Filter Pack" option of each FiltraBox filter product */
const FILTER_SET = { "compact-x-filtrabox-replacement-filters": "44489195552802", "expand-x-2-filtrabox-replacement-filters": "44489199026210" };
/* The FiltraBox each machine is matched to in the catalog: Compact X lists the XRF; Expand X-2 is described as made for
   the Hydra series. Cobra and VertiGo have no confirmed match, so the panel sends those visitors to a laser expert. */
const FUME = { xrf: ["filtrabox-compact-x", "compact-x-filtrabox-replacement-filters"], hydra: ["filtrabox-expand-x-2", "expand-x-2-filtrabox-replacement-filters"] };
const short = (h) => (byHandle[h]?.name || "").split(/ [–-] /)[0];
const area = (p) => (p?.specs?.["Work area"] || "").replace(/\s*\(.*\)$/, "");
const SIZE_TEXT = { s: "12 × 12 in.", m: "24 × 12 in.", l: "36 × 24 in.", xl: "51 × 35 in.", xxl: "63 × 39 in." };
const GLASS = { hydra9: "100W", hydra13: "130W", hydra16: "150W" };
const CHILLER = "onelaser-industrial-chiller-for-hydra-laser-engraver";

/** The version of a Hydra the panel recommends for these answers (see the Hybrid / Pro lines in pickFor): "hybrid" when
    the visitor cuts, "pro" when the visitor mostly engraves, null when either fits or the machine has one version. */
export const pickedVersion = (a, key) => (!GLASS[key] ? null : a.work === "cut" || a.work === "both" ? "hybrid" : a.work === "engrave" ? "pro" : null);
/** The product's option of that version (the cheapest in stock of the options whose name says Hybrid / Pro), so the
    result card shows, finances and adds the version it recommends; null when there is no such option. */
export function pickedOption(product, version) {
  if (!product?.variants || !version) return null;
  const re = version === "hybrid" ? /\bhybrid\b/i : /\bpro\b/i;
  const list = product.variants.filter((v) => re.test(v.title || ""));
  return list.length ? lowestOption(list) : null;
}

/** Everything the "Our pick for you" panel says, built from the answers. */
export function pickFor(a, key, alt) {
  const fam = key.replace(/\d+$/, "");
  const top = byHandle[M[key].handle];
  const mats = a.material || [];
  const cuts = a.work === "cut" || a.work === "both";
  const hybrid = !!GLASS[key];
  const rf = fam === "xrf" || fam === "vertigo" || fam === "hydra";

  // the machine alone: the accessories the answers call for are named, with prices, in "Good to know"
  const title = top.name;
  const from = fill(t("Starting at {price}"), { price: money(top.price) });

  const lead =
    fam === "xrf" ? fill(t("A desktop RF laser with a {area} bed. It is air-cooled, so there is no chiller, and it runs on a regular outlet."), { area: area(top) })
    : fam === "vertigo" ? t("An upright RF engraver. Tumblers and bottles stand up on a built-in rotary, from 0.6 to 9 in. in diameter.")
    : fam === "cobra" ? fill(t("A glass-tube CO₂ machine made for cutting: {power} on a {area} bed, at a starter price."), { power: (top.specs?.["Laser source"] || "").split(" ")[0], area: area(top) })
    : key === "hydra7" ? fill(t("Hydra Gen2 in its most compact size: air-cooled 70W RF, 2,000 mm/s and 4G acceleration on a {area} bed."), { area: area(top) })
    : fill(t("Our production machine: 2,000 mm/s, 4G acceleration and 2,000 DPI on a {area} bed. Choose 70W RF (Pro) or 38W RF plus a {glass} glass tube (Hybrid)."), { area: area(top), glass: GLASS[key] });

  // The one line written for this visitor (bold, like the fit line on thunderlaserusa.com).
  let fit = null;
  if (fam === "vertigo") fit = t("Most of your work is round, so VertiGo holds each piece upright. There is no separate rotary to set up or level.");
  else if (a.size) {
    const [w, h] = SIZES[a.size];
    const ratio = (M[key].w * M[key].h) / (w * h);
    const size = SIZE_TEXT[a.size];
    fit = !fitsExactly(M[key], [w, h]) ? fill(t("Your largest piece (up to {size}) is right at the limit of the {area} bed. Measure it before you order, or size up."), { size, area: area(top) })
      : ratio < 1.3 ? fill(t("Your largest piece (up to {size}) fits, but only just. If your pieces may get bigger, size up instead."), { size })
      : ratio >= 2.3 ? fill(t("Your largest piece (up to {size}) fits with room to spare, so you can lay out several at once."), { size })
      : fill(t("Your largest piece (up to {size}) fits inside the {area} bed."), { size, area: area(top) });
  }

  const notes = [];
  const add = (s) => s && notes.push(s);
  // what it cuts and engraves
  if (fam === "xrf" && cuts) add(t("The 38W RF tube is made for engraving. It cuts thin wood, acrylic and leather, but if you cut thick stock every day, a glass tube cuts faster."));
  if (fam === "cobra" && (a.work === "engrave" || mats.includes("photo"))) add(t("Glass tubes engrave at up to 1,000 DPI. For photos and very small text, the RF machines (XRF and Hydra) go to 2,000 DPI."));
  if (hybrid && cuts) add(fill(t("Cutting a lot? Pick the Hybrid: the {glass} glass tube cuts thick stock and the 38W RF tube keeps engraving sharp."), { glass: GLASS[key] }));
  if (hybrid && a.work === "engrave") add(t("Mostly engraving? The 70W RF Pro is the simpler choice: one air-cooled tube and no chiller."));
  if (key === "hydra7" && cuts) add(t("The 70W RF tube cuts with clean edges. For thick stock all day, the larger Hydra Hybrids add a glass tube."));
  // materials
  if (mats.includes("photo") && M[key].dpi >= 2000 && fam !== "vertigo") add(t("Photos and small text stay sharp: 2,000 DPI and a laser spot as small as 0.07 mm."));
  if (mats.includes("coated")) add(t("CO₂ lasers mark coated and anodized metal by removing the coating. Bare steel or aluminum needs a fiber laser.") + (fam === "hydra" ? " " + t("Hydra's 70W RF can take an optional fiber upgrade; the 38W Hybrid cannot.") : ""));
  if (mats.includes("stone")) add(t("Glass, stone, slate and tile take a light, frosted engraving. A CO₂ laser marks them but does not cut them."));
  // round items
  if (hasRound(a) && fam !== "vertigo") {
    if (M[key].tier === 1) add(fill(t("Round items need a rotary, sold separately. The {rotary} ({price}) works as a roller or a chuck. For tall tumblers, the Riser Base ({riser}) raises the work height to 8.5 in."), { rotary: "Multi-Function Rotary", price: price("multi-function-rotary-axis-57-motor"), riser: price("onelaser-x-series-riser-base") }));
    else add(fill(t("Round items need a rotary, sold separately. A roller (PiBurn V, {v}) suits batches of straight tumblers; a chuck (PiBurn Grip, {grip}) holds mugs with handles and tapered shapes; PiBurn OMNI ({omni}) does both."), { v: price("piburn-v-for-onelaser"), grip: price("piburn-grip-for-onelaser"), omni: price("piburn-omni-for-onelaser") }));
    if (roundFocus(a) && !cuts && byHandle[M.vertigo.handle]) add(fill(t("Mostly tumblers? {name} ({price}) has a vertical rotary built in."), { name: byHandle[M.vertigo.handle].name, price: price(M.vertigo.handle) }));
  }
  // fumes
  if (a.vent === "in") {
    const [box, packs] = FUME[fam] || [];
    // the full 3-stage set: the product's lowest price is the pre-filter alone
    const set = optionPrice(packs, FILTER_SET[packs]);
    add(!box || !byHandle[box] ? t("No outside vent? An indoor FiltraBox filters the smoke. Ask a laser expert which size suits your machine and how much you run it.")
      : set ? fill(t("No outside vent? The {name} ({price}) filters the smoke indoors. Its filters need replacing as they fill; a full 3-stage set is {filters}."), { name: short(box), price: price(box), filters: set })
      : fill(t("No outside vent? The {name} ({price}) filters the smoke indoors. Its filters need replacing as they fill."), { name: short(box), price: price(box) }));
  } else if (fam === "vertigo") add(t("VertiGo comes with a 4-inch exhaust hose. Run it to a window or wall vent."));
  else if (a.vent === "out") add(t("Keep the duct to the window or wall short, with few bends, so it pulls the smoke out well."));
  // cooling
  if (fam === "xrf") add(t("Air-cooled RF tube rated for up to 30,000 hours: no chiller and no water lines."));
  if (fam === "vertigo") add(t("Air-cooled RF tube: no chiller and no water lines to set up."));
  if (key === "hydra7") add(t("Air-cooled 70W RF rated for 20,000–30,000 hours: no chiller and no water lines."));
  if (fam === "cobra") add(fill(t("Glass tubes are water-cooled, so plan for a chiller. If one is not in your package, ours is {price}. Keep the room above freezing."), { price: price(CHILLER) }));
  if (hybrid) add(fill(t("The Pro's RF tube is air-cooled. The Hybrid's glass tube is water-cooled: plan for a chiller (ours is {price}) and keep the room above freezing."), { price: price(CHILLER) }));
  // long pieces
  if (a.size && a.size !== "s") {
    if (fam === "xrf") add(t("Longer than 24 in.? With the Riser Base, long boards slide straight through, front to back."));
    if (fam === "cobra") add(t("Long boards up to 45 mm (1.7 in.) thick feed through the front and back doors."));
    if (fam === "hydra") add(t("Longer than the bed? Sheets up to 20 mm (0.8 in.) thick feed through the front-to-back opening."));
  }
  // delivery, space and power
  if (fam === "xrf") add(t("It is 42.7 × 28.5 × 10.6 in. and 127 lb: plan for two people and a sturdy table. It runs on 110–240V, so a standard outlet works."));
  if (fam === "vertigo") add(t("Its base is 24.8 × 21.7 in., it stands 28 in. tall and weighs 141 lb: use a load-rated table and get help lifting it. It is factory-set for 115V or 220V, so confirm the version you need with us."));
  if (key === "hydra9") add(t("The Hydra 9 is about 59 × 41 in. as a Pro and 75 × 41 in. as a Hybrid, and 41 in. tall. Measure doorways and the path to your shop."));
  if (key === "hydra13" || key === "hydra16") add(t("Delivery needs a loading dock or a forklift with extended forks. Hydra 13 and 16 cannot be left at the curb of a home."));
  if (fam === "cobra" || key === "hydra7") add(t("It ships by freight truck with a liftgate. Measure doorways and the path to your shop."));
  if (fam === "hydra") add(t("It comes in 110V and 220V versions. Check that your circuit can carry it, or ask us."));

  // one "what else" box, like "Engrave a lot?" on thunderlaserusa.com
  const link = (h, head, text) => (byHandle[h] && byHandle[h].price ? { handle: h, head, text } : null);
  // a machine is suggested only if the visitor's largest piece fits on it too
  const holds = (k) => !a.size || fits(M[k], SIZES[a.size]);
  const hydraUp = ["hydra9", "hydra13", "hydra16"].find(holds);
  const family = Object.entries(M).filter(([k, m]) => k.replace(/\d+$/, "") === fam && m.w > M[key].w).sort((x, y) => x[1].w - y[1].w)[0];
  const up =
    (fam === "cobra" && hydraUp && (a.work === "engrave" || mats.includes("photo") || a.shop === "high") && link(M[hydraUp].handle, t("Engrave a lot?"), fill(t("The {name} ({price}) engraves at 2,000 mm/s vs 1,200 and 2,000 DPI vs 1,000, and its Hybrid keeps a glass tube for cutting."), { name: byHandle[M[hydraUp].handle]?.name, price: priceFrom(M[hydraUp].handle) })))
    || (fam === "xrf" && a.work === "cut" && holds("cobra8") && link(M.cobra8.handle, t("Cut a lot?"), fill(t("The {name} ({price}) has a 90W glass tube and a 31.5 × 19.7 in. bed."), { name: byHandle[M.cobra8.handle]?.name, price: priceFrom(M.cobra8.handle) })))
    || (fam === "xrf" && a.shop === "high" && holds("hydra7") && link(M.hydra7.handle, t("Running it all day?"), fill(t("The {name} ({price}) has air-cooled 70W RF, 2,000 mm/s and 4G acceleration on a 27.6 × 19.7 in. bed."), { name: byHandle[M.hydra7.handle]?.name, price: priceFrom(M.hydra7.handle) })))
    || (fam === "vertigo" && (!a.size || fitsExactly(M.xrf, SIZES[a.size])) && link(M.xrf.handle, t("Flat pieces too?"), fill(t("VertiGo engraves round items only. The {name} ({price}) covers signs, coasters and cutting boards."), { name: byHandle[M.xrf.handle]?.name, price: priceFrom(M.xrf.handle) })))
    || (family && link(family[1].handle, t("Room to grow?"), fill(t("The {name} ({area}): {price}."), { name: byHandle[family[1].handle]?.name, area: area(byHandle[family[1].handle]), price: priceFrom(family[1].handle) })))
    || (alt && (!alt.key || holds(alt.key)) && link(alt.handle, t("Also worth a look"), fill(t("The {name}: {price}."), { name: alt.name, price: priceFrom(alt.handle) })));

  const warranty =
    fam === "cobra" ? t("Warranty: 1 year on mechanical and electrical parts; lenses are not covered.")
    : fam === "vertigo" ? t("Warranty: 1 year on mechanical and electrical parts, 6 months on the laser source and 1 month on the lens and mirrors.")
    : t("Warranty: 3 years on mechanical parts, 2 years on electrical parts and 1 year on optics and the laser source.");
  const fine = [warranty, tf("Orders are processed within {p1}–{p2} business days after payment; shipping takes extra time.", SHIP_VARS), t("U.S.-based support from laser engineers.")].join(" ");

  return { title, from, lead, fit, notes, up, fine };
}
