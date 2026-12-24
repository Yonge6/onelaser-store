/* The shopping assistant is really asked (its code bundled as in the theme build). Fails the build when it
   - offers a machine for bare metal (a CO₂ laser does not mark it), in any of the site's languages, or stops offering one for coated metal;
   - promises 30-day returns for software or training, which the Refund Policy makes final sale, or calls a machine final sale.
   - offers PVC or vinyl as something to cut, or does not understand an everyday question (order, sample, visit, hello).
   Refurbished machines have their own check (check-refurb.mjs). Run by npm run theme. */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const out = join(mkdtempSync(join(tmpdir(), "os26-answers-")), "assistant.mjs");
await build({ stdin: { contents: 'export { reply, normalize, headings } from "./src/components/Assistant.jsx"; export { byHandle } from "./src/lib.js"; export * as qa from "./src/components/answers.js"; export { HIDDEN } from "./src/data/site.js";', resolveDir: process.cwd(), loader: "js" }, bundle: true, format: "esm", platform: "node", outfile: out, jsx: "automatic", logLevel: "error",
  define: { __OS26_SHOP__: "true", "import.meta.env": '{"BASE_URL":"/"}' }, loader: { ".webp": "empty", ".jpg": "empty", ".png": "empty", ".svg": "empty", ".css": "empty" },
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
const store = { getItem: () => null, setItem() {}, removeItem() {} };
const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, style: {}, setAttribute() {}, append() {}, addEventListener() {} });
globalThis.window = Object.assign(globalThis, { __OS26__: { cart: {} }, history: {}, location: { pathname: "/", search: "", hostname: "x", href: "https://x/" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) });
for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(globalThis, k, { value: store, configurable: true });
globalThis.document = { documentElement: { ...el(), lang: "en" }, body: el(), head: el(), createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} };
const { reply, normalize, headings, byHandle, HIDDEN, qa } = await import(pathToFileURL(out).href);
rmSync(dirname(out), { recursive: true, force: true });

const flat = (x) => (x == null || x === false ? "" : Array.isArray(x) ? x.map(flat).join(" ") : typeof x === "object" ? flat(x.tpl) : String(x));
const ask = (q, handle) => { const a = reply(normalize(q), handle ? byHandle[handle] : null) || {}; return { text: flat(a.text), cards: (a.cards || []).filter((p) => p.kind === "machine").length, pick: !!a.quick, raw: a }; }; // pick: the finder's questions, the only way to a recommended machine
const bad = [];
const NOTE = /can't mark bare metal/, FINAL = /can't be returned/;
for (const q of ["Which laser should I buy to engrave bare steel name plates without marking spray?", "best machine for raw aluminum", "recommend a laser for uncoated stainless steel", "Which laser engraves brass?", "which machine marks steel without any spray",
  "推荐一台能雕刻裸钢铭牌的机器", "¿Qué láser recomiendan para metal desnudo?", "Quel laser pour du métal brut ?", "Welche Maschine für blankes Metall?", "素地の金属におすすめの機種はどれ？"]) {
  const a = ask(q); if (!NOTE.test(a.text)) bad.push(`"${q}": does not say that bare metal can't be marked ("${a.text.slice(0, 90)}")`); if (a.cards || a.pick) bad.push(`"${q}": offers ${a.cards} machine(s) for bare metal`);
}
for (const q of ["Which laser should I buy for powder-coated steel tumblers?", "recommend a laser for anodized aluminum", "best laser for coated metal", "best machine for wood signs", "which machine is best for cutting acrylic"]) {
  const a = ask(q); if (NOTE.test(a.text) || !a.pick) bad.push(`"${q}": must get a pick (coated metal is what the machines do mark; \"machine\" is not a Mac) ("${a.text.slice(0, 90)}")`);
}
{ const a = ask("Which laser should I buy to cut wood and engrave bare steel?"); if (!NOTE.test(a.text) || !a.pick) bad.push(`wood and bare steel: must say both, the bare metal note and a pick for the wood ("${a.text.slice(0, 120)}")`); }
for (const [q, h] of [["Can I return this?", "lightburn-software-pro-license-key"], ["Can I get a refund?", "engineer-1-on-1-training-support"], ["Can I return the LightBurn license?"], ["Is training refundable?"], ["这个能退吗", "lightburn-software-pro-license-key"]]) {
  const a = ask(q, h); if (!FINAL.test(a.text) || /30[- ]day/.test(a.text)) bad.push(`"${q}" (${h || "no product page"}): software and training are final sale ("${a.text.slice(0, 90)}")`);
}
for (const q of ["Does it work on a Mac?", "Can I use a Windows PC?"]) if (!/LightBurn/.test(ask(q).text)) bad.push(`"${q}": must get the software answer`);
for (const [q, h] of [["Can I return this?", "onelaser-xrf-desktop-laser-machine"], ["Can I return a machine?"], ["Can I return the machine if the software does not work for me?"], ["Can I return it if I don't like the software?", "onelaser-xrf-desktop-laser-machine"]]) {
  const a = ask(q, h); if (FINAL.test(a.text)) bad.push(`"${q}": a new machine can be returned, it is not final sale`);
}
/* Everyday questions that got "Sorry, I didn't catch that" or an answer to something else (12-21). */
const says = (re, list) => { for (const [q, h] of list) { const a = ask(q, h); if (!re.test(a.text)) bad.push(`"${q}"${h ? ` (${h})` : ""}: expected ${re}, got "${a.text.slice(0, 90)}"`); } };
says(/^No\. Never cut or engrave PVC/, [["Can it cut PVC?"], ["can I engrave vinyl"], ["Can the XRF cut vinyl?", "onelaser-xrf-desktop-laser-machine"], ["能切PVC吗"], ["Best machine for cutting vinyl"]]);
says(/tracking number/, [["Where is my order?"], ["track my package"], ["Order status"], ["我的订单到哪了"], ["¿Dónde está mi pedido?"], ["Where is my order?", "onelaser-xrf-desktop-laser-machine"]]);
says(/can't be canceled/, [["How do I cancel my order?"], ["cancel order"]]);
says(/samples lab/, [["Can I get a sample?"], ["Do you test my material first?"], ["free samples?"]]);
says(/demo hosts/, [["Do you have a showroom?"], ["Can I see a machine in person?"], ["demo"]]);
says(/^Hi!/, [["hi"], ["Hello!"], ["你好"]]); says(/welcome/, [["thanks"], ["Thank you so much!"], ["谢谢"]]);
says(/^Wood, acrylic, leather/, [["Can it engrave glass?"], ["can it engrave slate"], ["Can it engrave glass?", "onelaser-xrf-desktop-laser-machine"], ["Can it cut MDF?"]]);
says(/sharp spot/, [["What is the difference between an RF laser and a glass tube?"]]);
says(/does not cut flat sheets/, [["Can it cut acrylic?", "vertigo-vertical-laser-engraver"]]);
says(/30[- ]day/, [["Can I return my order?"]]);
/* gpt-review 12-21 (blocked): the thing a question names comes before the page it is asked on; a bare steel tumbler is bare steel. */
const LB = "lightburn-software-pro-license-key", XRF = "onelaser-xrf-desktop-laser-machine";
const not = (re, list) => { for (const [q, h] of list) { const a = ask(q, h); if (re.test(a.text)) bad.push(`"${q}" (${h || "no product page"}): must not say ${re} ("${a.text.slice(0, 90)}")`); } };
says(/30[- ]day/, [["Can I return my new XRF?", LB], ["Can I return a rotary?", LB], ["Can I return my order?", XRF]]); not(/final sale|can't be returned/i, [["Can I return my new XRF?", LB], ["Can I return a rotary?", LB]]);
says(/can't be returned/, [["Can I get a refund for LightBurn?", XRF], ["Can I return LightBurn for my XRF?", XRF], ["Is the training refundable?", XRF], ["Can I return this if my machine breaks?", LB]]); not(/30[- ]day/, [["Can I get a refund for LightBurn?", XRF], ["Can I return LightBurn for my XRF?", XRF]]);
{ const a = ask("Can I return the XRF and the LightBurn license?"); if (!/Software and services are final sale/.test(a.text) || !/30[- ]day/.test(a.text)) bad.push(`machine and license together: must say both ("${a.text.slice(0, 120)}")`); }
for (const q of ["Which laser is best for engraving bare steel tumblers?", "best machine for uncoated stainless steel mugs", "which laser for uncoated brass tags", "recommend a laser for raw aluminum water bottles", "推荐一台雕刻裸钢保温杯的机器"]) { const a = ask(q); if (!NOTE.test(a.text) || a.cards || a.pick) bad.push(`"${q}": bare metal in another shape is still bare metal, no machine for it ("${a.text.slice(0, 90)}", ${a.cards} machines)`); }
{ const a = ask("Which laser for bare steel tags and powder-coated tumblers?"); if (!NOTE.test(a.text) || !a.pick) bad.push(`bare steel and coated tumblers: the note, and a pick for the coated ones ("${a.text.slice(0, 90)}")`); }
says(/does not cut flat sheets/, [["Can the VertiGo cut wood?"], ["Can the VertiGo cut wood?", XRF]]);
says(/^No\. Never cut or engrave PVC/, [["Can a refurbished XRF cut PVC?"]]);
/* gpt-review 12-21, second round (blocked): "when" that asks is no condition; delivery and warranty answers follow the same
   final-sale rule; what is made of bare steel is no other material. Every way of asking is tried on every page. */
const TRAIN = "engineer-1-on-1-training-support", MACHINES = /30[- ]day|by freight|year (mechanical|on)/i;
for (const ask1 of ["When can I return LightBurn?", "When can I get a refund for the LightBurn license?", "How long after purchase can I return LightBurn?", "Can I send LightBurn back?", "Is software returnable after activation?", "软件能退吗", "When will LightBurn ship?", "Does the training have a warranty?"]) for (const h of [undefined, XRF, LB, "vertigo-vertical-laser-engraver"]) not(MACHINES, [[ask1, h]]);
for (const h of [LB, TRAIN]) not(MACHINES, ["When will it ship?", "How long is delivery?", "What is the warranty?", "shipping and returns", "Shipping and returns", "What are your terms?", "什么时候发货", "保修多久", "What does it ship with?", "Can I return it after 30 days?", "If I don't like it, can I return it?", "If I don't like LightBurn, can I return it?"].map((q) => [q, h]));
says(/can't be returned/, [["When can I return LightBurn?", XRF], ["When can I return LightBurn?"], ["If I'm not happy, when can I return LightBurn?", XRF]]); says(/aren't shipped/, [["When will it ship?", LB], ["When will LightBurn ship?", XRF]]);
says(/30[- ]day/, [["When can I return my XRF?", LB], ["When can I return the machine?"], ["How many days after delivery can I return the XRF?", XRF], ["When will my XRF ship?", LB], ["When will it ship?", XRF], ["If the software does not work for me, can I return the machine?", XRF]]);
says(/by freight/, [["When will it ship?", XRF], ["When will my XRF ship?", LB]]);
for (const q of ["Which laser for bare steel signs?", "best machine for bare metal nameplates", "which laser for photos on raw aluminum", "recommend a laser for uncoated steel patches", "which machine for brass signs", "best laser for bare steel sheets"]) { const a = ask(q); if (!NOTE.test(a.text) || a.cards || a.pick) bad.push(`"${q}": only another material by its own name (SURFACE) or a coated metal gets a machine next to bare metal ("${a.text.slice(0, 90)}", ${a.cards} machines)`); }
for (const q of ["Which laser for bare steel signs and acrylic?", "which laser for wood signs and bare steel tags", "Which laser for bare steel signs and anodized aluminum?"]) { const a = ask(q); if (!NOTE.test(a.text) || !a.pick) bad.push(`"${q}": the note, and a pick for the other material ("${a.text.slice(0, 90)}", ${a.cards} machines)`); }
{ const a = ask("Which laser for steel signs?"); if (/wood/.test(a.text)) bad.push("steel signs: a steel sign is not wood"); }
says(/does not cut them/, [["Can it cut glass?"], ["Can it cut glass?", XRF], ["can I cut slate and tile"], ["Which laser cuts glass?"], ["Can it cut glass and wood?"]]); not(/does not cut them/, [["Can it engrave glass?"], ["Can it cut wood?"], ["Does a glass tube cut faster?"]]);
/* gpt-review 12-21, third round (blocked): a machine or part named in the question decides, however it is worded, whatever page it is asked on. */
not(/Hybrid|130 ?W/i, [["Can the Hydra 7 cut wood?"], ["Can the Hydra 7 cut wood?", XRF]]); says(/\S/, [["Can the Hydra 7 cut wood?"]]);
says(/does not cut flat sheets/, [["Can the VertiGo cut 3 mm wood?", XRF], ["Can the VertiGo cut 1/8 inch acrylic?", XRF], ["Can the VertiGo cut 3 mm wood?"]]);
for (const q of ["Which laser for steel that is not coated?", "Which machine should I buy to engrave non-coated stainless steel tags?", "best laser for steel without a coating", "recommend a laser for noncoated aluminum", "which machine for steel that isn't coated"]) { const a = ask(q); if (!NOTE.test(a.text) || a.cards || a.pick) bad.push(`"${q}": bare metal, the note and no machine ("${a.text.slice(0, 90)}", ${a.cards} machines)`); }
says(/^No\. Never cut or engrave PVC/, [["Help me choose a laser for cutting PVC"], ["Help me choose a laser for cutting PVC", XRF], ["Which laser fits me for PVC?"]]);
says(/don't|book|talk|specialist|person|demo|return/i, [["Can I return my order in person?", LB]]); not(/demo host/i, [["Can I return my order in person?"], ["Can I return my order in person?", LB], ["Can I exchange it in person?", XRF]]);
says(/^Wood, acrylic, leather/, [["What materials can it engrave or cut?"], ["What materials can it engrave or cut?", XRF], ["What materials can it engrave or cut?", LB]]);
for (const q of ["online machine guidance", "remote machine guidance", "guidance sessions"]) says(/can't be returned/, [[`Can I get a refund for ${q}?`], [`Can I get a refund for ${q}?`, XRF]]);
/* every product of the catalog, by its own name: a thing that is shipped can be returned from the software's page too, and is shipped */
const GOODS = Object.values(byHandle).filter((p) => p.kind !== "machine" && !/software|license|training|guidance|installation|service|gift card|warranty/i.test(`${p.name} ${p.handle}`));
if (GOODS.length < 20) bad.push(`only ${GOODS.length} accessories and materials found in the catalog: the names are not read any more`);
for (const p of [...GOODS.map((x) => x.name.replace(/[™®]/g, "")), "air assist", "auto feeder", "rotary", "chiller", "riser base"]) not(/can't be returned|aren't shipped/, [[`Can I return my ${p}?`, LB], [`When will the ${p} ship?`, LB]]);
/* gpt-review 12-21, fourth round (blocked): the assistant answers only what it recognises. A material, model or service it does
   not know goes to the team; it never falls back to the machines, another generation's price or the 30-day returns. */
const H1 = "onelaser-hydra-9-laser-engraving-machine", H9 = "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", XRF2 = "xrf-gen2-desktop-laser-38w-70w-rf-metal-tube";
const both = (list, h = XRF) => list.flatMap((q) => [[q], [q, h]]); // asked on no product page and on a machine's
says(/^No\. Never cut or engrave PVC/, both(["Which laser should I buy to cut uPVC?", "best machine for cutting cPVC pipe", "Which laser should I buy to cut polytetrafluoroethylene?", "laser for polyvinyl chloride", "ポリ塩化ビニルを切れる機種は？", "推荐一台切聚四氟乙烯的机器", "¿Qué láser para cortar cloruro de polivinilo?", "Quel laser pour découper du polychlorure de vinyle ?", "Welche Maschine schneidet Polyvinylchlorid?", "How thick can it cut uPVC?", "What materials can it engrave or cut? uPVC?"]));
says(/checked answer for that material/, both(["Which laser should I buy to cut ABS?", "Can it cut polycarbonate?", "which laser cuts carbon fiber", "Can it cut plastic?", "best laser to cut unobtainium", "Which laser cuts wood and unobtainium?", "How thick can it cut polycarbonate?", "推荐切聚碳酸酯的机器"]));
for (const q of ["Which laser should I buy to cut ABS?", "best laser to cut unobtainium", "best laser for cutting", "laser for iron that is still bare", "best laser for polished bronze", "laser to engrave gold rings", "推荐雕刻裸铁的机器", "Welche Maschine für blankes Eisen?"]) if (ask(q).cards) bad.push(`"${q}": no machine unless the material is one we know`);
for (const n of ["steel", "iron", "cast iron", "stainless", "aluminum", "brass", "bronze", "copper", "titanium", "nickel", "pewter"]) for (const q of [`Which laser should I buy to engrave bare ${n}?`, `Which laser for ${n} that is uncoated?`]) { const a = ask(q); if (!NOTE.test(a.text) || a.cards || a.pick) bad.push(`"${q}": the bare metal note and no machine ("${a.text.slice(0, 90)}", ${a.cards} machines)`); }
for (const q of ["which laser for acrylic plastic", "best laser for iron-on patches", "silver tumbler laser recommendation", "Which laser cuts plywood signs?", "which laser is best for engraving leather wallets and wood"]) if (!ask(q).pick) bad.push(`"${q}": a known material must still get a pick ("${ask(q).text.slice(0, 90)}")`);
{ // the price said is the price of the very generation that was asked about
  const said = (q, h) => { const a = reply(normalize(q), h ? byHandle[h] : null) || {}; return JSON.stringify([a.text, a.table?.cols]); };
  const of = (h) => `$${byHandle[h].price.toLocaleString("en-US")}`;
  for (const [q, want, h] of [["How much does the Hydra 9 Gen1 cost?", H1], ["How much is the first generation Hydra 9?", H1], ["Hydra 9一代多少钱", H1], ["How much does the Hydra 9 cost?", H9], ["How much does the Hydra 9 cost?", H1, H1], ["How much is the Gen1?", H1, H9], ["How much is the Hydra 9 Gen2?", H9, H1]])
    if (!said(q, h).includes(of(want))) bad.push(`"${q}" (${h || "no product page"}): must quote ${want} at ${of(want)}, got ${said(q, h).slice(0, 160)}`);
  for (const [q, h] of [...(byHandle[XRF2] ? [] : [["How much is the XRF Gen2?"], ["How much is the XRF Gen2?", XRF], ["price of XRF 2"], ["How much is the Gen2?", XRF], ["XRF Gen1 vs XRF Gen2"]]), ["How much is the Hydra 7 Gen1?"], ["How much is the Cobra 12?"]])
    if (/\$\d/.test(said(q, h)) || !/won't guess/.test(said(q, h))) bad.push(`"${q}" (${h || "no product page"}): not in the catalog, so no price of another model ("${said(q, h).slice(0, 120)}")`);
}
says(/does not cut flat sheets/, both(["Can the VertiGo cut wood or acrylic?"])); says(/line-up|budget-friendly|how they compare/, [["Cobra or Hydra?"], ["Is this or the VertiGo better for cups?", XRF]]);
says(/can't be returned/, both(["Can I get a refund for 1 on 1 support?", "Can I get a refund on my one-on-one support?", "refund for a 1:1 session", "refund one on one"]));
says(/Software and services are final sale/, [["Can I get a refund for premium support?"], ["refund for my extended care plan"]]);
not(MACHINES, [["How long does delivery take for LightBurn?"], ["How long does delivery take?", LB]]); says(/does not cut them/, both(["How thick can it cut glass?"]));
says(/30[- ]day/, [["Can I get my money back for my order?"], ["Can I send my order back?"], ["I want to exchange my order"], ["Is it hard to learn? I'm a beginner. Can I return the machine?"]]); says(/Call/, [["Where is my refund?"], ["What is my refund status?"]]);
says(/tracking number/, [["Where is my order?"], ["my order is late"]]); not(/won't guess/, [["Can the Cobra 10 cut 3 mm wood?"], ["Does the Hydra 70W cut wood?"], ["What warranty does the XRF Gen2 have?"], ["Does the Cobra 2 year warranty cover the tube?"]]);
/* gpt-review 12-21, last round (blocked), solved by not guessing: a machine is recommended only by the finder's three
   questions; a price is that of the thing the question names; a comparison shows the machines that were named. */
{
  const C10 = "cobra-10-100w-co2-laser-engraver-cutter", C14 = "cobra-14-130w-co2-laser-engraver-cutter", H7 = "hydra-7-gen-2-70w-rf-co2-dual-laser-machine", H13 = "hydra-13-gen-2-70w-rf-co2-dual-laser-machine";
  const PAGES = [undefined, XRF, H9, H1, C10, "vertigo-vertical-laser-engraver", LB, "piburn-v-for-onelaser"];
  const handles = (a) => [...(a.table?.cols || []), ...(a.cards || []).map((c) => c.handle || c)];
  const words = (a) => JSON.stringify(a.raw.text) + (a.raw.options || []).map((o) => ` $${Number(o[1]).toLocaleString("en-US")}`).join("");
  const money = (h) => `$${byHandle[h].price.toLocaleString("en-US")}`;
  const every = (list, test, why) => { for (const q of list) for (const h of PAGES) { const a = ask(q, h); if (!test(a, h)) bad.push(`"${q}" (${h || "no product page"}): ${why} (text "${a.text.slice(0, 90)}", shows ${handles(a.raw).join(", ") || "nothing"})`); } };
  // prices
  every(["How much is a Hydra?", "What does the Hydra cost?", "price of Hydra"], (a, h) => (handles(a.raw).length ? handles(a.raw).every((x) => /hydra/.test(x)) : /hydra/.test(h || "") && words(a).includes(money(h))), "a question about Hydra must show Hydra prices only");
  every(["How much is the XRF 70W?", "price of the 70W XRF", "How much is a Cobra 8 130W?"], (a) => /won't guess/.test(a.text) && !/\$\d/.test(words(a)) && !handles(a.raw).length, "no such version in this catalog: no price of another one");
  every(["How much is the 130W Cobra?", "price of the Cobra 130 watt"], (a) => words(a).includes(money(C14)), "130W is the Cobra 14");
  every(["How much does LightBurn cost for XRF?", "price of LightBurn for my Hydra 9", "How much is the LightBurn license?", "How much is LightBurn to use with the XRF?"], (a) => words(a).includes(money(LB)) && !handles(a.raw).length, "the price asked for is LightBurn's");
  every(["How much is a rotary for my Cobra 10?", "price of a chiller for the Hydra 9", "How much is the riser base for XRF?"], (a) => !handles(a.raw).some((x) => byHandle[x]?.kind === "machine") && ![XRF, C10, H9, H1].some((x) => words(a).includes(money(x))), "the price asked for is the accessory's, not the machine's");
  every(["How much is the XRF with LightBurn?"], (a) => handles(a.raw).includes(XRF) && handles(a.raw).includes(LB), "both prices");
  every(["How much does it cost to run the XRF?", "What are the running costs?", "How much does it cost to repair?"], (a) => !/\$\d/.test(words(a)) && !handles(a.raw).length, "running and repair costs are not the machine's price");
  every(["Hydra 7 and 13 price"], (a) => [H7, H13].every((x) => handles(a.raw).includes(x)), "both machines");
  // comparisons
  every(["Hydra 9 Gen1 vs Hydra 7", "Compare the Hydra 7 and the first-gen Hydra 9", "Hydra 9一代和Hydra 7对比"], (a) => handles(a.raw).includes(H1) && handles(a.raw).includes(H7), "Hydra 9 Gen1 and Hydra 7 (Gen2), each with its own generation");
  every(["Compare Hydra 9 Gen1 vs Hydra 9 Gen2", "Hydra 9 Gen1 vs Gen2", "compare gen1 and gen2 of the Hydra 9", "difference between Hydra 9 Gen2 and Gen1"], (a) => handles(a.raw).sort().join() === [H1, H9].sort().join(), "exactly these two");
  for (const q of ["Compare this with the Hydra 9 Gen1", "Is the Hydra 9 Gen1 better than this?"]) { const got = handles(ask(q, H9).raw).sort().join(); if (got !== [H1, H9].sort().join()) bad.push(`"${q}" (${H9}): must show this machine and the Gen1, got ${got}`); }
  for (const list of [[H1, H9], [XRF, C10, H9], [H7, H9, H13]]) { const names = headings(list.map((h) => byHandle[h])); if (new Set(names).size !== names.length) bad.push(`comparison table: two columns are headed the same (${names.join(", ")})`); }
  // gpt-review of 5c6ad99 (blocked): size, generation and power are read together (model()), in every kind of question
  const C8 = "cobra-8-90w-co2-laser-engraver-cutter", none = (a) => !handles(a.raw).some((x) => byHandle[x]?.kind === "machine") && !/\$\d/.test(words(a));
  every(["Can I call to get a price for a 120W Cobra?", "Can I talk to a person about Cobra 8 vs Cobra 12?"], (a) => /Call|pick a time/.test(a.text) && none(a), "a person was asked for");
  every(["How much is the 250W Cobra 14?", "How much is a 1000W Hydra?", "price of the Cobra 120 watts", "Compare the XRF 38W and the XRF 100W"], (a) => /won't guess/.test(a.text) && none(a), "no machine has that power");
  every(["How much is a 130W Cobra with LightBurn?"], (a) => handles(a.raw).sort().join() === [C14, LB].sort().join(), "the Cobra 14 and LightBurn");
  every(["Compare the 90W Cobra and the 130W Cobra", "90W vs 130W Cobra", "Cobra 90W or 130W?"], (a) => handles(a.raw).sort().join() === [C8, C14].sort().join(), "the Cobra 8 and the Cobra 14");
  every(["Compare the XRF 38W and the 130W Cobra"], (a) => handles(a.raw).sort().join() === [XRF, C14].sort().join(), "the XRF and the Cobra 14");
  every(["How much is a laser tube for my XRF?"], (a) => !handles(a.raw).includes("co2-glass-laser-tube") && !/Glass Laser Tube/.test(words(a)), "the glass tube does not fit the XRF");
  for (const [q, h] of [["How much is a rotary for my VertiGo?"], ["price of a rotary", "vertigo-vertical-laser-engraver"], ["How much is a chiller for the XRF?"]]) { const a = ask(q, h); if (!/can't confirm/.test(a.text) || handles(a.raw).length) bad.push(`"${q}" (${h || "no product page"}): nothing on file fits it, so nothing is offered ("${a.text.slice(0, 90)}")`); }
  every(["Can you cut a sample of glass?"], (a) => /does not cut them/.test(a.text), "glass is not cut, sample or not");
  every(["Can you cut ABS samples?", "Can I get a sample cut in polycarbonate?", "Can an XRF cut 3.5 mm PEEK sheets?", "Which laser cuts .5 in. PEEK sheets?", "Can it cut 1.5 mm unobtainium?"], (a) => /checked answer for that material/.test(a.text), "a material without a checked answer goes to the team");
  every(["Can it engrave pet photos on wood?", "engrave pet portraits on slate"], (a) => !/checked answer for that material/.test(a.text), "a pet is no plastic");
  for (const h of [LB, "piburn-v-for-onelaser", "onelaser-x-series-riser-base"]) { const a = ask("Which machines work with it?", h); if (a.pick || !/ompatib/.test(a.text)) bad.push(`"Which machines work with it?" (${h}): is about this item, no request for a pick ("${a.text.slice(0, 90)}")`); }
  for (const h of [XRF, H9, C10]) { const a = ask("How much would it cost per month?", h); if (!/pay monthly/.test(a.text) || /\$[1-9]/.test(words(a))) bad.push(`"How much would it cost per month?" (${h}): is a question about paying monthly, not the full price ("${a.text.slice(0, 90)}")`); }
  every(["Which machines work with the PiBurn V?", "Which lasers fit the riser base?"], (a) => /ompatib/.test(a.text) && !a.pick, "is about that accessory");
  // gpt-review of 2d1bda1 (blocked), second round
  const GLASS = "CO2 Glass Laser Tube", tubeOf = (a) => new RegExp(GLASS).test(words(a)) || handles(a.raw).includes("co2-glass-laser-tube");
  every(["How much is a replacement tube for my Hydra 9 Pro?", "price of a tube for the 70W Hydra 13", "How much is a tube for my Hydra 7?", "How much is an RF tube for my Hydra 9 Hybrid?", "How much is a tube for my XT?", "How much is a glass tube for my XRF?", "How much is a tube for my Cobra 10?"], (a) => /can't confirm/.test(a.text) && !tubeOf(a) && !/\$\d/.test(words(a)), "no tube on file fits it: the team is asked");
  every(["How much is a tube for my Hydra 9 Hybrid?", "How much is a 100W tube for the Hydra 9?", "What does a replacement tube cost for a Hydra 9 Gen1?"], (a) => /Glass Laser Tube.*\$799/.test(words(a)) && !/\$(999|1,199|9,)/.test(words(a)) && (a.raw.options || []).every((o) => /Hydra 9/.test(o[0])), "the Hydra 9's glass tube, not the machine and no other size");
  every(["How much is the Cobra 10 with the 100W glass tube?"], (a) => !/can't confirm/.test(a.text) && /\$/.test(words(a)), "is about the machine");
  every(["Hydra Gen2 16 vs Cobra 8", "Compare the Hydra Gen 2 16 and the Cobra 8", "Hydra second gen 16 vs Cobra 8"], (a) => handles(a.raw).sort().join() === ["hydra-16-gen-2-70w-rf-co2-dual-laser-machine", C8].sort().join(), "the Hydra 16 Gen2 and the Cobra 8");
  every(["How much is the Hydra Pro 13?"], (a) => handles(a.raw).join() === H13 || /Hydra 13/.test(words(a)), "the Hydra 13");
  every(["How much is the 70W XRF Gen1?"], (a) => /won't guess/.test(a.text) && !(a.raw.links || []).some(([, to]) => /gen2/.test(to)), "no link to the Gen2 page for a Gen1");
  const away = HIDDEN.includes("xrf-gen2-desktop-laser-38w-70w-rf-metal-tube"); // taken out everywhere (docs/launch-steps.md): then no link leads to it
  every(["How much is the 70W XRF?", "XRF Gen2 70W price"], (a) => (a.raw.links || []).some(([, to]) => /xrf-gen2/.test(to)) !== away, away ? "XRF Gen2 is hidden (HIDDEN): no link to it" : "the 70W has a page of its own");
  every(["Can I get a sample cut in PEEK sheets?", "Can you send me a PEEK sample?", "Can you make a sample in PEEK?", "Can you cut parts from PEEK sheets?", "Do you have samples of unobtainium?", "Can you test my PEEK material and send a sample?"], (a) => /checked answer for that material/.test(a.text), "an unknown material is first a question for the team");
  every(["Can I get a free sample before I buy?", "Can you send me a sample?", "How do I request a sample?", "Can you cut wood samples?", "Can I see a sample in person?", "Can I get a sample of your work?", "Can you engrave a sample on leather?", "Do you have samples of engraved slate?", "Can I get an acrylic sample?", "Can you test my material?"], (a) => !/checked answer for that material/.test(a.text) && /samples lab/.test(a.text), "a plain sample request is answered");
  every(["Can it engrave wood in my garage?", "Can it cut wood in half?", "Can it engrave a photo from my phone?", "Can it engrave tumblers in color?"], (a) => !/checked answer for that material/.test(a.text), "no material was named there");
  every(["How much is shipping for my order?", "What will delivery cost for my order?", "Is shipping free on my order?", "我的订单运费多少"], (a) => /freight|aren't shipped/.test(a.text) && !/tracking number/.test(a.text), "asks what shipping costs");
  every(["Where is my order?", "Track my order", "When will my order ship?"], (a) => /tracking number/.test(a.text), "asks where the parcel is");
  { // versions that are sold out: no price is quoted for them (the product stays in the catalog, only its "available" changes)
    const KIT = byHandle["mirror-mounting-bracket-replacement-kit"], kept = KIT.variants, all = KIT.available, set = (f) => { KIT.variants = kept.map((v) => ({ ...v, available: f(v) })); KIT.available = KIT.variants.some((v) => v.available); };
    set((v) => !/Hydra/.test(v.title)); every(["How much is a mirror for my Hydra 9?", "price of a mirror for the Hydra 13 Hybrid"], (a) => /out of stock/.test(a.text) && !/\$\d/.test(words(a)), "the Hydra's version is sold out");
    { const a = ask("How much is it?", KIT.handle); if ((a.raw.options || []).some((o) => /Hydra/.test(o[0]))) bad.push("a sold-out version is listed with a price on its own page's chat"); }
    set(() => false); for (const [q, h] of [["How much is a mirror?"], ["How much is it?", KIT.handle], ["How much is a mirror for my XRF?"]]) { const a = ask(q, h); if (!/out of stock/.test(a.text) || /\$\d/.test(words(a))) bad.push(`"${q}": all versions are sold out, so no price ("${a.text.slice(0, 90)}")`); }
    KIT.variants = kept; if (all === undefined) delete KIT.available; else KIT.available = all;
    const a = ask("What versions are there?", "onelaser-xt-desktop-laser-machine"); if (/sold out|out of stock/i.test(words(a)) || (a.raw.options || []).length > 1) bad.push("XT: the version that is gone is not offered, and nothing is called sold out");
  }
  for (const gone of [C10, H9]) { // the one that stands for its series is sold out
    const kept = byHandle[gone]; delete byHandle[gone];
    for (const q of ["Compare XRF and Cobra", "Cobra or Hydra?", "How much is a Cobra?", "Can the Hydra cut wood?", "Compare XRF and Hydra", "How much is a chiller for my Cobra?"]) for (const h of [undefined, XRF, C14]) { try { const a = ask(q, h); if (handles(a.raw).includes(gone)) bad.push(`"${q}": shows ${gone}, which is not sold`); } catch (e) { bad.push(`"${q}" (${h || "no product page"}) stops with "${e.message}" when ${gone} is sold out`); } }
    byHandle[gone] = kept;
  }
  // nothing a visitor can type may stop the chat: every wording above in every mix of machine and power
  for (const m of ["XRF", "XT", "Cobra", "Cobra 8", "Cobra 12", "Hydra 7", "Hydra 9 Gen1", "Hydra", "VertiGo"]) for (const w of ["", " 38W", " 70W", " 130W", " 250W"]) for (const f of ["How much is the {}?", "Can I call about the price of the {}?", "{} vs Hydra 9", "Is the {} better than this?", "price of a rotary for my {}", "Can the {} cut 3.5 mm wood?", "Talk to a person about {} vs Cobra 10"]) for (const h of PAGES) { const q = f.replace("{}", m + w); try { ask(q, h); } catch (e) { bad.push(`"${q}" (${h || "no product page"}) stops the chat: ${e.message}`); } }
  // software is not shipped
  every(["When will you ship my order for LightBurn?", "Track my LightBurn order", "Where is my order of the LightBurn license?"], (a) => /aren't shipped/.test(a.text) && !/tracking number/.test(a.text), "software has no tracking number");
  // recommendations: never a machine from the words of a message
  every(["Help me choose a laser for cutting ABS and wood with free shipping", "Which laser should I buy to cut wood and PEEK sheets?", "recommend a laser to cut PEI panels and acrylic", "best laser to cut unobtainium rods with a warranty"], (a) => /checked answer for that material/.test(a.text) && !a.pick && !a.cards, "a material without a checked answer goes to the team, whatever else is asked");
  every(["Which laser should I buy to engrave brass tags and anodized aluminum?", "best machine for painted steel and copper plates", "recommend a laser for titanium rings, coated tumblers"], (a) => NOTE.test(a.text), "one coated metal does not cover the bare one next to it");
  every(["Which laser should I buy?", "best machine for wood", "recommend a laser for photos and leather", "Which laser for a full-time shop cutting acrylic?", "Help me choose a laser for my garage", "suggest a machine for tumblers"], (a) => a.pick && !a.cards && !handles(a.raw).length && /isn't listed/.test(a.text), "the three questions, no machine yet, and what to do with a material that is not listed");
  if ((readFileSync("src/components/Assistant.jsx", "utf8").match(/\brank\(/g) || []).length !== 1) bad.push("Assistant.jsx: rank() is for guide() alone, after the three answers were tapped; do not pick a machine from typed words");
}
/* the chat's own buttons lead to an answer, and its links to pages there are (in the preview: the redesign's, or the store's full address) */
const SORRY = /I didn't catch that/;
const todo = [];
for (const q of ["What materials can it engrave or cut?", "Shipping and returns", "Which laser fits me?", "Can I pay monthly?", "Talk to a person", "Can I cut PVC?", "Where is my order?", "Can I see one in person?", "Can I get a sample?", "hello", "Can I return this?", "What do owners say?", "Is it on sale?"]) todo.push(q);
for (const h of [null, XRF, LB, "vertigo-vertical-laser-engraver"]) { // on each page: what is offered there is asked there
  const list = [...todo], seen = new Set(list);
  for (let i = 0; i < list.length && i < 200; i += 1) {
    const a = reply(normalize(list[i]), h ? byHandle[h] : null) || {};
    if (SORRY.test(flat(a.text))) bad.push(`the chat offers "${list[i]}" (${h || "no product page"}) and then does not understand it`);
    for (const n of a.next || []) if (typeof n === "string" && !seen.has(n)) { seen.add(n); list.push(n); }
  }
}
if (!/\(PVC\.test\(s\) \|\| START\.test\(s\)\) return reply\(raw, null\)/.test(readFileSync("src/components/Assistant.jsx", "utf8")) || /START\.test[^\n]*startFinder|ask\([^)]*\) \{[^}]*help me choose/i.test(readFileSync("src/components/Assistant.jsx", "utf8"))) bad.push("Assistant.jsx: every message goes through reply(), also on the Knowledge Base; no shortcut in ask() or guideReply() before the PVC warning");
{ // the same answers in the preview, where only the redesign's own pages exist
  const pre = join(mkdtempSync(join(tmpdir(), "os26-answers-")), "preview.mjs");
  await build({ stdin: { contents: 'export { reply, normalize } from "./src/components/Assistant.jsx";', resolveDir: process.cwd(), loader: "js" }, bundle: true, format: "esm", platform: "node", outfile: pre, jsx: "automatic", logLevel: "error",
    define: { "import.meta.env": '{"BASE_URL":"/"}' }, loader: { ".webp": "empty", ".jpg": "empty", ".png": "empty", ".svg": "empty", ".css": "empty" }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
  const p = await import(pathToFileURL(pre).href); rmSync(dirname(pre), { recursive: true, force: true });
  const app = readFileSync("src/App.jsx", "utf8");
  for (const q of todo) for (const [, to] of (p.reply(p.normalize(q), null) || {}).links || []) {
    if (!/^\//.test(to)) continue;
    const parts = to.split(/[?#]/)[0].split("/").filter(Boolean);
    if (parts.length && !app.includes(`"/${parts.join("/")}"`) && !app.includes(`"${parts.join("/")}"`) && !app.includes(`"${parts[parts.length - 1]}"`) && !app.includes(`"${parts[0]}"`)) bad.push(`"${q}": its link ${to} is no page of the preview: use store("${to}")`);
    if (/^\/(account|pages\/(sample-testing|find-demo-host))/.test(to)) bad.push(`"${q}": ${to} falls back to the home page in the preview: use store("${to}")`);
  }
}
/* The Cobra Galvo, a fiber laser (gpt-review 12-24, blocked): asked by name it was taken for a Cobra 10, on its own page it was "an RF laser", and its
   price was "$0". Its own facts only (src/components/galvo.js), or "I won't guess" and our team; on other pages, while it has no price, the chat does not know it. */
{
  const G = "cobra-galvo-fiber-laser-marking-machine", say = (q, page) => { const a = reply(normalize(q), null, page) || {}; return { text: flat(a.text), a }; };
  const FALSE = /\$0|\bRF\b|glass tube|\bIR\b|infrared|cut up to|Up to ,|water-cooled|Cobra (?:8|10|14)|marking spray|Affirm|ClickLease|undefined/i;
  const asks = [["What are the specs of the Cobra Galvo?", /30W fiber.*60W MOPA(?!.*No\\. Both)/], ["Can the Cobra Galvo engrave metal?", /Metal first of all/], ["Does the galvo need a chiller?", /air-cooled/], ["How much is the Cobra Galvo?", /isn't on sale yet/], ["How much is the M60?", /isn't on sale yet/], ["Can I finance the F30?", /isn't on sale yet/],
    ["What is the difference between the F30 and the M60?", /MOPA/], ["Can the M60 mark in color?", /needs the M60/], ["Can the Galvo cut acrylic?", /won't guess/], ["Can the Galvo engrave wood?", /CO₂ laser/], ["How big is the Cobra Galvo work area?", /175 × 175 mm/], ["What software does the galvo use?", /LightBurn or BSL/], ["What is the warranty on the Cobra Galvo?", /before it goes on sale/], ["Can the Galvo do tumblers?", /With a rotary|with a rotary/], ["Is the galvo safe?", /Class 4/], ["How much does the Cobra Galvo weigh?", /won't guess/], ["When will the galvo ship?", /isn't on sale yet/], ["Cobra Galvo", /desktop fiber laser/], ["Compare the Cobra Galvo with the Cobra 10", /desktop fiber laser.*won't guess/],
    ["Cobra Galvo 多少钱", /isn't on sale yet/], ["Cobra Galvo 能雕金属吗", /Metal first of all/], ["¿Cuánto cuesta la Cobra Galvo?", /isn't on sale yet/]];
  for (const [q, re] of asks) {
    const on = say(q, G); if (!re.test(on.text) || FALSE.test(on.text) || on.a.cards?.length || on.a.options?.length || on.a.table) bad.push(`"${q}" (on the Cobra Galvo's page): expected ${re}, got "${on.text.slice(0, 120)}"`);
    const off = say(q); if (!byHandle[G] && (!/don't have the .* in this chat/.test(off.text) || FALSE.test(off.text))) bad.push(`"${q}" (elsewhere): the chat does not know this machine yet, it said "${off.text.slice(0, 120)}"`);
  }
  for (const [q, re] of [["How much is it?", /isn't on sale yet/], ["Can I pay monthly?", /isn't on sale yet/], ["Does it need a chiller?", /No\. Both/], ["Can it engrave steel?", /Metal first of all/], ["Is it an RF laser?", /30W fiber|desktop fiber/], ["Key specs", /MOPA.*175 × 175 mm.*air-cooled/]]) { const x = say(q, G); if (!re.test(x.text) || FALSE.test(x.text)) bad.push(`"${q}" (on the Cobra Galvo's page): expected ${re}, got "${x.text.slice(0, 120)}"`); }
  for (const [q, re] of [["Where is my order?", /tracking number/], ["Talk to a person", /Happy to help/], ["How much is the Hydra 9 Gen2?", /\{price\}/], ["Can I cut PVC?", /Never cut or engrave PVC/], ["Which laser fits me?", /./]]) { const x = say(q, G); if (!re.test(x.text) || /Galvo|isn't on sale yet/.test(x.text)) bad.push(`"${q}" (on the Cobra Galvo's page) is not about it: expected ${re}, got "${x.text.slice(0, 120)}"`); }
  { const x = say("How much is the Cobra 10?"); if (/Galvo|won't guess/.test(x.text)) bad.push("the Cobra 10's own price is gone"); }
  // every sentence it can say about it, in all five languages: check-i18n does not see each of them ("M60: a 60W MOPA laser…" stayed English, 12-24)
  const { galvoText, GALVO_CHIPS, GALVO_QA } = await import("../src/components/galvo.js"), said = new Set([...GALVO_CHIPS, ...GALVO_QA.flat(), ...asks.flatMap(([q]) => [...galvoText(q.toLowerCase(), false), ...galvoText(q.toLowerCase(), true)]), ...[...readFileSync("src/components/galvo.js", "utf8").matchAll(/"([^"\n]{12,}[.?])"/g)].map((m) => m[1])]);
  for (const code of ["zh", "ja", "es", "fr", "de"]) { const words = (await import(`../src/locales/galvo/${code}.js`)).default, all = readFileSync(`src/locales/${code}.js`, "utf8"); for (const x of said) if (!words[x] && !all.includes(`${JSON.stringify(x)}:`)) bad.push(`src/locales/galvo/${code}.js: "${x}" is not translated`); }
  const { quickAnswers } = qa, lines = flat(quickAnswers({ kind: "machine", handle: G, name: "Cobra Galvo", series: "cobra", specs: {}, variants: [] }).map((x) => x.slice(0, 2)));
  if (!/6\.9 × 6\.9 in/.test(lines) || FALSE.test(lines.replace(/CO₂/g, ""))) bad.push(`answers.js quickAnswers: the Cobra Galvo gets the lines of a CO₂ machine ("${lines.slice(0, 160)}")`);
}
if (bad.length) { console.error(`assistant answers: ${bad.length} problem(s)\n  - ${bad.join("\n  - ")}\nFix in src/components/Assistant.jsx (BARE, NAKED, finalSale, PVC, ORDER, SAMPLE, VISIT…).`); process.exit(1); }
console.log("assistant answers: bare metal and final sale are right, and everyday questions get their answer");
