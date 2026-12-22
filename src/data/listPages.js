/* Pictures and wording of the listing pages' first screen (src/pages/Collection.jsx) and of "All collections"
   (src/pages/Catalog.jsx). Key = the listing's key in `collections` (site.js). The title is the store's own
   (snippets/os26-data.liquid passes it on), the slogans are the official ones (SERIES_COPY), word for word.
   pic: file in public/assets/list, 3:2, the subject in the middle so nothing that matters is cut on phones. */
export const LIST_PICS = {
  machines: "list/machines.webp",
  "xrf-series": "list/xrf.webp",
  "cobra-series": "list/cobra.webp",
  "hydra-gen2": "list/hydra.webp",
  "previous-generation": "list/hydra1.webp",
  clearance: "list/hydra1.webp",
  accessories: "list/accessories.webp",
  rotary: "list/rotary.webp",
  fume: "list/fume.webp",
  optics: "list/optics.webp",
  cooling: "list/cooling.webp",
  materials: "list/materials.webp",
  acrylic: "list/acrylic.webp",
  leatherette: "list/leatherette.webp",
  vertigo: "list/vertigo.webp",
};
/* Tiles of the category strip that stand for a whole group: several real products in one picture (put together from the
   store's own product photos). */
export const LIST_TILES = { machines: "list/all-machines.webp", accessories: "list/all-accessories.webp", materials: "list/all-materials.webp" };
/** Tiles that show one certain product; the others show the first product of their category. */
export const TILE_OF = { "previous-generation": "onelaser-hydra-9-laser-engraving-machine" };
/* One or two plain sentences under the title: what is here and who it is for. No figure that can change. */
export const LIST_LEAD = {
  machines: "Desktop, cabinet and vertical CO₂ lasers. Tell us what you make and we'll match you to one, or compare them side by side.",
  "xrf-series": "Exceptional efficiency and category-leading capability — all in a desktop size, built for profitable businesses and passionate makers alike.",
  "cobra-series": "Glass-tube CO₂ lasers for cutting and engraving wood, acrylic and leather. Three bed sizes to choose from.",
  "hydra-gen2": "Built for nonstop, repeatable output. For shops where downtime costs money — and businesses that have outgrown everything else.",
  "previous-generation": "First-generation Hydra dual-laser machines. Lower prices while supplies last.",
  clearance: "Limited stock. Once a machine sells out, it's gone.",
  accessories: "Rotaries, fume extractors, chillers and spare optics. Filter by your machine to see only what fits.",
  rotary: "Hold tumblers, mugs, bottles and glasses steady while they turn, so the design wraps cleanly all the way around.",
  fume: "Clear smoke and odor at the source. FiltraBox units and the filters to keep them running.",
  optics: "Lenses, mirrors, laser tubes and other parts to keep your machine running right.",
  cooling: "Water chillers for glass-tube lasers, plus the riser base for the X Series.",
  materials: "Acrylic and leatherette sheets made for lasers, in the sizes and colors makers use most.",
  acrylic: "Frosted, translucent, glitter and mirror sheets, 1/8 in thick. Ready to cut and engrave.",
  leatherette: "Heat-activated sheets for patches, coasters, tags and gifts. Engrave, cut, then press them on.",
  vertigo: "A space-saving vertical design that turns tumblers and bottles into finished products in minutes — engineered for retail spaces and high-volume, high ROI personalization.",
};
/** The collections' names as the store has them (Shopify admin, 12-21). They stay as they are in English; the visitor who
    reads another language gets the translation. A new or renamed collection joins the list (scripts/check-i18n.mjs). */
export const LIST_TITLES = ["Acrylic Sheets", "Chiller & Base", "Cobra Series", "Fume Extractors", "Hydra Gen1 & Gen2", "Hydra Gen2", "Hydra Series", "Laser Accessories", "Laser Engraving, Cutting and Marking Machines", "Laser Focus Lens & Mirrors", "Laser Rotary Attachments", "Leatherette for Laser Engraving & Cutting", "Limited Offers", "Materials for Laser Engraving & Cutting", "X Series", "New Arrivals"];
/** Which series' slogan stands over the lead. */
export const LIST_SERIES = { "xrf-series": "xrf", "cobra-series": "cobra", "hydra-gen2": "hydra", vertigo: "vertigo" };

/** The "From" price of a collection's card: the lowest that can be bought today. cents = what the store says for that
    collection (sections/os26-info.liquid, window.__OS26__.from; null: nothing in stock). Where the store says nothing (one
    product instead of a collection, the preview) it is worked out from our own list, sold-out products left out.
    0: no price is shown. */
export function startPrice(products, filter, cents) {
  if (cents !== undefined) return cents ? cents / 100 : 0;
  const here = products.filter((p) => p.available && filter(p));
  return here.length ? Math.min(...here.map((p) => p.price)) : 0;
}
/** A review's date as a number to sort by: "May 2026" (our pages) or "Nov 2, 2026" (Trustpilot). */
export const reviewTime = (date) => Date.parse(/^[A-Za-z]+ \d{4}$/.test(date) ? date.replace(" ", " 1, ") : date) || 0;
/** The color or version a search matched, from the address the store gives with the find ("…?_pos=7&variant=676…"), or null. */
export const matchedOption = (product, url) => {
  const id = /[?&]variant=(\d+)/.exec(url || "")?.[1];
  return (id && product.variants.length > 1 && product.variants.find((v) => v.id === id)) || null;
};
