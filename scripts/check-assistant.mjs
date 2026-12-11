// The shopping assistant (the "Need help choosing?" button in the corner and its chat panel) is on every page of the
// store (the team asked: it should exist on every page). Fails the build when:
//  - src/shopify/entry.jsx starts it only on some pages (a condition in front of mount("os26-assistant", …));
//  - entry.jsx no longer makes its place on pages of the old design (they have no place of their own);
//  - layout/os26.liquid loses its place, or snippets/os26-chrome.liquid loses "#os26-layer", where that place is made.
// Fix: keep mount("os26-assistant", …) unconditional at the end of start(), and the lines that create the
// "os26-assistant" element inside layer() when the page has none.
// Usage: node scripts/check-assistant.mjs [path to entry.jsx, for testing this check on a copy]
import fs from "fs";
const bad = [];
const file = process.argv[2] || "src/shopify/entry.jsx";
const entry = fs.readFileSync(file, "utf8");
const line = entry.split("\n").find((l) => l.includes('mount("os26-assistant"'));
if (!line) bad.push(`${file}: the assistant is no longer started (mount("os26-assistant", …))`);
else if (!/^\s*mount\("os26-assistant"/.test(line)) bad.push(`${file}: the assistant must start on every page, with no condition in front of mount("os26-assistant", …):\n    ${line.trim()}`);
if (!/\.id = "os26-assistant";[\s\S]{0,80}layer\(\)\.append\(/.test(entry)) bad.push(`${file}: pages of the old design need their assistant place made inside layer() (spot.id = "os26-assistant"; layer().append(spot))`);
const layout = fs.readFileSync("shopify-theme/layout/os26.liquid", "utf8");
if (!/<div id="os26-assistant"><\/div>/.test(layout)) bad.push('shopify-theme/layout/os26.liquid: the place <div id="os26-assistant"></div> is missing');
const chrome = fs.readFileSync("shopify-theme/snippets/os26-chrome.liquid", "utf8");
if ((chrome.match(/<div id="os26-layer"><\/div>/g) || []).length < 2) bad.push("shopify-theme/snippets/os26-chrome.liquid: both the 'footer' and 'layer' parts need <div id=\"os26-layer\"></div> (the assistant goes inside it)");
if (bad.length) {
  console.error(`assistant on every page: ${bad.length} problem(s)\n  - ${bad.join("\n  - ")}`);
  process.exit(1);
}
console.log("assistant: started on every page");
