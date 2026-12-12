/* Facts shown on the material and accessory pages (src/pages/Supply.jsx). Every line comes from the product's own store
   page (read 2026-12-12) or, for laser settings, from 1laser.com/pages/laser-cutter-engraving-settings-for-different-materials.
   Prices, options and stock are never written here: they come from the store. Text in NOTES and ROTARIES is shown through
   t(), so scripts/check-i18n.mjs asks for its translations. */

/* Where the sheet is in every MakerDepot pack photo: left, top and side as a share of the picture. The swatches are cut
   from there by Shopify's image server (scripts/build-swatches.py reads the same place for the average colour). */
export const CUT = [0.52, 0.33, 0.22];
const SIDE = 1254; // all pack photos are 1254 x 1254
const px = CUT.map((n) => Math.round(n * SIDE));
export const swatch = (src, size = 112) => (src ? `${src}${src.includes("?") ? "&" : "?"}crop=region&crop_left=${px[0]}&crop_top=${px[1]}&crop_width=${px[2]}&crop_height=${px[2]}&width=${size}` : "");

export const FREE_SHIP_OVER = 99; // the store's shipping calculator, checked 2026-12-12 with acrylic to a California address: 1 and 2 packs are charged, 3 packs ($107.97) ship free

const FILES = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/";
const ACRYLIC = { group: "acrylic", size: "12″ × 12″", thick: "1/8″", sheets: 4, made: "Cast acrylic", settings: { cut: ["1/8″ (3 mm)", "15 mm/s", "90%"] } };
const LEATHER = { group: "leatherette", size: "12″ × 20″", sheets: 5, made: "Premium leatherette", back: "Heat-activated adhesive" };
/* settings.engrave is the same row for acrylic and leatherette on the settings page: 1000 mm/s, 50%, 350 DPI. */
export const ENGRAVE = ["1000 mm/s", "50%", "350 DPI"];
export const MATERIALS = {
  "1-8-frosted-matte-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting": { ...ACRYLIC, name: "Frosted Matte Acrylic", short: "Frosted", line: "One matte side, one glossy side. Soft, see-through color.", finish: "One matte side, one glossy side", uses: "Signs and lettering, wedding décor, invitations, menu boards, light boxes, jewelry, keychains.", tip: "Test both sides first. The matte side and the glossy side engrave differently.",
    photos: [FILES + "onelaser-frosted-matte-acrylic-07-laser-tip_5b66b404-5b6f-4bcb-8636-4bb8a7592649.webp?v=1792662282", FILES + "onelaser-frosted-matte-acrylic-05-perfect-for_80eca4d1-b9fd-4af9-b150-d9c94659b100.webp?v=1792662281"] },
  "1-8-mirror-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting": { ...ACRYLIC, name: "Mirror Acrylic", short: "Mirror", line: "A polished mirror face in color.", finish: "Mirror", uses: "Signs and lettering, event décor, jewelry, cake toppers, keychains, wall décor.", tip: "Each color engraves a little differently. Test a small spot first." },
  "1-8-glitter-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting": { ...ACRYLIC, name: "Glitter Acrylic", short: "Glitter", line: "Packed with glitter. Light doesn't pass through.", finish: "Glitter, opaque", uses: "Cake toppers, party and wedding décor, ornaments, jewelry, keychains, signs.", tip: "Each color engraves a little differently. Test a small spot first." },
  "1-8-translucent-acrylic-sheets-12-12-4-pack-for-laser-engraving-cutting": { ...ACRYLIC, name: "Translucent Acrylic", short: "Translucent", line: "Clear, bright color that lets light through.", finish: "Translucent", uses: "Lighted signs, lamps, window décor, decorative panels, jewelry, ornaments.", tip: "The color changes with the light behind it. Check it under the light you'll use." },
  "makerdepot-1-5mm-heritage-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting": { ...LEATHER, name: "Heritage Leatherette", short: "Heritage", thick: "1.5 mm", line: "Classic leather look, 1.5 mm thick.", finish: "Leather texture, black backing", uses: "Hat patches, apparel, bags, labels, keychains, gifts.", tip: "Run a small test with each color before the real job.", settings: { cut: ["1.5 mm", "20 mm/s", "90%"] } },
  "makerdepot-1-0mm-no-foam-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting": { ...LEATHER, name: "No-Foam Leatherette", short: "No-Foam", thick: "1.0 mm", line: "Thin and flexible, with no black foam layer.", finish: "Leather texture, no black foam layer", uses: "Hat patches, beanies, apparel, labels, monograms, bags.", tip: "Each color engraves a little differently. Test a small spot first.", settings: {} },
  "makerdepot-carbon-fiber-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting": { ...LEATHER, name: "Carbon Fiber Leatherette", short: "Carbon Fiber", line: "Carbon fiber texture over a contrasting backing.", finish: "Carbon fiber texture", uses: "Hat patches, car-themed pieces, apparel, bags, keychains.", tip: "Each color engraves a little differently. Test a small spot first.", settings: {} },
  "makerdepot-metallic-texture-leatherette-sheets-12-20-5-pack-for-laser-engraving-cutting": { ...LEATHER, name: "Metallic Leatherette", short: "Metallic", line: "Metallic surface over a contrasting backing.", finish: "Metallic texture", uses: "Hat patches, logos, monograms, bags, wallets, gifts.", tip: "Each color engraves a little differently. Test a small spot first.", settings: {} },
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
