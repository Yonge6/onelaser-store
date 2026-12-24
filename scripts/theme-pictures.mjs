/* The pictures the theme build puts into shopify-theme/assets, by the name they get there, and the guard before it clears that folder. */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// "pay" (payment icons) belongs to the preview's cart; the store draws its own express buttons
const SKIP = new Set(["pay", "wiki-hero-lineup.jpg"]);
export function themePictures(root = ".") {
  const all = new Map();
  const walk = (dir, prefix = "") => {
    for (const f of readdirSync(dir)) {
      if (!prefix && SKIP.has(f)) continue;
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p, `${prefix}${f}-`);
      else all.set(`os26-${prefix}${f}`, p);
    }
  };
  walk(join(root, "public/assets"));
  const spin = join(root, "src/shopify/spin");
  for (const set of readdirSync(spin)) for (const f of readdirSync(join(spin, set))) all.set(`os26-spin-${set}-${f}`, join(spin, set, f));
  return all;
}

/* A file put straight into the theme's folder would be deleted by the build, and git could not bring it back: the build stops
   before it deletes anything. Not meant: what the build makes itself (scripts, styles, fonts) and pictures that have their source. */
export function stopOnStrays(out, pictures, root = ".") {
  const names = execFileSync("git", ["ls-files", "-z", "--others", "--modified", "--", out], { cwd: root, encoding: "utf8" }).split("\0"); // -z: names in any script, as they are
  const strays = [...new Set(names)].filter((f) => f && existsSync(join(root, f))).map((f) => f.slice(out.length + 1))
    .filter((f) => f.startsWith("os26-") && !/\.(js|css|woff2?)$/.test(f) && !pictures.has(f));
  if (strays.length) throw new Error(`theme build stopped, nothing was deleted: ${strays.join(", ")} in ${out} has no source, and the build would clear it. Move it to public/assets/<folder>/<name> (it comes here as os26-<folder>-<name>), or delete it if it is no longer needed.`);
}
