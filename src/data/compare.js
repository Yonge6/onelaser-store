/* "Compare models" (src/components/CompareMachines.jsx): every machine's published specs, in one set of rows so two
   machines can be read side by side. Sources, read 2026-12-12 from the draft theme 194680389666:
   - XRF Gen1 / Gen2, VertiGo, Hydra Gen2: each product page's "Specifications" list (section Product-specs-accordion).
     XRF Gen1's camera row there repeats Gen2's (IVS); Gen1's camera is taken from the Gen2 page's "XRF Gen2 vs Gen1"
     table instead (top-cover camera; IVS is new in Gen2).
   - XT, Hydra 9 / 16 (Gen1): the "Specs" table on their pages (XT & XRF, Hydra 7/9/13/16).
   - Cobra 8 / 10 / 14: the spec picture of the Cobra pages ("Cobra Model Comparison & Specs", files/Specs.png).
   - XT / Hydra Gen1 resolution and the Hydra Gen1 laser source: the bundled catalog's spec table (catalog.json).
   A value a page does not publish is left out ("—" on the page); never fill one in from a sister model.
   Units (the user, 2027-01-01: "统一标准 毫米和英寸 还有重量等"): inches and pounds first, millimetres and kilograms in brackets, for every size, travel
   and weight; the metric figure is the published one (user manuals, /blogs/knowledge) where there is one. Speed, laser spot and accuracy
   stay in mm, as the whole trade gives them. Kept by scripts/check-units.mjs. */

export const ROW_GROUPS = [
  ["Laser", ["Laser source", "Cooling", "Tube life", "Laser spot"]],
  ["Speed & precision", ["Max engraving speed", "Acceleration", "Positioning accuracy", "Max resolution"]],
  ["Work area", ["Work area", "X-axis travel", "Z-axis travel", "Pass-through"]],
  ["Smart features", ["Autofocus", "Camera", "Red dot positioning", "Connectivity", "Software", "Control panel"]],
  ["Machine", ["Size (L × W × H)", "Weight", "Power"]],
];

const XRF_COMMON = {
  "Cooling": "Air-cooled",
  "Tube life": "Up to 30,000 hours",
  "Laser spot": "0.07 mm",
  "Max engraving speed": "1,200 mm/s",
  "Positioning accuracy": "≤0.01 mm",
  "Max resolution": "2,000 DPI",
  "Work area": "24 × 12 in (610 × 305 mm)",
  "Z-axis travel": "Up to 8.5 in (216 mm) with Riser Base",
  "Pass-through": "Unlimited length",
  "Autofocus": "XFocus™ motorized",
  "Red dot positioning": "✓",
  "Connectivity": "Wi-Fi / USB / Ethernet",
  "Software": "LightBurn / MakerBoost AI / RDWorks",
  "Control panel": "Full touchscreen",
  "Size (L × W × H)": "42.7 × 28.5 × 10.6 in (1,085 × 725 × 268 mm)",
  "Weight": "127 lb (58 kg)",
  "Power": "110–240V · 673 W",
};
const COBRA_COMMON = {
  "Cooling": "Water-cooled",
  "Max engraving speed": "1,200 mm/s (vector 1,500)",
  "Acceleration": "2G",
  "Positioning accuracy": "±0.02 mm",
  "Max resolution": "1,000 DPI",
  "Pass-through": "1.77 in (45 mm)",
  "Autofocus": "✓",
  "Camera": "16 MP",
  "Red dot positioning": "✓",
  "Connectivity": "Wi-Fi / USB",
  "Software": "LightBurn / RDWorks",
  "Control panel": "GT5c",
};
const HYDRA2_COMMON = {
  "Tube life": "RF 20,000–30,000 hours",
  "Laser spot": "As small as 0.07 mm",
  "Max engraving speed": "2,000 mm/s",
  "Acceleration": "4G",
  "Positioning accuracy": "≤0.01 mm",
  "Max resolution": "2,000 DPI",
  "Z-axis travel": "8.86 in (225 mm)",
  "Pass-through": "0.79 in (20 mm)",
  "Autofocus": "✓",
  "Camera": "✓",
  "Red dot positioning": "✓",
  "Connectivity": "Wi-Fi / USB / Ethernet",
  "Software": "LightBurn / MakerBoost AI / RDWorks",
  "Control panel": "5-in touchscreen + keypad",
  "Power": "110V 60Hz or 220V 50Hz",
};
const HYDRA1_COMMON = {
  "Cooling": "Water (glass tube) + air (RF)",
  "Laser spot": "CO₂ 0.25 mm / RF 0.07 mm",
  "Max engraving speed": "1,200 mm/s",
  "Acceleration": "3G",
  "Positioning accuracy": "≤0.01 mm",
  "Max resolution": "2,000 DPI",
  "Z-axis travel": "9.06 in (230 mm)",
  "Pass-through": "1.5 in (38 mm)",
  "Autofocus": "XFocus™",
  "Camera": "5 MP",
  "Red dot positioning": "✓",
  "Connectivity": "Wi-Fi",
  "Control panel": "OneTouch+™",
};

export const SPECS = {
  "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube": { ...XRF_COMMON, "Laser source": "38W or 70W RF CO₂", "Acceleration": "3.5G", "Camera": "Top-cover + IVS camera" },
  "onelaser-xrf-desktop-laser-machine": { ...XRF_COMMON, "Laser source": "38W RF CO₂", "Acceleration": "3G", "Camera": "Top-cover camera" },
  "onelaser-xt-desktop-laser-machine": {
    "Laser source": "55W CO₂ glass tube", "Cooling": "Built-in water cooling", "Laser spot": "0.25 mm",
    "Max engraving speed": "1,000 mm/s", "Acceleration": "3G", "Positioning accuracy": "≤0.01 mm", "Max resolution": "1,000 DPI",
    "Work area": "23.6 × 11.8 in (600 × 300 mm)", "Pass-through": "6.3 in (160 mm) with Base Boost™",
    "Autofocus": "XFocus™", "Camera": "✓", "Red dot positioning": "✓", "Connectivity": "Wi-Fi", "Software": "LightBurn", "Control panel": "OneTouch+™",
    "Size (L × W × H)": "43.2 × 28.5 × 10.5 in (1,098 × 725 × 268 mm)", "Weight": "119 lb (54 kg)",
  },
  "vertigo-vertical-laser-engraver": {
    "Laser source": "38W RF CO₂", "Cooling": "Air-cooled",
    "Max engraving speed": "800 mm/s", "Acceleration": "3G", "Positioning accuracy": "≤0.01 mm", "Max resolution": "1,000 DPI",
    "Work area": "Ø 0.62–9.05 in (16–230 mm) cylinders", "X-axis travel": "11.81 in (300 mm) vertical travel",
    "Autofocus": "✓ Ø 3.5–9.05 in (89–230 mm)", "Connectivity": "Wi-Fi / USB / Ethernet", "Software": "LightBurn / MakerBoost / RDWorks",
    "Size (L × W × H)": "24.8 × 21.7 × 28.0 in (630 × 550 × 710 mm)", "Weight": "141 lb (64 kg)", "Power": "115V or 220V · 706 W",
  },
  "cobra-8-90w-co2-laser-engraver-cutter": { ...COBRA_COMMON, "Laser source": "90W CO₂ glass tube · optional 3W/5W IR", "Work area": "31.5 × 19.7 in (800 × 500 mm)", "Z-axis travel": "5.91 in (150 mm)", "Size (L × W × H)": "58 × 41 × 26 in (1,470 × 1,040 × 670 mm)", "Weight": "397 lb (180 kg)", "Power": "110V · 1,200 W" },
  "cobra-10-100w-co2-laser-engraver-cutter": { ...COBRA_COMMON, "Laser source": "100W CO₂ glass tube · optional 3W/5W IR", "Work area": "39.4 × 23.6 in (1,000 × 600 mm)", "Z-axis travel": "11.02 in (280 mm)", "Size (L × W × H)": "66 × 43 × 37 in (1,680 × 1,090 × 940 mm)", "Weight": "595 lb (270 kg)", "Power": "110V · 1,250 W" },
  "cobra-14-130w-co2-laser-engraver-cutter": { ...COBRA_COMMON, "Laser source": "130W CO₂ glass tube · optional 3W/5W IR", "Work area": "55.1 × 35.4 in (1,400 × 900 mm)", "Z-axis travel": "11.02 in (280 mm)", "Size (L × W × H)": "76 × 54 × 37 in (1,930 × 1,380 × 940 mm)", "Weight": "772 lb (350 kg)", "Power": "110V · 1,450 W" },
  "hydra-7-gen-2-70w-rf-co2-dual-laser-machine": { ...HYDRA2_COMMON, "Laser source": "70W RF CO₂", "Cooling": "Air-cooled", "Work area": "27.6 × 19.7 in (700 × 500 mm)", "Size (L × W × H)": "51.2 × 41.1 × 40.7 in (1,300 × 1,045 × 1,035 mm)" },
  "hydra-9-gen-2-70w-rf-co2-dual-laser-machine": { ...HYDRA2_COMMON, "Laser source": "70W RF (Pro), or 38W RF + 100W glass (Hybrid)", "Cooling": "Air (RF) · water for the Hybrid's glass tube", "Work area": "35.4 × 23.6 in (900 × 600 mm)", "Size (L × W × H)": "Pro 59.1 × 41.1 × 40.7 in (1,500 × 1,045 × 1,035 mm) · Hybrid 74.8 × 41.1 × 40.7 in (1,900 × 1,045 × 1,035 mm)" },
  "hydra-13-gen-2-70w-rf-co2-dual-laser-machine": { ...HYDRA2_COMMON, "Laser source": "70W RF (Pro), or 38W RF + 130W glass (Hybrid)", "Cooling": "Air (RF) · water for the Hybrid's glass tube", "Work area": "51.2 × 35.4 in (1,300 × 900 mm)", "Size (L × W × H)": "74.8 × 56.9 × 40.7 in (1,900 × 1,445 × 1,035 mm)" },
  "hydra-16-gen-2-70w-rf-co2-dual-laser-machine": { ...HYDRA2_COMMON, "Laser source": "70W RF (Pro), or 38W RF + 150W glass (Hybrid)", "Cooling": "Air (RF) · water for the Hybrid's glass tube", "Work area": "63.0 × 39.4 in (1,600 × 1,000 mm)", "Size (L × W × H)": "86.6 × 60.8 × 40.7 in (2,200 × 1,545 × 1,035 mm)" },
  "onelaser-hydra-9-laser-engraving-machine": { ...HYDRA1_COMMON, "Laser source": "100W CO₂ glass + 38W RF", "Work area": "35.4 × 23.6 in (900 × 600 mm)", "Size (L × W × H)": "59.1 × 45.1 × 40.7 in (1,500 × 1,145 × 1,035 mm)", "Weight": "628 lb (285 kg)" },
  "onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube": { ...HYDRA1_COMMON, "Laser source": "150W CO₂ glass + 38W RF", "Work area": "63.0 × 39.4 in (1,600 × 1,000 mm)", "Size (L × W × H)": "86.6 × 60.8 × 40.7 in (2,200 × 1,545 × 1,035 mm)", "Weight": "1,058 lb (480 kg)" },
};

/* Values made of words: shown through t(), so each needs a translation in src/locales (scripts/check-i18n.mjs reads
   this list, and fails when a value with an ordinary lowercase word is missing from it). Figures, model names and
   software names read the same in every language and are shown as they are. */
export const SPEC_WORDS = [
  "Air-cooled", "Water-cooled", "Built-in water cooling", "Water (glass tube) + air (RF)", "Air (RF) · water for the Hybrid's glass tube",
  "Up to 30,000 hours", "RF 20,000–30,000 hours", "As small as 0.07 mm",
  "Up to 8.5 in (216 mm) with Riser Base", "Unlimited length", "6.3 in (160 mm) with Base Boost™", "11.81 in (300 mm) vertical travel", "Ø 0.62–9.05 in (16–230 mm) cylinders",
  "XFocus™ motorized", "Top-cover + IVS camera", "Top-cover camera",
  "Full touchscreen", "5-in touchscreen + keypad",
  "38W or 70W RF CO₂", "55W CO₂ glass tube", "90W CO₂ glass tube · optional 3W/5W IR", "100W CO₂ glass tube · optional 3W/5W IR", "130W CO₂ glass tube · optional 3W/5W IR",
  "70W RF (Pro), or 38W RF + 100W glass (Hybrid)", "70W RF (Pro), or 38W RF + 130W glass (Hybrid)", "70W RF (Pro), or 38W RF + 150W glass (Hybrid)",
  "100W CO₂ glass + 38W RF", "150W CO₂ glass + 38W RF",
  "1,200 mm/s (vector 1,500)", "110V 60Hz or 220V 50Hz", "115V or 220V · 706 W",
];

/* Engraving or cutting, at a glance (the machines listing's cards): two scores out of 5, worked out from the specs above
   by fixed rules, never set by hand. Engraving: 2,000 DPI → 5, else an RF metal tube → 4, a glass tube → 3. Cutting: the
   strongest tube, 130W and up → 5, 90–100W → 4, 55–70W → 3, less → 2; VertiGo engraves cylinders and does not cut flat
   stock → 1. The lean: a side ahead by 2 or more is what the machine is best at, otherwise it does both. */
export function jobFit(handle) {
  const s = SPECS[handle];
  if (!s) return null;
  const src = s["Laser source"] || "";
  const dpi = parseInt((s["Max resolution"] || "").replace(/,/g, ""), 10) || 0;
  const engrave = dpi >= 2000 ? 5 : /RF/.test(src) ? 4 : 3;
  const watts = Math.max(0, ...[...src.matchAll(/(\d+)W/g)].map((m) => Number(m[1])));
  const cut = /^vertigo-/.test(handle) ? 1 : watts >= 130 ? 5 : watts >= 90 ? 4 : watts >= 55 ? 3 : 2;
  const lean = engrave - cut >= 2 ? "Best for engraving" : cut - engrave >= 2 ? "Best for cutting" : "Engraves and cuts";
  return { engrave, cut, lean };
}

/* A machine that stands beside no other in the comparison, but comes in versions: at the end of its page they stand beside each other in the
   same cards (CompareVersions.jsx; the user, 12-24: "还是有很多不一样的地方，你仔细核对"). key: how the page names the picked version (spin.js) and
   how the option's title names it. The clips: the turning renders on white, as on the home card. facts: the page's own spec list
   (scripts/pdp-plans.py), checked by scripts/check-pdp.mjs. */
/** Which version these ticked options name ("f30" / "m60"), whatever stands before them: a page may ask for a package first. */
export const versionIn = (values) => { for (const v of values) { const m = /f30|m60/i.exec(v || ""); if (m) return m[0].toLowerCase(); } return undefined; };
export const VERSIONS = {
  "cobra-galvo-fiber-laser-marking-machine": {
    popup: "F30 or M60?", // the table under the choice of the laser, opened by the same words
    list: [
      { key: "f30", name: "Cobra Galvo F30", clip: "https://cdn.shopify.com/videos/c/o/v/66b61326bc6e4790bfa8e05228f97c14.mp4", bestFor: "Clean marks in one tone.", facts: [["Laser source", "30W fiber"], ["Color on metal", "No"], ["Marking area", "6.9 × 6.9 in (175 × 175 mm)"]] },
      { key: "m60", name: "Cobra Galvo M60", clip: "https://cdn.shopify.com/videos/c/o/v/6a94b8672ae94481820403e18bcf4c08.mp4", bestFor: "More power, and color on certain metals.", facts: [["Laser source", "60W MOPA fiber"], ["Color on metal", "Yes, on certain metals"], ["Marking area", "6.9 × 6.9 in (175 × 175 mm)"]] },
    ],
  },
};
