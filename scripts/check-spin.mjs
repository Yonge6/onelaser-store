// The 360° view (src/shopify/spin.js): every machine that has it has all 79 pictures of its own, every word on it exists
// in all five languages, and its phone tab is as high as the theme's Image and Video tabs (32px; a higher one pushed the
// other two out of line, 12-22). Fix: render the missing picture into src/shopify/spin/<set>/, add the word to WORDS, or
// give .os26-spin-tab its height back.
import { existsSync, readFileSync, readdirSync } from "node:fs";

const bad = [];
const js = readFileSync("src/shopify/spin.js", "utf8");
const css = readFileSync("src/shopify/spin.css", "utf8");
const liquid = readFileSync("shopify-theme/snippets/os26-spin.liquid", "utf8");
const two = (n) => String(n).padStart(2, "0");
const want = [...Array(36).keys()].flatMap((i) => [`c${two(i)}`, `o${two(i)}`]).concat([1, 2, 3, 4, 5, 6, 7].map((k) => `m${k}`));
const sets = [...liquid.matchAll(/'os26-spin-([\w-]+)-c00\.webp'/g)].map((m) => m[1]);
if (!sets.length) bad.push("os26-spin.liquid names no machine");
if (new Set(sets).size !== sets.length) bad.push("os26-spin.liquid: two machines share one set of pictures; each shows its own model");
for (const s of sets) for (const k of want) if (!existsSync(`src/shopify/spin/${s}/${k}.webp`)) bad.push(`src/shopify/spin/${s}/${k}.webp is missing`);
for (const s of readdirSync("src/shopify/spin")) if (!sets.includes(s)) bad.push(`src/shopify/spin/${s} belongs to no machine in os26-spin.liquid`);
const words = new Function(`return ${js.match(/const WORDS = (\{[\s\S]*?\n {2}\});/)[1]}`)();
const said = new Set([...js.matchAll(/\b(?:t|say)\("([^"]+)"\)/g)].map((m) => m[1]).concat("Drag to turn", "Open the lid", "Close the lid", "Try again"));
for (const code of ["zh", "ja", "es", "fr", "de"]) for (const w of said) if (!words[code]?.[w]) bad.push(`spin.js WORDS.${code} has no "${w}"`);
if (!/^\.os26-spin-tab \{ box-sizing: border-box;[^}]* height: 32px;/m.test(css)) bad.push("spin.css: .os26-spin-tab must be 32px high (border-box), like the theme's two tabs beside it");
// three faults of the 12-22 review, each kept out by the shape of the code
if (js.split("cancelAnimationFrame(").length !== 2) bad.push("spin.js: stop a turn with halt() only; cancelAnimationFrame anywhere else leaves the lid button locked when the view is closed mid-turn");
if (!js.includes(".map(load))")) bad.push("spin.js swing(): load the lid-open, lid-closed and in-between pictures as sets of their own; in one count, lost open pictures go unnoticed");
if (!js.includes("const deg = k.slice(1) * 10")) bad.push("spin.js draw(): the angle read out must be that of the picture on show (k), not the one asked for (i)");
if (!js.includes("vel = 0; drag = null;\n    box.hidden = true")) bad.push("spin.js close(): drop the drag before hiding, or the angle becomes NaN when the pointer moves on");
if ((js.match(/^ +handOver\(\);/gm) || []).length < 2) bad.push("spin.js: call handOver() before the lid button is hidden or disabled, or the keyboard is lost");
if (bad.length) { console.error("360° view:\n  " + bad.slice(0, 20).join("\n  ")); process.exit(1); }
console.log(`360° view: ${sets.length} machine(s), ${want.length} pictures each, 5 languages`);
