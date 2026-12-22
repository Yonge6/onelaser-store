/* What a refurbished machine's pages say about its model (sections/os26-refurb.liquid, os26-refurb-item.liquid).
   scripts/shopify-theme.mjs writes snippets/os26-refurb-model.liquid from this; the figures are the published ones in
   compare.js, never typed again here. Hydra 7 and 13 Gen1 are no longer sold, so they are not in compare.js: their own
   lines come from the same "Specs" table (Hydra 7/9/13/16 Gen1, template product.hydra-7-new, read 2026-12-22).
   rma: the model part of its RMA numbers (between "RE-" and "-US01"), whole, only those the team has really written. A machine whose number is not
   here says its model in the "refurb.model" metafield (docs/refurbished.md); with neither, the page shows no figures. */
import { SPECS } from "./compare.js";

const H9 = SPECS["onelaser-hydra-9-laser-engraving-machine"];
/* pics: real pictures of the series in public/assets, shown above the figures as examples; none where we have none. */
const HYDRA1 = ["hydra1-board.webp", "hydra1-inside.webp"];
export const REFURB_MODELS = {
  "hydra-7-gen1": { rma: ["OCL-HRA07-8038"], pics: HYDRA1, specs: { ...H9, "Laser source": "80W CO₂ glass + 38W RF", "Work area": "28 × 20 in (700 × 500 mm)", "Size (L × W × H)": "66.9 × 41.1 × 40.7 in", "Weight": "556 lb (252 kg)" } },
  "hydra-9-gen1": { rma: [], pics: HYDRA1, specs: H9 },
  "hydra-13-gen1": { rma: [], pics: HYDRA1, specs: { ...H9, "Laser source": "130W CO₂ glass + 38W RF", "Work area": "51.2 × 35.4 in (1,300 × 900 mm)", "Size (L × W × H)": "74.8 × 56.9 × 40.7 in", "Weight": "933 lb (423 kg)" } },
  "hydra-16-gen1": { rma: [], pics: HYDRA1, specs: SPECS["onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube"] },
  "xrf-38w": { rma: ["ODL-XRF-38"], pics: ["xrf-cover-sheet.webp", "xrf-cover-lid.webp"], specs: SPECS["onelaser-xrf-desktop-laser-machine"] },
  "xt-55w": { rma: ["ODL-XT-55"], specs: SPECS["onelaser-xt-desktop-laser-machine"] },
  "vertigo-38w": { rma: [], specs: SPECS["vertigo-vertical-laser-engraver"] },
  "cobra-8": { rma: [], specs: SPECS["cobra-8-90w-co2-laser-engraver-cutter"] },
  "cobra-10": { rma: [], specs: SPECS["cobra-10-100w-co2-laser-engraver-cutter"] },
  "cobra-14": { rma: [], specs: SPECS["cobra-14-130w-co2-laser-engraver-cutter"] },
};
/** Values made of words that are not in SPEC_WORDS (compare.js); each needs a translation (scripts/check-refurb.mjs). */
export const REFURB_WORDS = ["80W CO₂ glass + 38W RF", "130W CO₂ glass + 38W RF"];
/** The lines under the name (own page) and on the list, with their icon in snippets/os26-feature-icon.liquid. */
export const REFURB_POINTS = [["Laser source", "lasers"], ["Work area", "ruler"], ["Max engraving speed", "power"], ["Laser spot", "target"]];
export const REFURB_LIST_POINTS = 3;
