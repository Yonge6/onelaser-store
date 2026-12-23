/* The big feature tiles of the machine pages (the user, 12-23: "这些图可以稍微被文字遮盖，叠加一个黑色渐变就行"): the picture fills the tile and reaches
   under the words, only a black gradient lies on it; no picture with an empty black lower part. And the first XRF's page shows no picture with the
   Gen2 badge or of a Gen2-only part ("这个图是Gen2的"). */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const fails = [], css = readFileSync("src/shopify/pdp.css", "utf8"), pages = readdirSync("theme-patches").filter((f) => /^product\..*\.json$/.test(f));
for (const l of css.split("\n")) if (/os26-hl-core/.test(l) && /object-fit: contain/.test(l) && !/os26-hl-worded/.test(l)) fails.push(`src/shopify/pdp.css: a tile's picture fills the tile (cover); only the speed comparison with words of its own is shown whole: ${l.trim().slice(0, 120)}`);

const tiles = new Set();
for (const f of pages) {
  const data = JSON.parse(readFileSync(`theme-patches/${f}`, "utf8").replace(/^\s*\/\*[^]*?\*\//, ""));
  for (const s of Object.values(data.sections)) for (const b of Object.values(s.blocks || {})) if (b.settings?.claim && b.settings.image_asset && !b.settings.worded) tiles.add(b.settings.image_asset);
  if (/front-cobra-\d+-front/.test(JSON.stringify(data.sections))) fails.push(`${f}: a card shows the Cobra edge to edge ("太饱满了", the user 12-23); use os26-cobra-full-<size>.webp, with air around it`);
  if (f === "product.xrf-model.json") for (const [re, why] of [[/SmartWorkflowSeeFullBed/, "Gen2 badge: use os26-xrf-full-bed.webp"], [/BusinessExpansionContinuousJob|FeatureOverviewCapabilitiesVariant4|FeatureOverviewHero_v3|RFFasterResponseVariant2|SmartWorkflowPrintCut|SpeedMotion|cover-speed-gen2|xrf-gen2-beam/, "a Gen2 picture"], [/ReliabilitySafetyRunCleanerVariant2_EN_v2\.webp/, "the Gen2's own version: use the .jpg"]])
    for (const m of JSON.stringify(Object.values(data.sections).filter((s) => !s.disabled)).matchAll(new RegExp(`[\\w./:-]*(?:${re.source})[\\w./:-]*`, "g"))) fails.push(`${f}: ${m[0]} is on the first XRF's page (${why})`);
}
if (tiles.size < 10) fails.push(`only ${tiles.size} tile pictures found: this check no longer reads the pages`);

/* How far down something can be seen: the last row with 3% of its points brighter than 45. Read with macOS's own sips; elsewhere this part is left out. */
if (process.platform === "darwin") {
  const dir = mkdtempSync(join(tmpdir(), "os26-tiles-"));
  try {
    for (const name of tiles) {
      const file = `shopify-theme/assets/${name}`, out = join(dir, "x.bmp");
      execFileSync("sips", ["-s", "format", "bmp", "-z", "200", "200", file, "--out", out], { stdio: "ignore" });
      const b = readFileSync(out), at = b.readUInt32LE(10), w = b.readInt32LE(18), hh = b.readInt32LE(22), h = Math.abs(hh), n = b.readUInt16LE(28) / 8, row = Math.ceil((w * n) / 4) * 4;
      let last = 0;
      for (let y = 0; y < h; y++) { let lit = 0; const o = at + (hh > 0 ? h - 1 - y : y) * row; for (let x = 0; x < w; x++) if (Math.max(b[o + x * n], b[o + x * n + 1], b[o + x * n + 2]) > 45) lit++; if (lit > w * 0.03) last = y; }
      if (process.env.SHOW) console.log(name, Math.round((last / h) * 100));
      if (last / h < 0.62) fails.push(`shopify-theme/assets/${name}: nothing to see below ${Math.round((last / h) * 100)}% of its height; crop it closer or redraw it, so that it reaches under the words`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (fails.length) { console.error(`tiles: ${fails.length} problem(s)`); for (const f of fails) console.error("- " + f); process.exit(1); }
console.log(`tiles: ${tiles.size} pictures fill their tiles; the first XRF shows no Gen2 picture`);
