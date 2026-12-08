/* Builds the files of the redesign for the 1laser.com Shopify theme into shopify-theme/ (npm run theme):
   the page script and stylesheet (vite.shopify.config.mjs) plus the pictures in public/assets, all named "os26-…". */
import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = "shopify-theme/assets";
for (const f of readdirSync(out)) if (f.startsWith("os26-")) rmSync(join(out, f));
execFileSync("npx", ["vite", "build", "-c", "vite.shopify.config.mjs"], { stdio: "inherit" });

/* Theme assets are one flat folder: "front/cobra-8-front.webp" → "os26-front-cobra-8-front.webp" (shopAssetName in src/shopify/shop.js).
   "pay" (payment icons) belongs to the cart, which the theme does not carry yet. */
const SKIP = new Set(["pay", "wiki-hero-lineup.jpg"]);
const walk = (dir, prefix = "") => {
  for (const f of readdirSync(dir)) {
    if (!prefix && SKIP.has(f)) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, `${prefix}${f}-`);
    else cpSync(p, join(out, `os26-${prefix}${f}`));
  }
};
walk("public/assets");
/* Each picture's address with its version, for the page script (shopAsset in src/shopify/shop.js). */
const pics = readdirSync(out).filter((f) => /\.(jpe?g|png|webp|svg)$/.test(f)).sort();
writeFileSync("shopify-theme/snippets/os26-assets.liquid", `{% doc %}\n  Written by scripts/shopify-theme.mjs (npm run theme). Do not edit by hand.\n{% enddoc %}\n{${pics.map((f) => `${JSON.stringify(f)}:{{ '${f}' | asset_url | json }}`).join(",")}}\n`);
console.log(`${readdirSync(out).length} theme assets in ${out}`);
