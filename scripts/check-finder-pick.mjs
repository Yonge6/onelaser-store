// Fails the build when the machine finder's "Our pick for you" panel (src/components/finderPick.js) says something the
// catalog does not back, for any set of answers:
//  - "fits" for a piece that is larger than the bed (the "up to" sizes are rounded: the XT's 23.6 × 11.8 in. bed is not 24 × 12);
//  - an upgrade or "also worth a look" machine whose bed cannot hold the visitor's largest piece;
//  - a fume-filter price that is the single pre-filter instead of the full 3-stage set, or a filter box named for a machine
//    the catalog does not match it to (Compact X: XRF; Expand X-2: Hydra);
//  - an upgrade price for a machine with several versions (Pro / Hybrid) that does not say "from";
//  - a bed size written by hand that differs from the catalog (the XRF is 24 × 12 in., as its own page says; the XT 23.6 × 11.8).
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
const { pickFor, pickedOption, pickedVersion, M, SIZES, STEPS, fits, fitsExactly, rank, byHandle } = await import(pathToFileURL(out).href);

const opts = (id) => STEPS.find((s) => s.id === id).options.map(([v]) => v);
const keyOf = Object.fromEntries(Object.entries(M).map(([k, m]) => [m.handle, k]));
const bad = new Set();
const mats = [["wood"], ["wood", "photo"], ["drinkware"], ["wood", "coated", "stone"]];
for (const size of opts("size")) for (const work of opts("work")) for (const shop of opts("shop")) for (const vent of opts("vent")) for (const material of mats) for (const round of opts("round")) {
  const a = { size, work, shop, vent, material, round };
  for (const key of Object.keys(M)) {
    if (work !== "engrave" && key !== "vertigo") for (const n of pickFor(a, key, null).notes) if (/VertiGo/.test(n)) bad.add(`${key} / work ${work}, round ${round}: a note offers the VertiGo to someone who also cuts, it cannot cut ("${n.slice(0, 60)}")`);
    if (!M[key].vertical && !fits(M[key], SIZES[size])) continue; // the finder never picks a flatbed the piece does not fit
    const p = pickFor(a, key, null);
    const fam = key.replace(/\d+$/, "");
    if (!M[key].vertical) {
      const exact = fitsExactly(M[key], SIZES[size]);
      if (!exact && p.fit && !/at the limit/.test(p.fit)) bad.add(`${key} / size ${size}: says the piece fits, but the bed is ${M[key].w} × ${M[key].h} in.`);
    }
    const bed = /(\d[\d.]*) × (\d[\d.]*) in\.? bed/.exec(p.lead);
    if (bed && (Math.abs(bed[1] - M[key].w) > 0.06 || Math.abs(bed[2] - M[key].h) > 0.06)) bad.add(`${key}: lead writes the bed as ${bed[1]} × ${bed[2]} in.; it is ${M[key].w} × ${M[key].h}, take it from the catalog`);
    const upKey = p.up && keyOf[p.up.handle];
    if (key === "vertigo" && upKey === "xrf" && !fitsExactly(M.xrf, SIZES[size])) bad.add(`vertigo / size ${size}: offers the XRF for flat pieces that are larger than its bed`);
    if (upKey && !M[upKey].vertical && !fits(M[upKey], SIZES[size])) bad.add(`${key} / size ${size}: suggests ${upKey}, whose bed cannot hold the piece`);
    if (upKey && byHandle[p.up.handle].priceVaries && !/from \$/.test(p.up.text)) bad.add(`${key}: upgrade to ${upKey} quotes one version's price without "from"`);
    const fume = p.notes.find((n) => /smoke indoors|filters the smoke/.test(n));
    if (vent === "in") {
      if (!fume) bad.add(`${key}: no fume note for an indoor shop`);
      const want = { xrf: ["Compact X", "compact-x-filtrabox-replacement-filters"], hydra: ["Expand X-2", "expand-x-2-filtrabox-replacement-filters"] }[fam];
      for (const box of ["Micro", "Compact X", "Expand X-2", "Expand X-3"]) if (fume?.includes(`FiltraBox ${box}`) && box !== want?.[0]) bad.add(`${key}: names the FiltraBox ${box}, which the catalog does not match to it`);
      if (want && fume) {
        const set = byHandle[want[1]]?.variants?.find((v) => v.title === "3-Stage Filter Pack");
        const quoted = new RegExp(`set is \\$${set?.price.toLocaleString("en-US")}(?![\\d,])`);
        if (set && !quoted.test(fume)) bad.add(`${key}: fume note does not quote the 3-stage set ($${set.price})`);
        if (!fume.includes(`FiltraBox ${want[0]}`)) bad.add(`${key}: fume note does not name the FiltraBox ${want[0]}`);
      }
    }
  }
}
/* VertiGo engraves round items only: it must not be offered to anyone who also cuts. */
for (const work of ["both", "cut"]) for (const size of opts("size")) for (const shop of opts("shop")) for (const round of opts("round")) for (const material of [...mats, ["wood", "drinkware"]])
  if (rank({ size, work, shop, round, material }).some((r) => r.key === "vertigo")) bad.add(`vertigo is offered for "${work}" work (${material.join(" + ")}, ${round}): it cannot cut`);
if (rank({ size: "s", work: "engrave", shop: "side", round: "most", material: ["drinkware"] })[0]?.key !== "vertigo") bad.add("vertigo is no longer the pick for engraving tumblers");
/* The result card shows, finances and adds the version the panel recommends: Hybrid for cutting, Pro for engraving
   (a Hydra 16 Hybrid recommendation must not show the cheaper Pro's price). */
for (const key of ["hydra9", "hydra13", "hydra16"]) {
  const p = byHandle[M[key].handle];
  for (const [work, re] of [["cut", /hybrid/i], ["both", /hybrid/i], ["engrave", /\bpro\b/i]]) {
    const o = pickedOption(p, pickedVersion({ work }, key));
    const want = p.variants.filter((v) => re.test(v.title)).sort((x, y) => x.price - y.price)[0];
    if (!o || o.id !== want.id) bad.add(`${key} / work ${work}: the result card's option is ${o ? `"${o.title}" ${o.price}` : "none"}, expected "${want.title}" ${want.price}`);
  }
  if (pickedOption(p, pickedVersion({}, key))) bad.add(`${key} / no work answer: a version is picked although either fits (show "From" the lowest price instead)`);
}
{
  const card = fs.readFileSync(path.join(root, "src/components/Finder.jsx"), "utf8");
  const done = card.slice(card.indexOf("if (done && top)"), card.indexOf('className="fx-call-cta"'));
  if (/monthlyText\(top\.price\)|money\(top\.price\)|money\(top\.compareAt\)/.test(done)) bad.add("src/components/Finder.jsx result card prints top.price / top.compareAt: use the price of pickedOption(...) (the recommended version)");
  if (!/<AddButton product=\{top\} option=\{option\}/.test(done)) bad.add("src/components/Finder.jsx result card: <AddButton product={top} option={option} …> so the recommended version is the one added");
}
/* The pick's scene photo shows that exact machine (src/components/finderScenes.js): every machine has its own entry,
   the file exists, and no two machines of one family share a picture (a Hydra 13 pick once showed the Hydra 9 photo). */
{
  const { SCENE } = await import(pathToFileURL(path.join(root, "src/components/finderScenes.js")).href);
  const owner = {};
  for (const key of Object.keys(M)) {
    const s = SCENE[key];
    if (!s) { bad.add(`src/components/finderScenes.js has no picture for "${key}": add one that shows that model (its model number readable)`); continue; }
    if (!fs.existsSync(path.join(root, "public/assets", s.file))) bad.add(`src/components/finderScenes.js: public/assets/${s.file} (for "${key}") does not exist`);
    if (owner[s.file]) bad.add(`src/components/finderScenes.js: "${key}" and "${owner[s.file]}" share ${s.file}; each machine needs a picture of its own model`);
    owner[s.file] = key;
  }
  for (const key of Object.keys(SCENE)) if (!M[key]) bad.add(`src/components/finderScenes.js lists "${key}", which is not a machine in finderRules.js M`);
}
if (bad.size) { console.error("[finder-pick] The pick panel says something the catalog does not back:\n  " + [...bad].slice(0, 20).join("\n  ")); process.exit(1); }
console.log("finder-pick: fit lines, upgrades and filter prices match the catalog for every set of answers.");
