/* Facts shown on the material and accessory pages (src/pages/Supply.jsx). Every line comes from the product's own store
   page (read 2026-12-12) or, for laser settings, from 1laser.com/pages/laser-cutter-engraving-settings-for-different-materials.
   Prices, options and stock are never written here: they come from the store. Text in NOTES and ROTARIES is shown through
   t(), so scripts/check-i18n.mjs asks for its translations. */
import { bare } from "../picurl.js";

/* Where the sheet is in every MakerDepot pack photo: left, top and side as a share of the picture. The leatherette sheets
   stand further right than the acrylic ones: the acrylic place would show the dark edge between two sheets. The swatches
   are cut from there by Shopify's image server (scripts/build-swatches.py reads the same places for the average colour). */
export const CUT = { acrylic: [0.52, 0.33, 0.22], leatherette: [0.66, 0.42, 0.2] };
const SIDE = 1254; // all pack photos are 1254 x 1254
export const swatch = (src, group, size = 112) => (src ? part(src, [...CUT[group], CUT[group][2]].map((n) => Math.round(n * SIDE)), size) : "");

/** One part of a store picture, cut out by Shopify's image server: [left, top, width, height] in the picture's own pixels. */
export const part = (src, [x, y, w, h], size = 700) => { const s = bare(src); return `${s}${s.includes("?") ? "&" : "?"}crop=region&crop_left=${x}&crop_top=${y}&crop_width=${w}&crop_height=${h}&width=${Math.min(size, w)}`; };

export const FREE_SHIP_OVER = 99; // the store's shipping calculator, checked 2026-12-12 with acrylic to a California address: 1 and 2 packs are charged, 3 packs ($107.97) ship free

const FILES = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/";
const ACRYLIC = { group: "acrylic", size: "12″ × 12″", thick: "1/8″", sheets: 4, made: "Cast acrylic", settings: { cut: ["1/8″ (3 mm)", "15 mm/s", "90%"] } };
const LEATHER = { group: "leatherette", size: "12″ × 20″", sheets: 5, made: "Premium leatherette", back: "Heat-activated adhesive" };
/* settings.engrave is the same row for acrylic and leatherette on the settings page: 1000 mm/s, 50%, 350 DPI. */
export const ENGRAVE = ["1000 mm/s", "50%", "350 DPI"];
export const MATERIALS = {
  "1-8-frosted-matte-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting": { ...ACRYLIC, name: "Frosted Matte Acrylic", short: "Frosted", line: "One matte side, one glossy side. Soft, see-through color.", finish: "One matte side, one glossy side", uses: "Signs and lettering, wedding décor, invitations, menu boards, light boxes, jewelry, keychains.", tip: "Test both sides first. The matte side and the glossy side engrave differently.",
    photos: ["08-brand_e1b29f84-cb9c-4fbc-a4bf-e2a196feb5f8", "07-laser-tip_5b66b404-5b6f-4bcb-8636-4bb8a7592649", "02-overview_a68307a8-1f44-493b-a9e1-eb68e35edb91", "05-perfect-for_80eca4d1-b9fd-4af9-b150-d9c94659b100", "03-benefits_ef491dd0-a568-4196-a710-6c252423e101", "06-details_f7afb8c6-35a1-4ee7-bd5f-15ca7f3677af", "04-colors_9d53b7b9-3e2b-4f10-82be-0e8e5690b691", "01-hero_c8400f05-730a-4a3e-bd7b-5b4ef0b82552"].map((n) => `${FILES}onelaser-frosted-matte-acrylic-${n}.webp?v=1792662281`),
    /* The nine pieces in the product's own "Perfect For" picture, cut into tiles. Left out: pieces that cannot be
       made from one sheet (a whole belt, a whole jacket), pictures naming colors the store does not sell, and the 1.5 mm that only
       the carbon fiber and metallic pictures mention. The mirror and glitter color pictures are out too: they say "and more" (there are three mirrors) or
       name colors differently from the store. */
    makes: { src: FILES + "onelaser-frosted-matte-acrylic-05-perfect-for_80eca4d1-b9fd-4af9-b150-d9c94659b100.webp?v=1792662281", tiles: [
      ["Signs and lettering", [36, 124, 382, 288]], ["Wedding décor", [436, 124, 382, 288]], ["Invitations", [840, 124, 382, 288]],
      ["Menu boards", [36, 480, 382, 288]], ["Wall panels", [436, 480, 382, 288]], ["Light boxes", [840, 480, 382, 288]],
      ["Jewelry", [36, 844, 382, 288]], ["Keychains", [436, 844, 382, 288]], ["Personalized gifts", [840, 844, 382, 288]],
    ] },
    sides: { src: FILES + "onelaser-frosted-matte-acrylic-07-laser-tip_5b66b404-5b6f-4bcb-8636-4bb8a7592649.webp?v=1792662282", tiles: [["Matte side", [180, 505, 450, 450]], ["Glossy side", [645, 520, 450, 450]]] },
    stack: part(FILES + "onelaser-frosted-matte-acrylic-06-details_f7afb8c6-35a1-4ee7-bd5f-15ca7f3677af.webp?v=1792662281", [0, 200, 848, 900], 848) },
  "1-8-mirror-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting": { ...ACRYLIC, name: "Mirror Acrylic", short: "Mirror", line: "A polished mirror face in color.", finish: "Mirror", uses: "Signs and lettering, event décor, jewelry, cake toppers, keychains, wall décor.", tip: "Each color engraves a little differently. Test a small spot first.",
    photos: ["maker-depot-mirror-acrylic-sheets-pink-mirror-11-10.webp?v=1792660642", "maker-depot-mirror-acrylic-sheets-pink-mirror-5-4.webp?v=1792660640", "maker-depot-mirror-acrylic-sheets-pink-mirror-8-7.webp?v=1792660641", "maker-depot-mirror-acrylic-sheets-pink-mirror-10-9.webp?v=1792660647", "maker-depot-mirror-acrylic-sheets-pink-mirror-6-5.webp?v=1792660643", "maker-depot-mirror-acrylic-sheets-pink-mirror-9-8.webp?v=1792660639", "maker-depot-mirror-acrylic-sheets-pink-mirror-4-3.webp?v=1792660648"].map((n) => FILES + n),
    makes: { src: FILES + "maker-depot-mirror-acrylic-sheets-pink-mirror-8-7.webp?v=1792660641", tiles: [["Signs and lettering", [36, 127, 380, 285]], ["Wedding décor", [436, 127, 380, 285]], ["Earrings", [842, 127, 380, 285]], ["Keychains", [36, 484, 380, 285]], ["Cake toppers", [436, 484, 380, 285]], ["Wall décor", [842, 484, 380, 285]], ["Personalized gifts", [36, 848, 380, 285]], ["Decorative accents", [436, 848, 380, 285]], ["Crafts", [842, 848, 380, 285]]] },
    sides: { src: FILES + "maker-depot-mirror-acrylic-sheets-pink-mirror-10-9.webp?v=1792660647", tiles: [["Engraved artwork", [250, 505, 480, 480]], ["Test squares", [800, 835, 380, 380]]] },
    stack: part(FILES + "maker-depot-mirror-acrylic-sheets-pink-mirror-9-8.webp?v=1792660639", [0, 400, 940, 700], 940) },
  "1-8-glitter-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting": { ...ACRYLIC, name: "Glitter Acrylic", short: "Glitter", line: "Packed with glitter. Light doesn't pass through.", finish: "Glitter, opaque", uses: "Cake toppers, party and wedding décor, ornaments, jewelry, keychains, signs.", tip: "Each color engraves a little differently. Test a small spot first.",
    photos: ["glitter-acrylic-sheets-colorful-sparkle-acrylic-panels-8.webp?v=1792661605", "glitter-acrylic-sheets-red-glitter-square-sheet-2.webp?v=1792661605", "glitter-acrylic-sheets-glitter-craft-decorations-jewelry-5.webp?v=1792661605", "glitter-acrylic-sheets-gold-red-blue-floral-engraved-7.webp?v=1792661606", "glitter-acrylic-sheets-gold-blue-red-sparkle-squares-3.webp?v=1792661606", "glitter-acrylic-sheets-gold-silver-red-blue-sparkle-6.webp?v=1792661605", "glitter-acrylic-sheets-glittery-gold-silver-red-blue-1.webp?v=1792661605"].map((n) => FILES + n),
    makes: { src: FILES + "glitter-acrylic-sheets-glitter-craft-decorations-jewelry-5.webp?v=1792661605", tiles: [["Cake toppers", [10, 225, 226, 340]], ["Party décor", [259, 225, 226, 340]], ["Wedding décor", [512, 225, 226, 340]], ["Holiday ornaments", [764, 225, 226, 340]], ["Jewelry", [1018, 225, 226, 340]], ["Earrings", [10, 715, 226, 340]], ["Keychains", [262, 715, 226, 340]], ["Signs and lettering", [512, 715, 226, 340]], ["Personalized gifts", [764, 715, 226, 340]], ["Crafts", [1018, 715, 226, 340]]] },
    sides: { src: FILES + "glitter-acrylic-sheets-gold-red-blue-floral-engraved-7.webp?v=1792661606", tiles: [["Engraved on gold", [115, 600, 360, 360]], ["Engraved on blue", [820, 610, 360, 360]]] },
    stack: part(FILES + "glitter-acrylic-sheets-gold-silver-red-blue-sparkle-6.webp?v=1792661605", [0, 480, 838, 620], 838) },
  "1-8-translucent-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting": { ...ACRYLIC, name: "Translucent Acrylic", short: "Translucent", line: "Clear, bright color that lets light through.", finish: "Translucent", uses: "Lighted signs, lamps, window décor, decorative panels, jewelry, ornaments.", tip: "The color changes with the light behind it. Check it under the light you'll use.",
    photos: ["onelaser-translucent-acrylic-08-brand_43d88dea-07b1-4a36-8b80-4e7873a8ceb0.webp?v=1790748571", "onelaser-translucent-acrylic-02-overview_7809873f-01b2-4d89-a451-2e1861759cba.webp?v=1790748572", "onelaser-translucent-acrylic-05-perfect-for_5ace9e33-b967-4a54-aa81-06fbc5a69ad0.webp?v=1790748572", "onelaser-translucent-acrylic-07-laser-tip_00743318-68a5-4101-a813-896077ae5615.webp?v=1790748572", "onelaser-translucent-acrylic-03-benefits_6a155c68-ec34-44eb-a04b-56d15708e881.webp?v=1790748571", "onelaser-translucent-acrylic-06-details_1cd2f19e-b7c5-43b2-9407-26587734b42e.webp?v=1790748572", "onelaser-translucent-acrylic-04-colors_7b91023a-9856-40c6-b463-ed70b5b5dd56.webp?v=1790748572", "onelaser-translucent-acrylic-01-hero_613a4398-a945-4cec-94e8-ef310a23f70e.webp?v=1790748572"].map((n) => FILES + n),
    makes: { src: FILES + "onelaser-translucent-acrylic-05-perfect-for_5ace9e33-b967-4a54-aa81-06fbc5a69ad0.webp?v=1790748572", tiles: [["Lighted signs", [12, 250, 228, 342]], ["Decorative panels", [265, 250, 228, 342]], ["Lamps", [514, 250, 228, 342]], ["Jewelry", [761, 250, 228, 342]], ["Earrings", [1013, 250, 228, 342]], ["Keychains", [12, 722, 228, 342]], ["Ornaments", [265, 722, 228, 342]], ["Window décor", [514, 722, 228, 342]], ["Displays", [761, 722, 228, 342]], ["Crafts", [1013, 722, 228, 342]]] },
    sides: { src: FILES + "onelaser-translucent-acrylic-07-laser-tip_00743318-68a5-4101-a813-896077ae5615.webp?v=1790748572", tiles: [["Blue, lit from behind", [95, 600, 360, 360]], ["Pink, lit from behind", [820, 600, 360, 360]]] },
    stack: part(FILES + "onelaser-translucent-acrylic-06-details_1cd2f19e-b7c5-43b2-9407-26587734b42e.webp?v=1790748572", [0, 560, 845, 610], 845) },
  "makerdepot-1-5mm-heritage-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting": { ...LEATHER, name: "Heritage Leatherette", short: "Heritage", thick: "1.5 mm", line: "Classic leather look, 1.5 mm thick.", finish: "Leather texture, black backing", uses: "Hat patches, apparel, bags, labels, keychains, gifts.", tip: "Run a small test with each color before the real job.", settings: { cut: ["1.5 mm", "20 mm/s", "90%"] },
    photos: ["onelaser-heritage-leatherette-08-brand.webp?v=1793308836", "onelaser-heritage-leatherette-02-overview.webp?v=1793308835", "onelaser-heritage-leatherette-05-perfect-for.webp?v=1793308836", "onelaser-heritage-leatherette-07-laser-tip.webp?v=1793308835", "onelaser-heritage-leatherette-03-benefits.webp?v=1793308835", "onelaser-heritage-leatherette-06-details.webp?v=1793308836", "onelaser-heritage-leatherette-01-hero.webp?v=1793308835"].map((n) => FILES + n),
    makes: { src: FILES + "onelaser-heritage-leatherette-05-perfect-for.webp?v=1793308836", tiles: [["Hat patches", [6, 156, 296, 394]], ["Apparel", [326, 159, 291, 388]], ["Monograms", [637, 158, 292, 389]], ["Logos", [953, 156, 295, 393]], ["Bag tags", [6, 677, 296, 394]], ["Keychains", [326, 680, 291, 388]], ["Personalized gifts", [637, 679, 292, 389]], ["Crafts", [953, 677, 295, 393]]] },
    sides: { src: FILES + "onelaser-heritage-leatherette-07-laser-tip.webp?v=1793308835", tiles: [["Engraved artwork", [265, 420, 420, 420]], ["Test squares", [600, 800, 370, 370]]] },
    stack: part(FILES + "onelaser-heritage-leatherette-06-details.webp?v=1793308836", [0, 600, 850, 616], 850) },
  "makerdepot-1-0mm-no-foam-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting": { ...LEATHER, name: "No-Foam Leatherette", short: "No-Foam", thick: "1.0 mm", line: "Thin and flexible, with no black foam layer.", finish: "Leather texture, no black foam layer", uses: "Hat patches, beanies, apparel, labels, monograms, bags.", tip: "Each color engraves a little differently. Test a small spot first.", settings: {},
    photos: ["onelaser-no-foam-leatherette-08-brand.webp?v=1791528239", "onelaser-no-foam-leatherette-02-overview.webp?v=1791528239", "onelaser-no-foam-leatherette-05-perfect-for.webp?v=1791528239", "onelaser-no-foam-leatherette-07-laser-tip.webp?v=1791528240", "2BA8EBC3-1A5F-4A2E-A678-63561A29A1CC.webp?v=1791539379", "D7E7DE6C-7159-48BE-8BA7-523DE6B56732.webp?v=1791539379", "onelaser-no-foam-leatherette-01-hero.webp?v=1791528239"].map((n) => FILES + n),
    makes: { src: FILES + "onelaser-no-foam-leatherette-05-perfect-for.webp?v=1791528239", tiles: [["Hat patches", [30, 152, 381, 286]], ["Beanies", [443, 157, 368, 276]], ["Apparel", [843, 152, 381, 286]], ["Labels", [454, 510, 346, 260]], ["Monograms", [860, 510, 346, 260]], ["Personalized gifts", [22, 845, 397, 297]], ["Bags", [443, 855, 368, 276]], ["Coasters", [835, 845, 397, 297]]] },
    sides: { src: FILES + "onelaser-no-foam-leatherette-07-laser-tip.webp?v=1791528240", tiles: [["Engraved artwork", [240, 440, 440, 440]], ["Test squares", [350, 820, 420, 420]]] },
    stack: part(FILES + "D7E7DE6C-7159-48BE-8BA7-523DE6B56732.webp?v=1791539379", [130, 700, 650, 471], 650) },
  "makerdepot-carbon-fiber-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting": { ...LEATHER, name: "Carbon Fiber Leatherette", short: "Carbon Fiber", line: "Carbon fiber texture over a contrasting backing.", finish: "Carbon fiber texture", uses: "Hat patches, car-themed pieces, apparel, bags, keychains.", tip: "Each color engraves a little differently. Test a small spot first.", settings: {},
    photos: ["onelaser-carbon-fiber-leatherette-08-brand.webp?v=1791516499", "onelaser-carbon-fiber-leatherette-02-overview.webp?v=1791516499", "onelaser-carbon-fiber-leatherette-05-perfect-for.webp?v=1791516499", "onelaser-carbon-fiber-leatherette-07-laser-tip.webp?v=1791516499", "onelaser-carbon-fiber-leatherette-03-benefits.webp?v=1791516497", "onelaser-carbon-fiber-leatherette-06-details.webp?v=1791516497", "onelaser-carbon-fiber-leatherette-04-colors.webp?v=1791516498"].map((n) => FILES + n),
    makes: { src: FILES + "onelaser-carbon-fiber-leatherette-05-perfect-for.webp?v=1791516499", tiles: [["Car-themed pieces", [27, 165, 373, 280]], ["Hat patches", [440, 165, 373, 280]], ["Apparel", [854, 165, 373, 280]], ["Tumbler wraps", [31, 514, 365, 274]], ["Bag tags", [444, 514, 365, 274]], ["Keychains", [858, 514, 365, 274]], ["Monograms", [28, 857, 372, 279]], ["Personalized gifts", [440, 857, 372, 279]], ["Crafts", [855, 857, 372, 279]]] },
    sides: { src: FILES + "onelaser-carbon-fiber-leatherette-07-laser-tip.webp?v=1791516499", tiles: [["Engraved artwork", [440, 450, 400, 260]], ["Test squares", [440, 695, 400, 260]]] },
    stack: part(FILES + "onelaser-carbon-fiber-leatherette-06-details.webp?v=1791516497", [56, 620, 740, 536], 740) },
  "makerdepot-metallic-texture-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting": { ...LEATHER, name: "Metallic Leatherette", short: "Metallic", line: "Metallic surface over a contrasting backing.", finish: "Metallic texture", uses: "Hat patches, logos, monograms, bags, wallets, gifts.", tip: "Each color engraves a little differently. Test a small spot first.", settings: {},
    photos: ["onelaser-metallic-texture-leatherette-08-brand.webp?v=1791516495", "onelaser-metallic-texture-leatherette-02-overview.webp?v=1791516497", "onelaser-metallic-texture-leatherette-05-perfect-for.webp?v=1791516495", "onelaser-metallic-texture-leatherette-07-laser-tip.webp?v=1791516497", "onelaser-metallic-texture-leatherette-03-benefits.webp?v=1791516495", "onelaser-metallic-texture-leatherette-06-details.webp?v=1791516496", "onelaser-metallic-texture-leatherette-04-colors.webp?v=1791516495"].map((n) => FILES + n),
    makes: { src: FILES + "onelaser-metallic-texture-leatherette-05-perfect-for.webp?v=1791516495", tiles: [["Hat patches", [19, 136, 388, 291]], ["Logos", [848, 136, 388, 291]], ["Monograms", [25, 492, 376, 282]], ["Bag tags", [439, 492, 376, 282]], ["Keychains", [854, 492, 376, 282]], ["Personalized gifts", [16, 852, 394, 295]], ["Event tags", [433, 854, 389, 291]], ["Crafts", [846, 853, 392, 294]]] },
    sides: { src: FILES + "onelaser-metallic-texture-leatherette-07-laser-tip.webp?v=1791516497", tiles: [["Engraved artwork", [580, 500, 400, 400]], ["Test squares", [620, 850, 290, 290]]] },
    stack: part(FILES + "onelaser-metallic-texture-leatherette-06-details.webp?v=1791516496", [140, 728, 660, 478], 660) },
};

/* Colour families, from the colour's own name: that is what the buyer reads, and the photos of a few colours are shared
   with or close to another one's. The last colour word decides ("Dusty Rose Pink" is a pink); a leatherette's name counts
   up to "to" ("Walnut to Black" is a brown). A name without a colour word goes by the colour measured in its photo. */
export const FAMILIES = [["neutral", "Neutrals"], ["pink", "Pinks & reds"], ["orange", "Oranges & browns"], ["yellow", "Yellows & golds"], ["green", "Greens"], ["blue", "Blues & purples"]];
const WORDS = {
  neutral: "black white gray grey silver clear bone champagne vanilla nude taupe sand camouflage glow-in-the-dark",
  pink: "pink rose red maroon mauve cranberry blush watermelon",
  orange: "orange cotta peach sherbet brown cappuccino walnut buckskin rawhide tan amber copper",
  yellow: "yellow gold golden yolk",
  green: "green olive eucalyptus",
  blue: "blue purple violet lilac teal",
};
const BY_WORD = Object.fromEntries(Object.entries(WORDS).flatMap(([k, w]) => w.split(" ").map((x) => [x, k])));
export function family(name, hex) {
  const hit = name.toLowerCase().split(" to ")[0].split(/[^a-z-]+/).map((w) => BY_WORD[w]).filter(Boolean).pop();
  if (hit || !hex) return hit || "neutral";
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), c = max - Math.min(r, g, b);
  if (c < 0.1) return "neutral";
  const h = (max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4) * 60;
  return h >= 330 || h < 12 ? "pink" : h < 42 ? "orange" : h < 72 ? "yellow" : h < 175 ? "green" : "blue";
}

/* The rotaries side by side ("Which rotary?"). holds: how it grips; best / not: the pieces its own page names. */
export const ROTARIES = {
  "multi-function-rotary-axis-57-motor": { name: "Multi-Function Rotary Axis", line: "Rolls, clamps, and holds balls and rings. One rotary for all four.", holds: "Roller, chuck, sphere, ring", best: "Tumblers, odd-shaped bases, balls, rings" },
  "piburn-grip-lite-for-onelaser": { name: "PiBurn Grip Lite", line: "Clamps tumblers, handled mugs and pens in six jaws.", holds: "6-jaw chuck", best: "Tumblers, mugs with handles, pens", not: "Long or heavy pieces" },
  "piburn-v-for-onelaser": { name: "PiBurn V", line: "Rolls tumblers, mugs and cups on soft wheels.", holds: "Roller", best: "Tumblers, mugs, cups" },
  "piburn-lite-for-onelaser": { name: "PiBurn Lite", line: "A slimmer, lower-priced PiBurn V with wheels that slide closer or farther apart.", holds: "Roller", best: "Tumblers, mugs, cups" },
  "piburn-grip-for-onelaser": { name: "PiBurn Grip", line: "Clamps almost anything, with support at the back for long pieces.", holds: "6-jaw chuck with back support", best: "Full wraps, tapered tumblers, bottles, bats" },
  "piburn-omni-for-onelaser": { name: "PiBurn OMNI 2", line: "A roller and a chuck in one, with two motors.", holds: "Roller and chuck", best: "Switching between small and large pieces" },
  "piburn-galvo-grip-a-chuck-rotary-for-onelaser": { name: "PiBurn Galvo Grip", line: "A tilting chuck for fiber and UV galvo lasers.", holds: "Tilting chuck", best: "Fiber and UV lasers only" },
};
/* Products of one kind, in the row under the menu on their pages (src/pages/Supply.jsx) and before the script starts
   (snippets/os26-supply-sisters.liquid, written by scripts/shopify-theme.mjs): [handle, short name]. */
const FILTRABOX = [["micro", "Micro"], ["compact-x", "Compact X"], ["expand-x-2", "Expand X-2"], ["expand-x-3", "Expand X-3"]];
export const SISTERS = [
  ...["acrylic", "leatherette"].map((g) => Object.keys(MATERIALS).filter((h) => MATERIALS[h].group === g).map((h) => [h, MATERIALS[h].short])),
  Object.entries(ROTARIES).map(([h, r]) => [h, r.name]),
  FILTRABOX.map(([h, n]) => [`filtrabox-${h}`, `FiltraBox ${n}`]),
  FILTRABOX.map(([h, n]) => [`${h}-filtrabox-replacement-filters`, n]),
];
export const sisters = (handle) => SISTERS.find((row) => row.some(([h]) => h === handle)) || [];
/* Accessories the store's shipping calculator sends free (checked one by one, this one 2026-12-12). */
export const SHIPS_FREE = ["multi-function-rotary-axis-57-motor"];
/* What the rotary axis page says about its four ways of holding a piece, and its parts. */
export const MODES = [
  ["roller", "Roller", "Tumblers, bottles and extra-long cylinders"],
  ["chuck", "Chuck", "Pieces with a round or odd-shaped base"],
  ["sphere", "Sphere", "Balls and other round pieces"],
  ["ring", "Ring", "Rings, inside and out"],
];
/* Close-ups cut from the rotary axis' own pictures; the glass is from OneLaser's article on engraving glass. The texts say
   only what the pictures show. Photos of other rotaries (PiBurn) in use never go here. */
export const CLOSER = [
  ["Holding a glass", "One end sits in the chuck, and the glass turns with it.", FILES + "How_a_Rotary_Attachment_Engraves_Round_Glass_Evenly.jpg?v=1788166765", [480, 38, 480, 360]],
  ["Chuck", "Stepped jaws hold the piece.", FILES + "2_61c4972b-e444-404f-ba9b-59938c16ffcf.png?v=1789027757", [190, 280, 440, 330]],
  ["Rollers", "Two long rollers, side by side.", FILES + "6_44d11556-f6b4-492a-86df-a27a74d022d1.png?v=1789027756", [270, 385, 540, 405]],
  ["Stand", "A separate stand with two small wheels and a knob on top.", FILES + "2_61c4972b-e444-404f-ba9b-59938c16ffcf.png?v=1789027757", [650, 220, 550, 412]],
];
export const ROTARY_SPECS = [
  ["Ways to hold", "Roller, chuck, sphere, ring"],
  ["Connector", "Standard 4-pin, plugs into your machine's rotary port"],
  ["Tilt", "Up to 30°, to reach the inside of a ring"],
  ["Repeat jobs", "L-shaped alignment module, so you line up once"],
  ["Motor", "57 motor"],
];
/* An accessory sold in versions for different machines: the versions that go with each machine (MACHINE_FITS key), the one
   to start on first. A machine that takes every version is left out. The version names say it ("For X Series Only"). */
export const VERSION_FOR = {
  "piburn-omni-for-onelaser": { x: ["X Series (XRF)"], cobra: ["Hydra/Cobra Series"], hg2rf: ["Hydra/Cobra Series"], hg2hy: ["Hydra/Cobra Series"], hg1: ["Hydra/Cobra Series"] },
  "mirror-mounting-bracket-replacement-kit": Object.fromEntries(["hg2rf", "hg2hy", "hg1"].map((k) => [k, ["Reflective Mirror (For Hydra & X Series)"]])),
  "2-inch-focal-lens-laser-engraver": { x: ['2" for X Series & Hydra Series', '2.5" for X Series & Hydra Series'] },
};

/* Accessory pages: facts from each product's own store page and, for the PiBurn rotaries, the spec tables of their
   current product templates (read 2026-12-12). lead: when it ships, only where the product page says so (otherwise the
   store's usual processing time shows). final: the Refund Policy makes it final sale (also DRAWER_FINAL_SALE / product
   type Consultation). works: replaces the machine picker when it would answer the same for every machine. needs: another
   product it does not work without, or that it is often bought with; third, only the versions of it that go with this item
   (needed when that product has versions for certain machines). Words in specs, lead, works and notes are shown
   through t(); numbers and units are not (scripts/check-i18n.mjs). */
const MAKER = "Ships from the maker in about 3–5 weeks.";
const FILTERS = "Ships from the maker in about 1–3 weeks.";
const FILTRA = [["Warranty", "1 year (filters not included)"], ["Made in", "North America, with PAT Technology"]];
/** "Up to 4.5×", "Up to 300 mm/s": a figure, shown through tf("Up to {x}"). With other words in it the value has a translation of its own. */
export const UP_TO = /^Up to [^a-z]*(mm\/s|mm|cm|m|in|ft|kg|g|lbs?|oz|dB|k?W|k?Hz|psi|ml|rpm)?( \([^a-z]*(mm|kg)\))?$/;
export const ACCESSORIES = {
  "piburn-grip-lite-for-onelaser": { lead: "Ships in about 2–3 weeks.", specs: [["Holds with", "6-jaw chuck"], ["Rail", "13 in (330 mm), no rear support"], ["Good for", "Pens, tumblers, mugs, handled cups"], ["Not for", "Long or heavy pieces"], ["Magnetic feet", "Included"], ["Made by", "PiBurn, handmade in the USA"]], box: "Grip head, 6 jaws, normal and short finger jaws, mounting hardware" },
  "piburn-v-for-onelaser": { lead: "Ships in about 1–3 weeks.", specs: [["Holds with", "Roller"], ["Weight", "7.8 lb (3.5 kg)"], ["Size", "24 × 10 × 10 in (610 × 254 × 254 mm)"], ["Gear reduction", "Up to 4.5×"], ["Magnetic feet", "Included"], ["Made by", "PiBurn, handmade in the USA"]], video: [["PiBurn Rotary V", "https://cdn.shopify.com/videos/c/vp/358ae2c918964e97baf333da475503c1/358ae2c918964e97baf333da475503c1.HD-720p-1.6Mbps-40622424.mp4", "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/preview_images/358ae2c918964e97baf333da475503c1.thumbnail.0000000000.jpg?v=1736239903"]] },
  "piburn-lite-for-onelaser": { specs: [["Holds with", "Roller"], ["Wheel spacing", "Front and rear wheels slide separately"], ["Magnetic feet", "Included"], ["Made by", "PiBurn, handmade in the USA"]] },
  "piburn-grip-for-onelaser": { specs: [["Holds with", "6-jaw chuck with back support"], ["Weight", "11.3 lb (5.1 kg)"], ["Size", "24 × 10 × 8 in (610 × 254 × 203 mm)"], ["Largest piece", "Up to 11.5 in (292 mm) across, with jaw extenders"], ["Swivel", "Up to 15°"], ["Gear reduction", "Up to 3.75×"], ["Magnetic feet", "Included"], ["Made by", "PiBurn, handmade in the USA"]], video: [["PiBurn Grip 2", "https://cdn.shopify.com/videos/c/vp/d75c740ecf284f6e91404e74b7c6c0c5/d75c740ecf284f6e91404e74b7c6c0c5.HD-720p-1.6Mbps-40622422.mp4", "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/preview_images/d75c740ecf284f6e91404e74b7c6c0c5.thumbnail.0000000000.jpg?v=1736239918"], ["PiBurn Rotary Grip 2", "https://cdn.shopify.com/videos/c/vp/f1cf3d746e61473f903f3ef9aeff8369/f1cf3d746e61473f903f3ef9aeff8369.HD-720p-1.6Mbps-40622423.mp4", "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/preview_images/f1cf3d746e61473f903f3ef9aeff8369.thumbnail.0000000000.jpg?v=1736239909"]] },
  "piburn-omni-for-onelaser": { specs: [["Holds with", "Roller and chuck"], ["Motors", "2"], ["Weight", "11.3 lb (5.1 kg)"], ["Size", "24 × 10 × 8 in (610 × 254 × 203 mm)"], ["Largest piece", "Up to 11.5 in (292 mm) across, with jaw extenders"], ["Magnetic feet", "Included"], ["Made by", "PiBurn, handmade in the USA"]] },
  "piburn-galvo-grip-a-chuck-rotary-for-onelaser": { lead: "Ships in about 2–3 weeks.", works: "Made for fiber and UV galvo lasers, not for OneLaser's CO₂ machines.", specs: [["Holds with", "Tilting 6-jaw chuck"], ["Weight", "5 lb (2.3 kg)"], ["Size", "8 × 8 × 8 in (203 × 203 × 203 mm)"], ["Mounting", "Galvo bracket with several slots; flips to turret mode"], ["Made by", "PiBurn"]] },
  "cw-5200-industrial-water-chiller": { specs: [["For", "CO₂ glass tubes up to 150W"], ["Cooling capacity", "5084 BTU/h (1.49 kW)"], ["Temperature control", "±0.5°F (±0.3°C)"], ["Water tank", "1.6 gal (6 L)"], ["Max flow", "2.6 gal/min (10 L/min)"], ["Fittings", "10 mm brass"], ["Power", "AC 110V"], ["Size", "19.3 × 11.4 × 15.9 in (490 × 290 × 405 mm)"], ["Weight", "60 lb (27 kg)"]] },
  "onelaser-industrial-chiller-for-hydra-laser-engraver": { specs: [["For", "One 150W or two 100W glass tubes"], ["Cooling capacity", "1400W"], ["Temperature control", "±0.5°F (±0.3°C)"], ["Set temperature", "41–104°F (5–40°C)"], ["Alarms", "Water flow, water temperature, compressor overcurrent"], ["Certifications", "CE, RoHS, REACH"]] },
  "co2-glass-laser-tube": { specs: [["Wavelength", "10.6 μm"], ["Diameter", "3.15 in (80 mm)"], ["Cooling", "Water, 59–77°F (15–25°C)"]], version: {
    C100: [["For", "Hydra 9 Gen1 and Gen2"], ["Rated power", "100W"], ["Max power", "130W"], ["Length", "57.1 in (1,450 mm)"], ["Net weight", "6.4 lb (2.9 kg)"]],
    C130: [["For", "Hydra 13 Gen1 and Gen2"], ["Rated power", "130W"], ["Max power", "150W"], ["Length", "65 in (1,650 mm)"], ["Net weight", "7.3 lb (3.3 kg)"]],
    C150: [["For", "Hydra 16 Gen1 and Gen2"], ["Rated power", "150W"], ["Max power", "180W"], ["Length", "72.8 in (1,850 mm)"], ["Net weight", "8.3 lb (3.76 kg)"]] } },
  "co2-rf-metal-laser-tube": { specs: [["For", "OneLaser XRF"], ["Average power", "38W"], ["Max power", "40W"], ["Wavelength", "10.6 μm"], ["Beam quality (M²)", "<1.2"], ["Cooling", "Air or water"], ["Input", "48V DC"], ["Weight", "Air-cooled 14.6 lb (6.6 kg), water-cooled 13.2 lb (6.0 kg)"]], note: "Power at the work surface is usually 10–12% lower than at the tube, because of normal losses in the lenses and mirrors." },
  "25mm-co2-laser-beam-combiner-lens": { specs: [["Diameter", "25 mm"], ["Material", "ZnSe"], ["Wavelength", "10.6 μm"], ["Power", "Up to 500W"]] },
  "3x-laser-beam-expander": { specs: [["Expansion", "3×"], ["Outer diameter", "25 mm"], ["Thread", "M22 × 0.75"], ["Wavelength", "10.6 μm"]] },
  "2-inch-focal-lens-laser-engraver": { specs: [["Material", "Gold-plated ZnSe"], ["Diameter", "20 mm"], ["Wavelength", "10.6 μm"], ["Power", "Under 150W"]] },
  "hydra-focal-lens-tube": { specs: [["Material", "Anodized aluminum"], ["Lens included", "20 mm gold-plated ZnSe"], ["Focal lengths", "1.5″, 2″, 2.5″, 3″, 4″"]] },
  "magswitch-lens-holder-replacement-kit": { specs: [["Material", "Anodized aluminum"], ["Lenses", "20 mm, 2″ or 2.5″ focal length"], ["Mounting", "Magnetic, no tools"]], needs: ["2-inch-focal-lens-laser-engraver", "The lens is not included.", ['2" for X Series & Hydra Series', '2.5" for X Series & Hydra Series']] },
  "mirror-mounting-bracket-replacement-kit": { specs: [["Mirror", "25 mm, silicon-coated molybdenum"], ["Bracket", "Anodized aluminum"]] },
  "air-assist-for-laser-engraver-cutter": { specs: [["Switches", "Low pressure to engrave, high to cut, from LightBurn or RDWorks"], ["Input pressure", "72.5–152.3 psi (0.5–1.05 MPa)"], ["Stops the job", "When pressure drops below 0.3 psi"], ["Power", "24V, 15W"], ["Size", "7.9 × 3.9 × 3 in (200 × 100 × 75 mm)"], ["Hose", "6 mm"]], box: "Control box, dual relay, 6 mm air hose, DB9 cable and connectors, manual", note: "You need your own air compressor." },
  "onelaser-automatic-conveyor-feeder": { specs: [["For", "OneLaser XRF"], ["Speed", "Up to 300 mm/s"], ["Material width", "4.33–22.05 in (110–560 mm)"], ["Material thickness", "Up to 0.55 in (14 mm)"], ["Work area", "Up to 118.1 × 18.5 in (3,000 × 470 mm)"], ["Size", "27.1 × 7.8 × 5.4 in (688 × 198 × 137 mm)"], ["Weight", "18.7 lb (8.5 kg)"]], needs: ["onelaser-x-series-riser-base", "You need the riser base to use the feeder."] },
  "onelaser-x-series-riser-base": { specs: [["For", "X Series"], ["Pass-through", "Up to 6.3 in (160 mm)"], ["Good for", "40 oz tumblers and taller pieces"]] },
  "filtrabox-micro": { lead: MAKER, specs: [["Airflow", "128 CFM"], ["Noise", "Up to 55 dB"], ["Filters", "Pre-filter, HEPA, carbon"], ["Size (H × W × D)", "26 × 10 × 17 in (660 × 254 × 432 mm)"], ["Weight", "75 lb (34 kg)"], ["Power", "AC 120V"], ...FILTRA], needs: ["micro-filtrabox-replacement-filters", "Filters usually last about 6 months."] },
  "filtrabox-compact-x": { lead: MAKER, specs: [["Airflow", "235 CFM"], ["Noise", "Up to 50 dB"], ["Filters", "Pre-filter, HEPA, carbon"], ["Size (H × W × D)", "29 × 15 × 21 in (737 × 381 × 533 mm)"], ["Weight", "130 lb (59 kg)"], ["Power", "AC 110V"], ...FILTRA], needs: ["compact-x-filtrabox-replacement-filters", "Filters usually last about 6 months."] },
  "filtrabox-expand-x-2": { lead: MAKER, specs: [["Airflow", "470 CFM"], ["Noise", "Up to 53 dB"], ["Filters", "Pre-filter, HEPA, carbon"], ["Size (H × W × D)", "38 × 15 × 31 in (965 × 381 × 787 mm)"], ["Weight", "225 lb (102 kg)"], ["Power", "AC 110V"], ...FILTRA], needs: ["expand-x-2-filtrabox-replacement-filters", "Replacement filters are sold separately."] },
  "filtrabox-expand-x-3": { lead: MAKER, specs: [["Filters", "Pre-filter, HEPA, carbon"], ["Fan", "Raises its power as the filters fill"], ...FILTRA], needs: ["expand-x-3-filtrabox-replacement-filters", "Replacement filters are sold separately."] },
  "micro-filtrabox-replacement-filters": { lead: FILTERS, works: "For the FiltraBox Micro.", needs: ["filtrabox-micro", ""] },
  "compact-x-filtrabox-replacement-filters": { lead: FILTERS, works: "For current FiltraBox Compact X units only.", needs: ["filtrabox-compact-x", ""] },
  "expand-x-2-filtrabox-replacement-filters": { lead: FILTERS, works: "For current FiltraBox Expand X-2 units only.", needs: ["filtrabox-expand-x-2", ""] },
  "expand-x-3-filtrabox-replacement-filters": { lead: FILTERS, works: "For current FiltraBox Expand X-3 units only.", needs: ["filtrabox-expand-x-3", ""] },
  "lightburn-software-pro-license-key": { final: true, works: "Works with every OneLaser machine.", specs: [["Version", "LightBurn Pro"], ["Runs on", "Windows and macOS"], ["Controllers", "GCode, DSP (Ruida, Trocen, TopWisdom) and EZCad2 galvo lasers"]], note: "You can also get LightBurn with a new machine." },
  /* trust: the live page's row of promises under the button (the theme's "icontext" block, read 2026-12-14), word for
     word with the store's own icons. */
  "engineer-1-on-1-training-support": { final: true, booked: true, secure: true, trust: [
    ["1_fafcdbc6-6f27-4489-ab1a-ae100646b1cb.png", "Join the Community in Industry", "/pages/laser-engraving-community"],
    ["2_b1a4a2f2-f06d-47cc-9b7e-b372dc963bbb.png", "100% U.S.-Based Engineers with Lifetime Support", "/pages/contact-us"],
    ["90409ec96c75e1231ba84fbdd1676712.png", "Complimentary Business Consultation", "/pages/sales-consultation"],
    ["4_84871775-3695-42f5-836c-19f18062338c.png", "3-Year Warranty: Unmatched Reliability"],
    ["2e8d85413a2e6d8da73a5728323f292b.png", "Revolutionary Performance at Remarkable Price!"],
    ["649c4463bf83cf7be66bd4d99848c888.png", "Designed, Engineered, and Perfected in the USA!"],
  ], works: "For every OneLaser machine.", specs: [["Format", "Live video with a OneLaser technician"], ["Topics", "Machine assembly, software setup, troubleshooting"]] },
};

/* A booked product (ACCESSORIES[handle].booked) is bought only through the booking app on its own page: the visitor
   picks a time there, and the app puts the booked time in the cart. Every other "add" of it (cart suggestions, home,
   assistant, listings) leads there instead (bookingUrl: "#book" opens the calendar on arrival, src/pages/Supply.jsx).
   Kept by scripts/check-booking-popup.mjs. */
export const isBooked = (handle) => !!ACCESSORIES[handle]?.booked;
export const bookingUrl = (handle) => `/products/${handle}#book`;
/* "Which FiltraBox?": what each unit's page says it suits. */
export const FILTRA_FOR = {
  "filtrabox-micro": ["Light duty", "Desktop lasers"],
  "filtrabox-compact-x": ["Medium duty", "XRF and XT; Hydra 7 and 9 for normal use"],
  "filtrabox-expand-x-2": ["Heavy duty", "Hydra 7 and 9; Hydra 13 and 16 for normal use"],
  "filtrabox-expand-x-3": ["Extreme duty", "Any OneLaser machine"],
};

/** The versions of "need" that go with this accessory, on this machine when it is known: only these are offered with it.
    The magnetic lens holder once got the 1.5″ lens, which it does not take. */
export function companions(handle, need, machine) {
  const only = ACCESSORIES[handle]?.needs?.[2], mine = VERSION_FOR[need.handle]?.[machine];
  const fit = need.variants.filter((v) => !only || only.includes(v.title));
  const here = mine ? fit.filter((v) => mine.includes(v.title)) : fit;
  return here.length ? here : fit;
}
