// Fails the build when the machine finder's "Our pick for you" panel (src/components/finderPick.js) says something the
// catalog does not back, for any set of answers:
//  - "fits" for a piece that is larger than the bed (the "up to" sizes are rounded: a 23.6 × 11.8 in. bed is not 24 × 12);
//  - an upgrade or "also worth a look" machine whose bed cannot hold the visitor's largest piece;
//  - a fume-filter price that is the single pre-filter instead of the full 3-stage set.
// Fix: build the line from fitsExactly() / fits() in finderRules.js and the variant prices in the catalog.
import { build } from "esbuild";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "node_modules", ".os26-check", "finder-pick.mjs"); // inside the project, so "react" resolves
await build({
  stdin: { contents: 'export * from "./src/components/finderPick.js"; export * from "./src/components/finderRules.js"; export { byHandle } from "./src/lib.js";', resolveDir: root, loader: "js" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".js": "jsx", ".json": "json" },
  external: ["react", "react-dom"], define: { "import.meta.env.BASE_URL": '"/"' },
});
const { pickFor, M, SIZES, STEPS, fits, fitsExactly, byHandle } = await import(pathToFileURL(out).href);

const opts = (id) => STEPS.find((s) => s.id === id).options.map(([v]) => v);
const keyOf = Object.fromEntries(Object.entries(M).map(([k, m]) => [m.handle, k]));
const bad = new Set();
const mats = [["wood"], ["wood", "photo"], ["drinkware"], ["wood", "coated", "stone"]];
for (const size of opts("size")) for (const work of opts("work")) for (const shop of opts("shop")) for (const vent of opts("vent")) for (const material of mats) for (const round of opts("round")) {
  const a = { size, work, shop, vent, material, round };
  for (const key of Object.keys(M)) {
    if (M[key].vertical || !fits(M[key], SIZES[size])) continue; // the finder never picks a flatbed the piece does not fit
    const p = pickFor(a, key, null);
    const exact = fitsExactly(M[key], SIZES[size]);
    if (!exact && p.fit && !/at the limit/.test(p.fit)) bad.add(`${key} / size ${size}: says the piece fits, but the bed is ${M[key].w} × ${M[key].h} in.`);
    const upKey = p.up && keyOf[p.up.handle];
    if (upKey && !M[upKey].vertical && !fits(M[upKey], SIZES[size])) bad.add(`${key} / size ${size}: suggests ${upKey}, whose bed cannot hold the piece`);
    for (const n of p.notes) {
      const singles = ["micro-filtrabox-replacement-filters", "compact-x-filtrabox-replacement-filters"].map((h) => byHandle[h] && `$${byHandle[h].price}`).filter(Boolean);
      if (/filters the smoke indoors/.test(n) && singles.some((s) => n.includes(`set is ${s}`) || n.includes(`(${s})`) && /filter packs/.test(n))) bad.add(`${key}: fume note quotes the single pre-filter price as the filter set`);
    }
  }
}
if (bad.size) { console.error("[finder-pick] The pick panel says something the catalog does not back:\n  " + [...bad].slice(0, 20).join("\n  ")); process.exit(1); }
console.log("finder-pick: fit lines, upgrades and filter prices match the catalog for every set of answers.");
