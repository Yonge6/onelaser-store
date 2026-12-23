// Pictures stay whole and centred in their box. In a grid box (display: grid + place-items: center) a picture with
// height: 100% (or 86%, the assistant's cards 12-22) does not stop at the box: the row grows to the picture's own height, the box cuts off the lower part and
// the machine looks too low (the comparison table, a square photo in a 240px box). Fails the build when such a box has no
// row of its own size.
// Fix: add "grid-template-rows: minmax(0, 1fr);" to the box's rule.
// Usage: node scripts/check-picture-box.mjs [css file, for testing this check on a copy]
import fs from "fs";
const files = process.argv[2] ? [process.argv[2]] : ["src/styles.css", "src/shopify/shop.css", "src/shopify/blog.css"];
const bad = [];
let seen = 0;
for (const f of files) {
  const css = fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, sel, body]) => sel.split(",").map((x) => [x.trim(), body]));
  const boxes = new Map();
  for (const [sel, body] of rules) boxes.set(sel, (boxes.get(sel) || "") + ";" + body);
  for (const [sel, body] of rules) {
    const box = /(?<![-\w])height:\s*\d+%/.test(body) && sel.match(/^(.+?)(?:\s*>\s*|\s+)img$/)?.[1];
    const b = box && boxes.get(box);
    if (!b || !/display:\s*grid/.test(b) || !/place-items:\s*center/.test(b)) continue;
    seen++;
    if (!/grid-template-rows|grid-template:/.test(b)) bad.push(`${f}: ${box} (its picture: "${sel}")`);
  }
}
if (bad.length) { console.error(`[picture box] these boxes cut off the lower part of a tall picture; add "grid-template-rows: minmax(0, 1fr);" to each:\n  ${[...new Set(bad)].join("\n  ")}`); process.exit(1); }
console.log(`picture boxes: pictures stay whole and centred (${seen} boxes)`);
