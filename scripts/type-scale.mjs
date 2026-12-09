/* The type scale of the store (docs/ui-spec.md): the sizes the home page is built on, and nothing in between.
   Used by scripts/check-type-scale.mjs (build check) and, once, to move every page onto it (node scripts/type-scale.mjs --apply). */
export { SIZES, WEIGHTS, nearest, weight } from "../src/typeScale.js";
import { SIZES, nearest, weight } from "../src/typeScale.js";
/* Decorations, not text: the big quote mark on the owners' wall, the measure labels drawn inside a machine diagram. */
export const EXEMPT = [".iowners-mark", ".sp-dimt"];

if (process.argv.includes("--apply")) {
  const { readFileSync, writeFileSync } = await import("node:fs");
  for (const file of process.argv.slice(3).filter((f) => !f.startsWith("--"))) {
    let changed = 0;
    const css = readFileSync(file, "utf8").replace(/([^{}]*)\{([^{}]*)\}/g, (all, sel, body) => {
      if (EXEMPT.some((e) => sel.includes(e))) return all;
      let b = body;
      const fs = b.match(/font-size:\s*([\d.]+)px/);
      const fluid = b.match(/font-size:\s*clamp\([^;]*\)/);
      let to = null;
      if (fs) to = nearest(parseFloat(fs[1]));
      if (fluid) to = 20;
      if (to) {
        b = b.replace(/font-size:\s*(?:[\d.]+px|clamp\([^;]*\))/, `font-size: ${to}px`);
        /* A line height in px follows the size; a unitless one (1.2…) already does. One that is much taller than the
           text (a "×" or a number centred in a round button by line-height = its height) stays as it is. */
        const was = fs ? parseFloat(fs[1]) : to;
        b = b.replace(/line-height:\s*([\d.]+)px/, (m, lh) => (Number(lh) / was > 1.7 || new RegExp(`(?:^|;)\\s*height:\\s*${lh}px`).test(b) ? m : `line-height: ${SIZES[to]}px`));
      }
      b = b.replace(/font-weight:\s*(\d{3})/g, (m, w) => `font-weight: ${weight(Number(w))}`);
      if (b !== body) changed += 1;
      return `${sel}{${b}}`;
    });
    writeFileSync(file, css);
    console.log(`${file}: ${changed} rules moved onto the type scale`);
  }
}
