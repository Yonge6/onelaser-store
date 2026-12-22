/* What the laser settings page sells beside the numbers (the user, 12-22: "这个页面重点就是给配件和材料带流量").
   jobShop: up to four things under the table, for the picked machine, laser and material. gearFor: the accessories of the
   picked machine. Only what `fits` in site.js lists for every version of that machine with that laser; prices, stock and
   versions come from the store's own data (products), a product it does not hold is not shown.
   scripts/check-laser-settings.mjs runs both for every machine, laser and material. */
import { fits } from "./site.js";
import { VERSION_FOR } from "./supplies.js";
import { lowestOption } from "../shopify/shop.js";

const ROTARY = "multi-function-rotary-axis-57-motor", OMNI = "piburn-omni-for-onelaser", LENS = "2-inch-focal-lens-laser-engraver";
const SHEETS = ["makerdepot-1-5mm-heritage-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting", "1-8-frosted-matte-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting", "1-8-glitter-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting"];
/** The materials the store sells: the material's name in the tables → the products' category. */
export const SOLD = { Acrylic: "acrylic", Leatherette: "leatherette" };
/* Cups, mugs and glasses turn on a rotary. */
export const ROUND = new Set(["Powder-Coated Tumblers", "Powdercoated Tumblers", "Ceramic", "Glass"]);

/** The families of MACHINE_FITS (site.js) a picked machine and laser can be: a Hydra with a 70W RF is a Gen2 Pro, any other Hydra a Gen2 Hybrid or a Gen1. */
export const familiesOf = (machineId, laserId) => (/^x/.test(machineId) ? ["x"] : machineId === "vertigo" ? ["vertigo"] : /^cobra/.test(machineId) ? ["cobra"] : laserId === "70w" ? ["hg2rf"] : ["hg2hy", "hg1"]);
const goesOn = (handle, families) => families.every((f) => fits[handle]?.includes(f));
/* Lasers a product is not rated for: the lens's page says "Recommended Power Rating: <150W". */
const NOT_RATED = { [LENS]: ["150w"] };

/** The one gate for everything this page offers: the store's product with only the versions that go with this machine and
    are in stock (VERSION_FOR in supplies.js), its price that of those versions; null when it does not fit the machine, is not
    rated for the laser, or no such version is left. */
export function goods(products, handle, machineId, laserId) {
  const product = products.find((p) => p.handle === handle && p.available), families = familiesOf(machineId, laserId);
  if (!product || NOT_RATED[handle]?.includes(laserId)) return null;
  if (product.kind !== "material" && !goesOn(handle, families)) return null;
  const variants = product.variants.filter((v) => v.available && families.every((f) => !VERSION_FOR[handle]?.[f] || VERSION_FOR[handle][f].includes(v.title)));
  if (!variants.length) return null;
  const cheapest = lowestOption(variants);
  return { ...product, variants, price: cheapest.price, compareAt: cheapest.compareAt, priceVaries: new Set(variants.map((v) => v.price)).size > 1 };
}

/** The store's focal lens in this size (`2"`) for this machine and laser, as { product, option }; null when there is none. */
export function lensFor(products, machineId, laserId, size) {
  const product = goods(products, LENS, machineId, laserId), option = product?.variants.find((v) => v.title.startsWith(`${size} for`));
  return option ? { product, option } : null;
}

export function jobShop(products, { machineId, laserId, material, rows = [] }) {
  const list = [];
  const put = (handle) => { const product = goods(products, handle, machineId, laserId); if (product && !list.some((x) => x.product.handle === handle)) list.push({ product }); };
  const sizes = [...new Set(rows.filter((r) => r[1] === "Cutting" && r[2] !== "x").map((r) => r[6]))];
  const lens = sizes.map((s) => lensFor(products, machineId, laserId, s)).find(Boolean);
  if (SOLD[material]) products.filter((p) => p.kind === "material" && p.category === SOLD[material] && p.available).slice(0, lens ? 3 : 4).forEach((p) => put(p.handle)); // one place stays for the lens
  if (ROUND.has(material)) { put(ROTARY); put(OMNI); }
  if (lens) list.push(lens);
  SHEETS.forEach(put);
  return list.slice(0, 4);
}

export function gearFor(products, machineId, laserId) {
  const x = /^x/.test(machineId);
  const list = machineId === "vertigo" ? ["filtrabox-micro", "lightburn-software-pro-license-key", "filtrabox-compact-x", "engineer-1-on-1-training-support"] : [ROTARY, OMNI, x ? "filtrabox-micro" : "filtrabox-compact-x", LENS,
    ...(laserId !== "38w" && laserId !== "70w" ? ["onelaser-industrial-chiller-for-hydra-laser-engraver"] : []),
    ...(machineId === "xrf" ? ["onelaser-x-series-riser-base", "onelaser-automatic-conveyor-feeder"] : []),
    "lightburn-software-pro-license-key", "air-assist-for-laser-engraver-cutter", "mirror-mounting-bracket-replacement-kit",
  ];
  return list.map((h) => goods(products, h, machineId, laserId)).filter(Boolean).slice(0, 8);
}

/** The sheets the store sells; for VertiGo, which turns round pieces, only the leatherettes that wrap around a cup (as DRAWER_MATERIALS in site.js). */
export const sheetsFor = (products, machineId) => products.filter((p) => p.kind === "material" && p.available && (machineId !== "vertigo" || p.category === "leatherette"));
