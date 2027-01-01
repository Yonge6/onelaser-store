/* What a refurbished machine's pages say about its model (sections/os26-refurb.liquid, os26-refurb-item.liquid).
   scripts/shopify-theme.mjs writes snippets/os26-refurb-model.liquid from this; the figures are the published ones in
   compare.js, never typed again here. Hydra 7 and 13 Gen1 are no longer sold, so they are not in compare.js: their own
   lines come from the same "Specs" table (Hydra 7/9/13/16 Gen1, template product.hydra-7-new, read 2026-12-22).
   rma: the model part of its RMA numbers (between "RE-" and "-US01"), whole, only those the team has really written. A machine whose number is not
   here says its model in the "refurb.model" metafield (docs/refurbished.md); with neither, the page shows no figures. */
import { SPECS } from "./compare.js";

const H9 = SPECS["onelaser-hydra-9-laser-engraving-machine"];
/* cards: [claim, title, text, picture], the selling points of the model's own page (scripts/pdp-plans.py), four at most.
   Left out on purpose: how long the laser tube lasts. That is said of a new tube, and these have been used (the same for
   the "Tube life" figure, REFURB_NOT). None for a model whose page has no such cards. */
const hydra1 = (watts) => [
  ["1,200 mm/s · 3G", "Get more orders out the door.", "Engrave at up to 1,200 mm/s, job after job.", "hydra1-inside.webp"],
  [`${watts} glass + 38W RF`, "Engrave fine, then cut thick.", "Two lasers in one machine. RF engraves, the glass tube cuts.", "hydra-tile-hybrid.webp"],
  ["1.5 in pass-through", "Long boards slide right through.", "Doors front and back, so the bed doesn't limit the length.", "hydra1-board.webp"],
  ["0.07 mm · 2,000 DPI", "Detail your customers can see.", "Fine hair, soft shading and tiny text all come out crisp.", "hydra-tile-detail.webp"],
];
const XRF = [
  ["1,200 mm/s · True 3G", "Finish orders in less time.", "Desktop size, 1,200 mm/s, and the detail stays sharp.", "xrf-cover-speed.webp"],
  ["All in one box", "Set it on a bench and start.", "Cooling, airflow and exhaust are built in. No chiller to buy and no water to manage.", "xrf-cover-allinone.webp"],
  ["Camera + autofocus", "Place it on screen, then start.", "See the bed on your computer, drop the design where you want it, and focus sets itself.", "xrf-cover-camera.webp"],
  ["0.07 mm · 2,000 DPI", "Detail your customers can see.", "Photos, small text and thin lines all come out crisp.", "xrf-cover-detail.webp"],
];
/* gen: said beside the price of a new machine of a later generation, so the two are not taken for the same model. */
export const REFURB_MODELS = {
  "hydra-7-gen1": { gen: "Gen1", rma: ["OCL-HRA07-8038"], cards: hydra1("80W"), specs: { ...H9, "Laser source": "80W CO₂ glass + 38W RF", "Work area": "28 × 20 in (700 × 500 mm)", "Size (L × W × H)": "66.9 × 41.1 × 40.7 in (1,700 × 1,045 × 1,035 mm)", "Weight": "556 lb (252 kg)" } },
  "hydra-9-gen1": { gen: "Gen1", rma: [], cards: hydra1("100W"), specs: H9 },
  "hydra-13-gen1": { gen: "Gen1", rma: [], cards: hydra1("130W"), specs: { ...H9, "Laser source": "130W CO₂ glass + 38W RF", "Work area": "51.2 × 35.4 in (1,300 × 900 mm)", "Size (L × W × H)": "74.8 × 56.9 × 40.7 in (1,900 × 1,445 × 1,035 mm)", "Weight": "933 lb (423 kg)" } },
  "hydra-16-gen1": { gen: "Gen1", rma: [], cards: hydra1("150W"), specs: SPECS["onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube"] },
  "xrf-38w": { gen: "Gen1", rma: ["ODL-XRF-38"], cards: XRF, specs: SPECS["onelaser-xrf-desktop-laser-machine"] },
  "xt-55w": { rma: ["ODL-XT-55"], specs: SPECS["onelaser-xt-desktop-laser-machine"] },
  "vertigo-38w": { rma: [], specs: SPECS["vertigo-vertical-laser-engraver"] },
  "cobra-8": { rma: [], specs: SPECS["cobra-8-90w-co2-laser-engraver-cutter"] },
  "cobra-10": { rma: [], specs: SPECS["cobra-10-100w-co2-laser-engraver-cutter"] },
  "cobra-14": { rma: [], specs: SPECS["cobra-14-130w-co2-laser-engraver-cutter"] },
};
/** Values made of words that are not in SPEC_WORDS (compare.js); each needs a translation (scripts/check-refurb.mjs). */
export const REFURB_WORDS = ["80W CO₂ glass + 38W RF", "130W CO₂ glass + 38W RF"];
/** Figures not shown for a used machine. */
export const REFURB_NOT = ["Tube life"];
/** The lines under the name (own page) and on the list, with their icon in snippets/os26-feature-icon.liquid. */
export const REFURB_POINTS = [["Laser source", "lasers"], ["Work area", "ruler"], ["Max engraving speed", "power"], ["Laser spot", "target"]];
export const REFURB_LIST_POINTS = 3;
