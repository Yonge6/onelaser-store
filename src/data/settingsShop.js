/* What the laser settings page sells beside the numbers (the user, 12-22: "这个页面重点就是给配件和材料带流量").
   jobShop: up to four things under the table, for the picked machine, laser and material. gearFor: the accessories of the
   picked machine. Only what `fits` in site.js lists for every version of that machine with that laser; prices, stock and
   versions come from the store's own data (products), a product it does not hold is not shown.
   scripts/check-laser-settings.mjs runs both for every machine, laser and material. */
import { fits } from "./site.js";

const ROTARY = "multi-function-rotary-axis-57-motor", OMNI = "piburn-omni-for-onelaser", LENS = "2-inch-focal-lens-laser-engraver";
const SHEETS = ["makerdepot-1-5mm-heritage-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting", "1-8-frosted-matte-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting", "1-8-glitter-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting"];
/** The materials the store sells: the material's name in the tables → the products' category. */
export const SOLD = { Acrylic: "acrylic", Leatherette: "leatherette" };
/* Cups, mugs and glasses turn on a rotary. */
export const ROUND = new Set(["Powder-Coated Tumblers", "Powdercoated Tumblers", "Ceramic", "Glass"]);

/** The families of MACHINE_FITS (site.js) a picked machine and laser can be: a Hydra with a 70W RF is a Gen2 Pro, any other Hydra a Gen2 Hybrid or a Gen1. */
export const familiesOf = (machineId, laserId) => (/^x/.test(machineId) ? ["x"] : machineId === "vertigo" ? ["vertigo"] : /^cobra/.test(machineId) ? ["cobra"] : laserId === "70w" ? ["hg2rf"] : ["hg2hy", "hg1"]);
const goesOn = (handle, families) => families.every((f) => fits[handle]?.includes(f));
const inStock = (products, handle) => products.find((p) => p.handle === handle && p.available);

/** The store's focal lens in this size (`2"`) for this machine, as { product, option }; null when the store has none for it. Its versions name the series: '2" for X Series & Hydra Series'. */
export function lensFor(products, machineId, laserId, size) {
  const product = inStock(products, LENS);
  if (!product || !goesOn(LENS, familiesOf(machineId, laserId))) return null;
  const series = /^x/.test(machineId) ? "X Series" : "Hydra Series";
  const option = product.variants.find((v) => v.available && v.title.startsWith(`${size} for`) && v.title.includes(series));
  return option ? { product, option } : null;
}

export function jobShop(products, { machineId, laserId, material, rows = [] }) {
  const families = familiesOf(machineId, laserId);
  const list = [];
  const put = (handle) => { const product = inStock(products, handle); if (product && !list.some((x) => x.product.handle === handle)) list.push({ product }); };
  const gear = (handle) => goesOn(handle, families) && put(handle);
  const sizes = [...new Set(rows.filter((r) => r[1] === "Cutting" && r[2] !== "x").map((r) => r[6]))];
  const lens = sizes.map((s) => lensFor(products, machineId, laserId, s)).find(Boolean);
  if (SOLD[material]) products.filter((p) => p.kind === "material" && p.category === SOLD[material]).slice(0, lens ? 3 : 4).forEach((p) => put(p.handle)); // one place stays for the lens
  if (ROUND.has(material)) { gear(ROTARY); gear(OMNI); }
  if (lens) list.push(lens);
  SHEETS.forEach(put);
  return list.slice(0, 4);
}

export function gearFor(products, machineId, laserId) {
  const families = familiesOf(machineId, laserId), x = families[0] === "x";
  if (machineId === "vertigo") return ["filtrabox-micro", "lightburn-software-pro-license-key", "filtrabox-compact-x", "engineer-1-on-1-training-support"].filter((h) => goesOn(h, families)).map((h) => inStock(products, h)).filter(Boolean);
  return [ROTARY, OMNI, x ? "filtrabox-micro" : "filtrabox-compact-x", LENS,
    ...(laserId !== "38w" && laserId !== "70w" ? ["onelaser-industrial-chiller-for-hydra-laser-engraver"] : []),
    ...(machineId === "xrf" ? ["onelaser-x-series-riser-base", "onelaser-automatic-conveyor-feeder"] : []),
    "lightburn-software-pro-license-key", "air-assist-for-laser-engraver-cutter", "mirror-mounting-bracket-replacement-kit",
  ].filter((h) => goesOn(h, families)).map((h) => inStock(products, h)).filter(Boolean).slice(0, 8);
}

/** The sheets the store sells; for VertiGo, which turns round pieces, only the leatherettes that wrap around a cup (as DRAWER_MATERIALS in site.js). */
export const sheetsFor = (products, machineId) => products.filter((p) => p.kind === "material" && p.available && (machineId !== "vertigo" || p.category === "leatherette"));
