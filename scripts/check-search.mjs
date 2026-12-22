/* The header's quick search finds what people type (src/components/findProducts.js). "hydra 9" once found nothing: the
   name has a ™ in it (12-22). Add a line here for anything a visitor could not find. */
import { readFileSync } from "node:fs";
import { findProducts } from "../src/components/findProducts.js";
import { collections } from "../src/data/site.js";

const { products } = JSON.parse(readFileSync("src/data/catalog.json", "utf8")), fails = [];
const zh = { rotary: "旋转附件", acrylic: "亚克力板" };
const words = (p) => `${collections[p.category]?.title || ""} ${zh[p.category] || ""}`;
const find = (q) => findProducts(products, q, words).map((p) => p.name);
for (const [typed, first] of [["hydra 9", /^Hydra™ 9/], ["Hydra9", /^Hydra™ 9/], ["HYDRA™ 9", /^Hydra™ 9/], ["hydra 9 gen 2", /^Hydra™ 9 Gen2/], ["xrf", /^XRF/], ["cobra 10", /^Cobra™ 10/], ["vertigo", /^VertiGo/],
  ["rotary", /Rotary/], ["filter", /Filter/], ["lens", /Lens/], ["expand x2", /Expand X-2/], ["cw 5200", /CW-5200/], ["cw5200", /CW-5200/], ["acrylic", /Acrylic/], ["旋转", /Rotary|PiBurn/], ["亚克力", /Acrylic/], ["lightburn", /LightBurn/], ["chiller", /Chiller/]]) {
  const got = find(typed);
  if (!first.test(got[0] || "")) fails.push(`"${typed}" finds first: ${got[0] || "nothing"}`);
}
for (const p of products.filter((x) => x.kind === "machine")) if (!find(p.name.replace(/™/g, "")).includes(p.name)) fails.push(`"${p.name.replace(/™/g, "")}" does not find ${p.name}`);
for (const none of ["", "h", "zzzz", "!!"]) if (find(none).length) fails.push(`"${none}" must find nothing`);
if (find("hydra 9").some((n) => !/9/.test(n))) fails.push(`"hydra 9" also finds ${find("hydra 9").filter((n) => !/9/.test(n))}`);
for (const n of ["Hydra™ 7 Gen2", "Hydra™ 9 Gen2", "Hydra™ 13 Gen2", "Hydra™ 16 Gen2"]) if (!find("70w").includes(n)) fails.push(`"70w" does not find ${n}`);
if (find("laser").length > 6) fails.push("at most six products in the dropdown");
if (!/findProducts\(products, q/.test(readFileSync("src/components/Chrome.jsx", "utf8"))) fails.push("src/components/Chrome.jsx: the header's search must use findProducts");
if (fails.length) { console.error(`search: ${fails.length} problem(s)\n- ${fails.join("\n- ")}\nFix src/components/findProducts.js.`); process.exit(1); }
console.log("search: every machine and the usual words are found in the header's search");
