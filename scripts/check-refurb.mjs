/* Refurbished machines (docs/refurbished.md): what the pages must keep, so an unfinished, sold or wrongly described
   machine is never offered. Run by npm run theme. */
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(`shopify-theme/${f}`, "utf8").replace(/\{%-?\s*comment\s*-?%\}[^]*?\{%-?\s*endcomment\s*-?%\}/g, "");
const list = read("sections/os26-refurb.liquid"), item = read("sections/os26-refurb-item.liquid"), todo = read("snippets/os26-refurb-check.liquid"), data = read("snippets/os26-data.liquid");
const bad = [];
const need = (ok, why) => { if (!ok) bad.push(why); };
const form = item.indexOf("form 'product'"), guard = item.lastIndexOf("if rf_todo == blank", form), final = item.indexOf("Final sale.");
need(form > 0 && guard > 0 && !item.slice(guard, form).includes("endif"), "os26-refurb-item: the buy form must sit inside {% if rf_todo == blank %}");
need(final > 0 && final < form, "os26-refurb-item: the final-sale line must stand above the buy button");
need(/if rf_todo != blank -%}\s*\{%- continue/.test(list) && /unless p\.available -%}\s*\{%- continue/.test(list), "os26-refurb: sold and unfinished machines must be left out of the list");
need(/if rf_n == 0 and rf_draft/.test(list) && /if theme\.role != 'main' -%}\{%- assign rf_draft = true/.test(list), "os26-refurb: sample machines may be printed only when theme.role is not 'main'");
need(/if theme\.role != 'main' and product\.type != 'Refurbished machine'[^%]*-%}\s*\{%- assign rf_sample = section/.test(item), "os26-refurb-item: the sample may be shown only when theme.role is not 'main'");
need(/os26-refurb-check/.test(data) && /os26_refurb == 'none'[^]*display:none/.test(data), "os26-data: the menu link must stay hidden while no refurbished machine can be bought");
need(/product\.type == 'Refurbished machine' and template\.suffix != 'os26-refurb'[^]*?location\.replace/.test(data), "os26-data: a refurbished machine opened with another template must be sent to its own, or it can be bought while unfinished");
{
  const menu = readFileSync("src/components/Chrome.jsx", "utf8"), phone = menu.slice(menu.indexOf('className="mnav-machines"'));
  need((phone.match(/n\.more(\.filter|\.map)/g) || []).length >= 2 && /mnav-links a\[href\*="\/collections\/refurbished"\]/.test(data), "Chrome.jsx: the phone menu's Lasers part must list n.more too (Refurbished is there), and os26-data must hide it there while nothing is on sale");
}
{
  const bot = readFileSync("src/components/Assistant.jsx", "utf8"), start = bot.indexOf("function reply(raw, product)");
  const own = bot.indexOf('has(s, ["refurb"])', start), first = bot.indexOf("lookup(s, quickAnswers", start), help = bot.indexOf("need a chiller", start);
  need(own > start && own < first && own < help && bot.slice(own, first).includes('view === "os26-refurb"'), "Assistant.jsx reply(): the refurbished answer (final sale, shorter warranty) must come before every other answer, or shoppers are promised 30-day returns");
}
for (const w of ["price{%", "serial number", "condition", "warranty length", "below the new machine", "stock of exactly 1"]) need(todo.includes(w), `os26-refurb-check: no longer checks "${w.replace("{%", "")}"`);
for (const [f, s] of [["os26-refurb", list], ["os26-refurb-item", item]]) {
  const w = /\bas[- ]is\b|sold out|like new|certified|30-day returns/i.exec(s);
  need(!w, `${f}: says "${w?.[0]}". "As is" clashes with the written warranty, "sold out" must never show, and nothing promises more than "refurbished"`);
}
if (bad.length) { console.error(`Refurbished machines:\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log("refurbished machines: only complete, unsold machines can be bought");
