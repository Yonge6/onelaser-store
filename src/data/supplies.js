/* Facts shown on the material and accessory pages (src/pages/Supply.jsx). Every line comes from the product's own store
   page (read 2026-12-12) or, for laser settings, from 1laser.com/pages/laser-cutter-engraving-settings-for-different-materials.
   Prices, options and stock are never written here: they come from the store. Text in NOTES and ROTARIES is shown through
   t(), so scripts/check-i18n.mjs asks for its translations. */

/* Where the sheet is in every MakerDepot pack photo: left, top and side as a share of the picture. The leatherette sheets
   stand further right than the acrylic ones: the acrylic place would show the dark edge between two sheets. The swatches
   are cut from there by Shopify's image server (scripts/build-swatches.py reads the same places for the average colour). */
export const CUT = { acrylic: [0.52, 0.33, 0.22], leatherette: [0.66, 0.42, 0.2] };
const SIDE = 1254; // all pack photos are 1254 x 1254
export const swatch = (src, group, size = 112) => (src ? part(src, [...CUT[group], CUT[group][2]].map((n) => Math.round(n * SIDE)), size) : "");

/** One part of a store picture, cut out by Shopify's image server: [left, top, width, height] in the picture's own pixels. */
export const part = (src, [x, y, w, h], size = 700) => `${src}${src.includes("?") ? "&" : "?"}crop=region&crop_left=${x}&crop_top=${y}&crop_width=${w}&crop_height=${h}&width=${Math.min(size, w)}`;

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
  "piburn-grip-for-onelaser": { name: "PiBurn Grip", line: "Clamps almost anything, with support at the back for long pieces.", holds: "6-jaw chuck with back support", best: "Full wraps, tapered tumblers, bottles, bats" },
  "piburn-omni-for-onelaser": { name: "PiBurn OMNI 2", line: "A roller and a chuck in one, with two motors.", holds: "Roller and chuck", best: "Switching between small and large pieces" },
  "piburn-galvo-grip-rotary": { name: "PiBurn Galvo Grip", line: "A tilting chuck for fiber and UV galvo lasers.", holds: "Tilting chuck", best: "Fiber and UV lasers only" },
};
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
/* An accessory sold in versions for different machines: which version goes with which machine (MACHINE_FITS key). */
export const VERSION_FOR = {
  "piburn-omni-for-onelaser": { x: "X Series (XRF)", cobra: "Hydra/Cobra Series", hg2rf: "Hydra/Cobra Series", hg2hy: "Hydra/Cobra Series", hg1: "Hydra/Cobra Series" },
};
