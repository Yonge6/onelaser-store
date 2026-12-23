/* The header's quick search finds what people type (src/components/findProducts.js). "hydra 9" once found nothing: the
   name has a ™ in it (12-22). Add a line here for anything a visitor could not find. */
import { readFileSync } from "node:fs";
import { findProducts, kindWords } from "../src/components/findProducts.js";
import { collections } from "../src/data/site.js";

const { products } = JSON.parse(readFileSync("src/data/catalog.json", "utf8")), fails = [];
const zh = (await import("../src/locales/zh.js")).default, words = kindWords(collections, (s) => zh[s] || s);
const find = (q) => findProducts(products, q, words).map((p) => p.name);
for (const [typed, first] of [["hydra 9", /^Hydra™ 9/], ["Hydra9", /^Hydra™ 9/], ["HYDRA™ 9", /^Hydra™ 9/], ["hydra 9 gen 2", /^Hydra™ 9 Gen2/], ["xrf", /^XRF/], ["cobra 10", /^Cobra™ 10/], ["vertigo", /^VertiGo/],
  ["rotary", /Rotary/], ["filter", /Filter/], ["lens", /Lens/], ["expand x2", /Expand X-2/], ["cw 5200", /CW-5200/], ["cw5200", /CW-5200/], ["acrylic", /Acrylic/], ["旋转", /Rotary|PiBurn/], ["亚克力", /Acrylic/], ["lightburn", /LightBurn/], ["chiller", /Chiller/],
  // gpt-review 12-22 (blocked): a model's letter and figure stand together, a machine is found by its kind and by its specs
  ["expand x3", /Expand X-3/], ["expand x 3", /Expand X-3/], ["expand x-2", /Expand X-2/], ["x3", /X-3/], ["laser", /^(XRF|Cobra|Hydra|VertiGo)/], ["lasers", /^(XRF|Cobra|Hydra|VertiGo)/], ["laser machines", /^(XRF|Cobra|Hydra|VertiGo)/], ["激光机", /^(XRF|Cobra|Hydra|VertiGo)/], ["cobra series", /^Cobra/], ["XRF系列", /^XRF/], ["rotaries", /Rotary|PiBurn/],
  ["true 3g", /^XRF/], ["2,000 mm/s", /^Hydra/], ["25 mm", /25 ?mm/], ["70 W", /^Hydra/], ["激光配件", /PiBurn|Filtra|Chiller/]]) {
  const got = find(typed);
  if (!first.test(got[0] || "")) fails.push(`"${typed}" finds first: ${got[0] || "nothing"}`);
}
for (const p of products.filter((x) => x.kind === "machine")) if (!find(p.name.replace(/™/g, "")).includes(p.name)) fails.push(`"${p.name.replace(/™/g, "")}" does not find ${p.name}`);
for (const [typed, must] of [["xrf 38", "XRF™ 38W"], ["70", "Hydra™ 7 Gen2"], ["hydra 9 pro 70w", "Hydra™ 9 Gen2"], ["hydra 9 hybrid 100w", "Hydra™ 9 Gen2"]]) if (!find(typed).includes(must)) fails.push(`"${typed}" does not find ${must}`);
/* A word only one version has counts for that version alone, also when the title or the specs say it (gpt-review 12-22, blocked). */
for (const [typed, must, not] of [["hydra 9 hybrid 100w", "Hydra™ 9 Gen2"], ["hydra 9 hybrid glass", "Hydra™ 9 Gen2"], ["hydra 9 pro 70 w", "Hydra™ 9 Gen2"], ["hydra 9 hybrid 70w", 0, "Hydra™ 9 Gen2"], ["hydra 9 pro glass", 0, "Hydra™ 9 Gen2"], ["hydra 13 pro 130w", 0, "Hydra™ 13 Gen2"], ["hydra 16 38w 70w", 0, "Hydra™ 16 Gen2"]]) {
  if (must && !find(typed).includes(must)) fails.push(`"${typed}" does not find ${must}`);
  if (not && find(typed).includes(not)) fails.push(`"${typed}" finds ${not}, which has no such version`);
}
/* A model, a figure with its unit, a fraction and a size are one thing each (gpt-review 12-22, blocked): never put together
   from pieces standing in different places. [typed, at least so many, what every product found must be]. */
const none = () => false;
for (const [typed, min, only] of [["hydra 9 gen 2 3g", 0, none], ["hydra 9 gen 2", 1, (n) => n === "Hydra™ 9 Gen2"], ["2G", 3, (n) => /^Cobra/.test(n)], ["hydra 9 g", 1, (n) => /^Hydra™ 9/.test(n)], ["1/4 acrylic", 0, none], ["1/8 acrylic", 4, (n) => /1\/8" .*Acrylic/.test(n)],
  ["12 x 12", 4, (n) => /12" × 12"/.test(n)], ["12x20", 4, (n) => /12" × 20"/.test(n)], ["hydra 2", 0, none],
  // gpt-review 12-22, second round
  ["hydra 16 pro 150w", 0, none], ["hydra 16 pro 150", 0, none], ["hydra 16 pro", 1, (n) => n === "Hydra™ 16 Gen2"], ["hydra 16 production", 1, (n) => n === "Hydra™ 16 Gen2"], ["12″ × 12″", 4, (n) => /12" × 12"/.test(n)], ["12” x 20”", 4, (n) => /12" × 20"/.test(n)], ["cobra 10 600 mm", 1, (n) => n === "Cobra™ 10"], ["cobra 10 1000mm", 1, (n) => n === "Cobra™ 10"], ["cobra 10 600 cm", 0, none], ["vertigo 16 mm", 1, (n) => /^VertiGo/.test(n)],
  ["1mm leatherette", 1, (n) => /1\.0mm/.test(n)], ["1.50 mm leatherette", 1, (n) => /1\.5mm/.test(n)], ["cobra 8 31.5", 1, (n) => n === "Cobra™ 8"], [".07 mm", 1, (n) => /^XRF/.test(n)], ["10", 1, (n) => !/100/.test(n)], ["co2", 6, () => true], ["4 pin", 1, (n) => /4-Pin/.test(n)]]) {
  const got = findProducts(products, typed, words, 99).map((p) => p.name), wrong = got.filter((n) => !only(n));
  if (wrong.length || got.length < min) fails.push(`"${typed}" finds ${got.length} (at least ${min} expected), wrong: ${wrong.join(", ") || "none"}`);
}
{
  const ui = readFileSync("src/components/ui.jsx", "utf8");
  if (!/export const usd = [^\n]*currency: cur\(\)/.test(ui)) fails.push('src/components/ui.jsx: usd() must write the store\'s own currency (cur()), or the search and the menus show "$" on euros');
}
for (const n of ["Hydra™ 7 Gen2", "Hydra™ 9 Gen2", "Hydra™ 13 Gen2", "Hydra™ 16 Gen2"]) if (!find("4G").includes(n)) fails.push(`"4G" does not find ${n}`);
if (!find("25").some((n) => /25 ?mm/.test(n))) fails.push('"25" does not find the 25mm lens');
if (find("hydra 9 pro 100w").includes("Hydra™ 9 Gen2")) fails.push('"hydra 9 pro 100w" finds the Hydra 9 Gen2, whose Pro is 70W: versions must be matched one by one');
for (const none of ["", "h", "zzzz", "!!"]) if (find(none).length) fails.push(`"${none}" must find nothing`);
if (find("hydra 9").some((n) => !/9/.test(n))) fails.push(`"hydra 9" also finds ${find("hydra 9").filter((n) => !/9/.test(n))}`);
for (const n of ["Hydra™ 7 Gen2", "Hydra™ 9 Gen2", "Hydra™ 13 Gen2", "Hydra™ 16 Gen2"]) if (!find("70w").includes(n)) fails.push(`"70w" does not find ${n}`);
if (find("laser").length > 6) fails.push("at most six products in the dropdown");
if (!/findProducts\(products(?:\.filter\(\(p\) => !soon\(p\.handle\)\))?, q/.test(readFileSync("src/components/Chrome.jsx", "utf8"))) fails.push("src/components/Chrome.jsx: the header's search must use findProducts");
{
  const page = readFileSync("src/pages/Collection.jsx", "utf8");
  if (!/findProducts\(products, search, kindWords\(collections, t\), Infinity\)/.test(page) || !/if \(order\) l\.sort\(/.test(page)) fails.push("src/pages/Collection.jsx: the preview site's result page must take findProducts' whole list and its order, or it shows other products first than the dropdown");
}
{ // from one result page to another only the "?q=" changes: the panel must close itself (gpt-review 12-22, blocked)
  const chrome = readFileSync("src/components/Chrome.jsx", "utf8");
  if (!/if \(q\.trim\(\)\) \{ setSearch\(false\); go\(/.test(chrome) || !/onSubmit=\{submit\} onClick=\{\(e\) => \{ if \(e\.target\.closest\("a"\)\) setSearch\(false\); \}\}/.test(chrome)) fails.push("src/components/Chrome.jsx: the search panel must close when the search is sent and when a link in it is followed");
}
if (fails.length) { console.error(`search: ${fails.length} problem(s)\n- ${fails.join("\n- ")}\nFix src/components/findProducts.js (or the file named).`); process.exit(1); }
console.log("search: every machine and the usual words are found in the header's search");
