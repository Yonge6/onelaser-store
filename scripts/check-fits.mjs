// The accessories list's "Fits my machine" filter (src/pages/Collection.jsx) keeps only accessories listed in `fits`
// (src/data/site.js). Fails the build when an accessory in the catalog is missing there (it would vanish from the
// list as soon as a machine is picked) or names a machine that is not one of MACHINE_FITS.
// Fix: add the accessory's handle to `fits` with the machines its store page names ([] if none), source in a comment.
import fs from "fs";
const catalog = JSON.parse(fs.readFileSync("src/data/catalog.json", "utf8"));
const items = Array.isArray(catalog) ? catalog : catalog.products || Object.values(catalog);
const site = fs.readFileSync("src/data/site.js", "utf8");
const block = (site.match(/export const fits = \{([\s\S]*?)\n\};/) || [])[1] || "";
const machines = new Set([...((site.match(/export const MACHINE_FITS = \[([\s\S]*?)\n\];/) || [])[1] || "").matchAll(/\["([\w-]+)",/g)].map((m) => m[1]));
const groups = Object.fromEntries([...site.matchAll(/^const ([A-Z_]+) = \[([^\]]*)\];/gm)].map((m) => [m[1], [...m[2].matchAll(/"([\w-]+)"/g)].map((x) => x[1])]));
const listed = new Map([...block.matchAll(/^\s*"([^"]+)":\s*(\[[^\]]*\]|[A-Z_]+)/gm)].map((m) => [m[1], m[2].startsWith("[") ? [...m[2].matchAll(/"([\w-]+)"/g)].map((x) => x[1]) : groups[m[2]]]));
const bad = [];
for (const p of items.filter((p) => p.kind === "accessory")) if (!listed.has(p.handle)) bad.push(`"${p.handle}" (${p.name}) is not in fits`);
for (const [h, ids] of listed) {
  if (!ids) bad.push(`"${h}": its machine list is not a known name (use [...] or one of ${Object.keys(groups).join(", ")})`);
  else for (const id of ids) if (!machines.has(id)) bad.push(`"${h}": "${id}" is not one of MACHINE_FITS`);
}
if (!machines.size) bad.push("MACHINE_FITS was not found in src/data/site.js");
if (bad.length) {
  console.error(`accessory fits (src/data/site.js): ${bad.length} problem(s)\n  - ${bad.join("\n  - ")}`);
  process.exit(1);
}
console.log(`accessory fits: all ${listed.size} accessories listed`);
