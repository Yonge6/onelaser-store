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
const ROUND = new Set(["Powder-Coated Tumblers", "Powdercoated Tumblers", "Ceramic", "Glass"]);

/** The families of MACHINE_FITS (site.js) a picked machine and laser can be: a Hydra with a 70W RF is a Gen2 Pro, with the 80W tube a Hydra 7 Gen1, any other a Gen2 Hybrid or a Gen1. */
export const familiesOf = (machineId, laserId) => (/^x/.test(machineId) ? ["x"] : machineId === "vertigo" ? ["vertigo"] : machineId === "cobra" ? ["cobra"] : laserId === "70w" ? ["hg2rf"] : laserId === "80w" ? ["hg1"] : ["hg2hy", "hg1"]);
const goesOn = (handle, families) => families.every((f) => fits[handle]?.includes(f));
/* Lasers a product is not rated for: the lens's page says "Recommended Power Rating: <150W". */
const NOT_RATED = { [LENS]: ["150w"] };

/* Spare glass tubes are made for one size of Hydra each: "C100 (For Hydra 9 Gen1/2 …)". Any other machine or laser gets none. */
const TUBE = "co2-glass-laser-tube", TUBE_FOR = { "hydra 100w": "C100", "hydra 130w": "C130", "hydra 150w": "C150" };
/* VertiGo turns round pieces: only the leatherettes, which wrap around a cup (as DRAWER_MATERIALS in site.js). */
const sheetFits = (product, machineId) => machineId !== "vertigo" || product.category === "leatherette";

/* A version that is less than the product's name and first picture say: how its card calls and shows it. */
const PART_OF = { "Reflective Mirror (For Hydra & X Series)": { name: "Reflective Mirror", picture: /hand-held/ } }; // without the mounting bracket

/** The FiltraBox for this machine, as FILTRA_FOR in supplies.js and the machine pages (src/shopify/pdp.js) say: desktop machines the Micro, Hydra 13 and 16 the Expand X-2, the rest the Compact X.
    A Hydra's glass tube tells its size (130W and 150W: 13 and 16); an RF laser is in every size, so both are offered, each card with the sizes it is for. */
export const filtersFor = (machineId, laserId) => (machineId !== "hydra" ? [[machineId === "cobra" ? "filtrabox-compact-x" : "filtrabox-micro"]]
  : [["filtrabox-compact-x", "Hydra 7 / 9", ["80w", "100w"]], ["filtrabox-expand-x-2", "Hydra 13 / 16", ["130w", "150w"]]].filter(([, , glass]) => /^(38|70)w$/.test(laserId) || glass.includes(laserId)));

/** The one gate for everything this page offers: the store's product with only the versions that go with this machine and
    are in stock (VERSION_FOR in supplies.js), its price that of those versions. option: the only version left, so the card shows,
    names and adds just that one. to: its address, which opens on a version for this machine. null when it does not fit the machine, is not
    rated for the laser, or no such version is left. */
export function goods(products, handle, machineId, laserId) {
  const product = products.find((p) => p.handle === handle && p.available), families = familiesOf(machineId, laserId);
  if (!product || NOT_RATED[handle]?.includes(laserId)) return null;
  if (product.kind === "material" ? !sheetFits(product, machineId) : !goesOn(handle, families)) return null;
  const tube = handle === TUBE ? `${TUBE_FOR[`${machineId} ${laserId}`]} ` : "";
  const variants = product.variants.filter((v) => v.available && v.title.startsWith(tube) && families.every((f) => !VERSION_FOR[handle]?.[f] || VERSION_FOR[handle][f].includes(v.title)));
  if (!variants.length) return null;
  const cheapest = lowestOption(variants), cut = variants.length < product.variants.length;
  const less = cut && variants.length === 1 ? PART_OF[variants[0].title] : null;
  const option = !cut || variants.length > 1 ? null : less ? { ...variants[0], image: product.images.find((u) => less.picture.test(u)) || null } : variants[0];
  const to = `/products/${handle}${cut ? `?variant=${(option || variants[0]).id}` : ""}`;
  return { ...product, name: less?.name || product.name, images: less ? product.images.filter((u) => less.picture.test(u)) : product.images, option, to, variants: option ? [option] : variants, price: cheapest.price, compareAt: cheapest.compareAt, priceVaries: new Set(variants.map((v) => v.price)).size > 1 };
}

/** The store's focal lens in this size (`2"`) for this machine and laser, as { product, option }; null when there is none. */
export function lensFor(products, machineId, laserId, size) {
  const product = goods(products, LENS, machineId, laserId), option = product?.variants.find((v) => v.title.startsWith(`${size} for`));
  return option ? { product: { ...product, to: `/products/${LENS}?variant=${option.id}` }, option } : null;
}

const lensSizes = (rows) => [...new Set(rows.filter((r) => r[1] === "Cutting" && r[2] !== "x").map((r) => r[6]))];
/** Lens sizes the table names that are not made for this machine: the live 38W table is shared with Hydra and says 1.5" and 4",
    X Series takes 2" and 2.5" (VERSION_FOR). The numbers stay; a line under the table says so. */
export function lensesNotFor(machineId, laserId, rows) {
  const made = familiesOf(machineId, laserId).map((f) => VERSION_FOR[LENS][f]).filter(Boolean);
  return lensSizes(rows).filter((s) => /"$/.test(s) && made.some((titles) => !titles.some((x) => x.startsWith(`${s} for`))));
}

export function jobShop(products, { machineId, laserId, material, rows = [] }) {
  const list = [];
  const put = (handle) => { const product = goods(products, handle, machineId, laserId); if (product && !list.some((x) => x.product.handle === handle)) list.push({ product, option: product.option }); };
  const lens = lensSizes(rows).map((s) => lensFor(products, machineId, laserId, s)).find(Boolean);
  if (SOLD[material]) products.filter((p) => p.kind === "material" && p.category === SOLD[material] && p.available).slice(0, lens ? 3 : 4).forEach((p) => put(p.handle)); // one place stays for the lens
  if (ROUND.has(material)) { put(ROTARY); put(OMNI); }
  if (lens) list.push(lens);
  if (!SOLD[material]) SHEETS.forEach(put); // a material the store sells is never filled up with another kind
  return list.slice(0, 4);
}

/* The conveyor feeder is not here: it works only on the riser base, as the cart drawer minds too. */
export function gearFor(products, machineId, laserId) {
  const filters = filtersFor(machineId, laserId), note = Object.fromEntries(filters);
  const list = machineId === "vertigo" ? [...filters.map(([h]) => h), "lightburn-software-pro-license-key", "engineer-1-on-1-training-support"] : [ROTARY, OMNI, ...filters.map(([h]) => h), LENS,
    ...(laserId !== "38w" && laserId !== "70w" ? ["onelaser-industrial-chiller-for-hydra-laser-engraver"] : []),
    ...(machineId === "xrf" ? ["onelaser-x-series-riser-base"] : []),
    "lightburn-software-pro-license-key", "air-assist-for-laser-engraver-cutter", "mirror-mounting-bracket-replacement-kit",
  ];
  return list.map((h) => goods(products, h, machineId, laserId)).filter(Boolean).map((p) => (note[p.handle] ? { ...p, note: note[p.handle] } : p)).slice(0, 8);
}

/** The sheets the store sells for this machine. */
export const sheetsFor = (products, machineId) => products.filter((p) => p.kind === "material" && p.available && sheetFits(p, machineId));
