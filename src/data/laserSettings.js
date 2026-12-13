/* Laser settings page (src/pages/Settings.jsx, store address /pages/laser-cutter-engraving-settings-for-different-materials).
   Every value comes from laser-settings.json, read word for word from the live page by scripts/fetch-live-settings.mjs;
   this file only adds what the page needs around them: which machines use each laser power, a group per material, and
   how a cell is written (units, words). scripts/check-laser-settings.mjs fails the build when a tab or a material of the
   JSON is missing here, and when the drawn page does not show every value of the JSON. */
import data from "./laser-settings.json";
import { t } from "../i18n.js";

export const SOURCE = data;

/* Laser power of each live tab, and the machines that have it (from the machines' store titles, read 2026-12-12).
   A Hydra hybrid has two tubes: its 38W RF tube uses the 38W table, its glass tube the table of that glass tube.
   80W has no machine on sale today. Not on the live page at all: Cobra 8 (90W glass) and the 70W RF Hydras (NO_TABLE). */
export const POWERS = {
  "38W (RF)": { id: "38w", watts: "38W", kind: "RF", fits: [["XRF"], ["VertiGo"], ["Hydra Hybrid", "RF tube"]] },
  "55W (CO2)": { id: "55w", watts: "55W", kind: "CO₂", fits: [["XT"]] },
  "80W (CO2)": { id: "80w", watts: "80W", kind: "CO₂", fits: [] },
  "100W (CO2)": { id: "100w", watts: "100W", kind: "CO₂", fits: [["Cobra 10"], ["Hydra 9", "glass tube"]] },
  "130W (CO2)": { id: "130w", watts: "130W", kind: "CO₂", fits: [["Cobra 14"], ["Hydra 13", "glass tube"]] },
  "150W(CO2)": { id: "150w", watts: "150W", kind: "CO₂", fits: [["Hydra 16", "glass tube"]] },
};
export const NO_TABLE = ["Cobra 8 (90W)", "Hydra 7 Gen2 (70W RF)", "Hydra Pro (70W RF)"];

/** The tabs of the live page, in its order, each with its power and machines. */
export const TABS = data.tabs.map((tab) => ({
  ...tab, ...POWERS[tab.tab],
  top: Math.max(...tab.materials.flatMap((m) => m.rows.map((r) => Number(r[2])).filter((n) => n > 0))), // fastest speed at this power: the full speed bar
}));

/* Groups for "find a material fast". Keys are the material names exactly as the live page writes them
   (it writes "Powder-Coated Tumblers" on 38W and "Powdercoated Tumblers" elsewhere). */
export const GROUPS = [
  ["wood", () => t("Wood")],
  ["plastic", () => t("Plastics & foam")],
  ["soft", () => t("Fabric, leather & paper")],
  ["metal", () => t("Metal & coatings")],
  ["stone", () => t("Glass, stone & ceramic")],
];
export const GROUP_OF = {
  Plywood: "wood", "Birch Ply": "wood", "Cherry Wood": "wood", MDF: "wood", Bamboo: "wood", Cork: "wood",
  Acrylic: "plastic", "EVA Foam": "plastic", Rubber: "plastic", Delrin: "plastic", Fiberglass: "plastic", Melamine: "plastic", Mylar: "plastic",
  "Cotton Fabric": "soft", Leatherette: "soft", Denim: "soft", Cardboard: "soft", Paper: "soft",
  "Anodized Aluminum": "metal", "Powder-Coated Tumblers": "metal", "Powdercoated Tumblers": "metal", "Coated Metals": "metal",
  Ceramic: "stone", Glass: "stone", Marble: "stone", Slate: "stone", Tile: "stone", "Mother of Pearl": "stone",
};

/** A material's name in the visitor's language (the live name stays the key). */
export const materialName = (name) => ({
  Plywood: t("Plywood"), "Birch Ply": t("Birch Ply"), "Cherry Wood": t("Cherry Wood"), MDF: t("MDF"), Bamboo: t("Bamboo"), Cork: t("Cork"),
  Acrylic: t("Acrylic"), "EVA Foam": t("EVA Foam"), Rubber: t("Rubber"), Delrin: t("Delrin"), Fiberglass: t("Fiberglass"), Melamine: t("Melamine"), Mylar: t("Mylar"),
  "Cotton Fabric": t("Cotton Fabric"), Leatherette: t("Leatherette"), Denim: t("Denim"), Cardboard: t("Cardboard"), Paper: t("Paper"),
  "Anodized Aluminum": t("Anodized Aluminum"), "Powder-Coated Tumblers": t("Powder-Coated Tumblers"), "Powdercoated Tumblers": t("Powdercoated Tumblers"), "Coated Metals": t("Coated Metals"),
  Ceramic: t("Ceramic"), Glass: t("Glass"), Marble: t("Marble"), Slate: t("Slate"), Tile: t("Tile"), "Mother of Pearl": t("Mother of Pearl"),
})[name] || name;

/** Where to buy a material in the store, for the ones it sells. */
export const SHOP_FOR = { Acrylic: ["/collections/acrylic", () => t("Shop acrylic sheets")], Leatherette: ["/collections/leatherette", () => t("Shop leatherette")] };

/* How the cells are written. The live values stay as they are; only units and words are added around them.
   "x" is the live page's mark for "no setting at this power"; "/" means no thickness (an engraving row). */
export const NONE = "x";
export const jobName = (processing) => ({ Engraving: t("Engrave"), Cutting: t("Cut"), "Stamp Engraving": t("Stamp engrave") })[processing] || processing;
export const airName = (air) => ({ low: t("Low"), high: t("High") })[air] || air;
/** DPI for an engraving row, the lens for a cutting row (the live column "DPI/LENS" holds either: 350, or 1.5"). */
export const dpiOrLens = (v) => (v === NONE ? v : /"$/.test(v) ? `${v} ${t("lens")}` : /^\d+$/.test(v) ? `${v} DPI` : v);
