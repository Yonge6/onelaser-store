/* Laser settings page (src/pages/Settings.jsx, store address /pages/laser-cutter-engraving-settings-for-different-materials).
   Every value comes from laser-settings.json, read word for word from the live page by scripts/fetch-live-settings.mjs;
   this file only adds what the page needs around them: which machines have each laser, a group per material, and
   how a cell is written (units, words). scripts/check-laser-settings.mjs fails the build when a tab or a material of the
   JSON is missing here, and when the drawn page does not show every value of the JSON. */
import data from "./laser-settings.json";
import { t, tf } from "../i18n.js";

export const SOURCE = data;

/* Laser of each live tab. */
export const POWERS = {
  "38W (RF)": { id: "38w", watts: "38W", kind: "RF" },
  "55W (CO2)": { id: "55w", watts: "55W", kind: "glass" },
  "80W (CO2)": { id: "80w", watts: "80W", kind: "glass" },
  "100W (CO2)": { id: "100w", watts: "100W", kind: "glass" },
  "130W (CO2)": { id: "130w", watts: "130W", kind: "glass" },
  "150W(CO2)": { id: "150w", watts: "150W", kind: "glass" },
};
/* The machines people pick from: one per series (the user, 12-22: "是不是不需要区分Cobra和Hydra 型号？"), since the numbers
   depend on the laser, not on the size of the machine. Then the lasers the series has had (store titles and versions, read
   2026-12-22): a Hydra Hybrid has a 38W RF and a glass tube, a Hydra Pro (and every Hydra 7 Gen2) one 70W RF; the 80W glass
   tube is Hydra 7 Gen1. A glass tube comes in one size of machine only: the button names it, for those who know their model and
   not its power. The 70W RF has no table on the live page (its id is not in POWERS): the choice stays, so that nobody with a
   70W tube works with the 38W numbers, and the page offers support. Cobra 8 (90W) has no table at all and is left out, and so
   is XT with its 55W table (the user, 12-22). VertiGo is in, with a laser id of its own: it runs up to 800 mm/s and turns
   cups, the 38W table says 1000 mm/s and cuts flat sheets, so until it has a table of its own the page offers support and what fits it. */
const RF38 = ["38w", "38W", "RF"], RF70 = ["70w", "70W", "RF"];
const glass = (watts, model) => [`${watts}w`, `${watts}W`, "glass", model];
export const MACHINES = [
  { id: "xrf", name: "XRF", lasers: [RF38, RF70] },
  { id: "cobra", name: "Cobra", lasers: [glass(100, "Cobra 10"), glass(130, "Cobra 14")] },
  { id: "hydra", name: "Hydra", lasers: [RF38, RF70, glass(80, "Hydra 7"), glass(100, "Hydra 9"), glass(130, "Hydra 13"), glass(150, "Hydra 16")] },
  { id: "vertigo", name: "VertiGo", lasers: [["vertigo-38w", "38W", "RF"]] },
];
/* Until 12-22 every size was a machine of its own, and the laser was kept by its place in that machine's list. */
const BEFORE = { "cobra-10": ["100w"], "cobra-14": ["130w"], "hydra-7": ["38w", "80w", "70w"], "hydra-9": ["38w", "100w", "70w"], "hydra-13": ["38w", "130w", "70w"], "hydra-16": ["38w", "150w", "70w"] };
/** What this visitor picked last time, as { machine, laser (its place), material }; null when there is nothing to go by. */
export const fromSaved = (was) => {
  const old = BEFORE[was?.machine], m = MACHINES.find((x) => x.id === (old ? was.machine.split("-")[0] : was?.machine));
  if (!m) return null;
  const id = old ? old[was.laser] : was.laserId, at = id ? m.lasers.findIndex((l) => l[0] === id) : was.laser;
  return { machine: m.id, laser: m.lasers[at] ? at : 0, ...(typeof was.material === "string" && { material: was.material }) };
};
/** The choice after what was tapped while the page was only drawn (early.js, window.__os26Picks), in the order of the taps. The drawn
    page is the first machine's, so a laser tapped there is that machine's, whatever this visitor picked last time; a material
    keeps the machine. Two taps in a row both count: 70W, then Rubber, is never the 38W numbers (gpt-review 12-23, blocked). */
export const tapped = (start, taps) => (taps || []).reduce((now, { name }) => {
  const [what, a, b] = name.split("|"), m = MACHINES.find((x) => x.id === a);
  if (what === "material") return { ...now, material: a };
  const laser = what === "laser" ? m?.lasers.findIndex((l) => l[0] === b) : 0;
  return !m || laser < 0 || (what === "machine" && now.machine === a) ? now : { ...now, machine: a, laser };
}, start);
/** "38W RF", "100W glass" in the visitor's language. */
export const laserName = ([, watts, kind]) => (kind === "RF" ? `${watts} RF` : tf("{watts} glass", { watts }));

/** Live tabs the page leaves out: 55W is XT's. */
export const LEFT_OUT = ["55W (CO2)"];
/** The other tabs of the live page, in its order, each with its laser. */
export const TABS = data.tabs.filter((tab) => !LEFT_OUT.includes(tab.tab)).map((tab) => ({ ...tab, ...POWERS[tab.tab] }));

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

/* The live page names one material differently from tab to tab: changing the machine keeps the material that was picked. */
const SAME = [["Plywood", "Birch Ply"], ["Powder-Coated Tumblers", "Powdercoated Tumblers"]];
const alsoCalled = (name) => SAME.find((set) => set.includes(name)) || [name];
/** The name this laser's table uses for a picked material; null when it has none (never another material's numbers). */
export const nameAt = (tab, name) => {
  const has = (n) => tab.materials.some((m) => m.name === n);
  return has(name) ? name : alsoCalled(name).find(has) || null;
};

/** No row of this material has a speed: there is nothing to show. */
export const blank = (tab, name) => tab.materials.filter((m) => m.name === name).every((m) => m.rows.every((r) => r[2] === NONE));
/** The live numbers of this material cannot all be right: it is listed twice with different numbers, the lowest power is above
    the highest, the power is over 100 %, or the job is a material's name (38W Marble and Slate say "Marble"). They stay as they are, with a line that sends people to support, until the team
    has settled them (docs/pre-launch-list.md). */
export const doubtful = (tab, name) => {
  const same = tab.materials.filter((m) => m.name === name);
  return new Set(same.map((m) => JSON.stringify(m.rows))).size > 1 || same.some((m) => m.rows.some((r) => +r[3] > +r[4] || +r[4] > 100 || !["Engraving", "Cutting", "Stamp Engraving"].includes(r[1])));
};

/** The picture of a finished piece in this material: public/assets/settings/mat-….webp, 480 x 480, and -s, 96 x 96, for the
   buttons (made with ChatGPT, 12-22). */
const PIC = { "Birch Ply": "plywood", "Powdercoated Tumblers": "powder-coated-tumblers" };
export const materialPic = (name, small) => `settings/mat-${PIC[name] || name.toLowerCase().replace(/ /g, "-")}${small ? "-s" : ""}.webp`;

/** A material's name in the visitor's language (the live name stays the key). */
export const materialName = (name) => ({
  Plywood: t("Plywood"), "Birch Ply": t("Birch Ply"), "Cherry Wood": t("Cherry Wood"), MDF: t("MDF"), Bamboo: t("Bamboo"), Cork: t("Cork"),
  Acrylic: t("Acrylic"), "EVA Foam": t("EVA Foam"), Rubber: t("Rubber"), Delrin: t("Delrin"), Fiberglass: t("Fiberglass"), Melamine: t("Melamine"), Mylar: t("Mylar"),
  "Cotton Fabric": t("Cotton Fabric"), Leatherette: t("Leatherette"), Denim: t("Denim"), Cardboard: t("Cardboard"), Paper: t("Paper"),
  "Anodized Aluminum": t("Anodized Aluminum"), "Powder-Coated Tumblers": t("Powder-Coated Tumblers"), "Powdercoated Tumblers": t("Powdercoated Tumblers"), "Coated Metals": t("Coated Metals"),
  Ceramic: t("Ceramic"), Glass: t("Glass"), Marble: t("Marble"), Slate: t("Slate"), Tile: t("Tile"), "Mother of Pearl": t("Mother of Pearl"),
})[name] || name;

/** The materials a search finds, and the one that Enter takes: "glass" is Glass, not Fiberglass; "plywood" finds Birch Ply. */
export const findMaterials = (names, query) => {
  const words = query.trim().toLowerCase(), said = (n) => alsoCalled(n).flatMap((x) => [x.toLowerCase(), materialName(x).toLowerCase()]);
  const found = names.filter((n) => said(n).some((x) => x.includes(words)));
  return { found, best: found.find((n) => said(n).includes(words)) || found[0] };
};

/* How the cells are written. The live values stay as they are; only units and words are added around them.
   "x" is the live page's mark for "no setting at this power"; "/" means no thickness (an engraving row). */
export const NONE = "x";
export const jobName = (processing) => ({ Engraving: t("Engrave"), Cutting: t("Cut"), "Stamp Engraving": t("Stamp engrave") })[processing] || processing;
export const airName = (air) => ({ low: t("Low"), high: t("High") })[air] || air;
/** "3mm" is about 0.12″. */
export const inches = (thick) => `${(parseFloat(thick) / 25.4).toFixed(2)}″`;
/** DPI for an engraving row, the lens for a cutting row (the live column "DPI/LENS" holds either: 350, or 1.5"). */
export const dpiOrLens = (v) => (v === NONE ? v : /"$/.test(v) ? `${v} ${t("lens")}` : /^\d+$/.test(v) ? `${v} DPI` : v);
