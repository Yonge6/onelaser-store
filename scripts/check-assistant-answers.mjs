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
await build({ stdin: { contents: 'export { reply, normalize } from "./src/components/Assistant.jsx"; export { byHandle } from "./src/lib.js";', resolveDir: process.cwd(), loader: "js" }, bundle: true, format: "esm", platform: "node", outfile: out, jsx: "automatic", logLevel: "error",
  define: { __OS26_SHOP__: "true", "import.meta.env": '{"BASE_URL":"/"}' }, loader: { ".webp": "empty", ".jpg": "empty", ".png": "empty", ".svg": "empty", ".css": "empty" },
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
const store = { getItem: () => null, setItem() {}, removeItem() {} };
const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, style: {}, setAttribute() {}, append() {}, addEventListener() {} });
globalThis.window = Object.assign(globalThis, { __OS26__: { cart: {} }, history: {}, location: { pathname: "/", search: "", hostname: "x", href: "https://x/" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) });
for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(globalThis, k, { value: store, configurable: true });
globalThis.document = { documentElement: { ...el(), lang: "en" }, body: el(), head: el(), createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {} };
const { reply, normalize, byHandle } = await import(pathToFileURL(out).href);
rmSync(dirname(out), { recursive: true, force: true });

const flat = (x) => (x == null || x === false ? "" : Array.isArray(x) ? x.map(flat).join(" ") : typeof x === "object" ? flat(x.tpl) : String(x));
const ask = (q, handle) => { const a = reply(normalize(q), handle ? byHandle[handle] : null) || {}; return { text: flat(a.text), cards: (a.cards || []).filter((p) => p.kind === "machine").length }; };
const bad = [];
const NOTE = /can't mark bare metal/, FINAL = /can't be returned/;
for (const q of ["Which laser should I buy to engrave bare steel name plates without marking spray?", "best machine for raw aluminum", "recommend a laser for uncoated stainless steel", "Which laser engraves brass?", "which machine marks steel without any spray",
  "推荐一台能雕刻裸钢铭牌的机器", "¿Qué láser recomiendan para metal desnudo?", "Quel laser pour du métal brut ?", "Welche Maschine für blankes Metall?", "素地の金属におすすめの機種はどれ？"]) {
  const a = ask(q); if (!NOTE.test(a.text)) bad.push(`"${q}": does not say that bare metal can't be marked ("${a.text.slice(0, 90)}")`); if (a.cards) bad.push(`"${q}": offers ${a.cards} machine(s) for bare metal`);
}
for (const q of ["Which laser should I buy for powder-coated steel tumblers?", "recommend a laser for anodized aluminum", "best laser for coated metal", "best machine for wood signs", "which machine is best for cutting acrylic"]) {
  const a = ask(q); if (NOTE.test(a.text) || !a.cards) bad.push(`"${q}": must get a pick (coated metal is what the machines do mark; \"machine\" is not a Mac) ("${a.text.slice(0, 90)}")`);
}
{ const a = ask("Which laser should I buy to cut wood and engrave bare steel?"); if (!NOTE.test(a.text) || !a.cards) bad.push(`wood and bare steel: must say both, the bare metal note and a pick for the wood ("${a.text.slice(0, 120)}")`); }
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
for (const q of ["Which laser is best for engraving bare steel tumblers?", "best machine for uncoated stainless steel mugs", "which laser for uncoated brass tags", "recommend a laser for raw aluminum water bottles", "推荐一台雕刻裸钢保温杯的机器"]) { const a = ask(q); if (!NOTE.test(a.text) || a.cards) bad.push(`"${q}": bare metal in another shape is still bare metal, no machine for it ("${a.text.slice(0, 90)}", ${a.cards} machines)`); }
{ const a = ask("Which laser for bare steel tags and powder-coated tumblers?"); if (!NOTE.test(a.text) || !a.cards) bad.push(`bare steel and coated tumblers: the note, and a pick for the coated ones ("${a.text.slice(0, 90)}")`); }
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
for (const q of ["Which laser for bare steel signs?", "best machine for bare metal nameplates", "which laser for photos on raw aluminum", "recommend a laser for uncoated steel patches", "which machine for brass signs", "best laser for bare steel sheets"]) { const a = ask(q); if (!NOTE.test(a.text) || a.cards) bad.push(`"${q}": only another material by its own name (SURFACE) or a coated metal gets a machine next to bare metal ("${a.text.slice(0, 90)}", ${a.cards} machines)`); }
for (const q of ["Which laser for bare steel signs and acrylic?", "which laser for wood signs and bare steel tags", "Which laser for bare steel signs and anodized aluminum?"]) { const a = ask(q); if (!NOTE.test(a.text) || !a.cards) bad.push(`"${q}": the note, and a pick for the other material ("${a.text.slice(0, 90)}", ${a.cards} machines)`); }
{ const a = ask("Which laser for steel signs?"); if (/wood/.test(a.text)) bad.push("steel signs: a steel sign is not wood"); }
says(/does not cut them/, [["Can it cut glass?"], ["Can it cut glass?", XRF], ["can I cut slate and tile"], ["Which laser cuts glass?"], ["Can it cut glass and wood?"]]); not(/does not cut them/, [["Can it engrave glass?"], ["Can it cut wood?"], ["Does a glass tube cut faster?"]]);
/* gpt-review 12-21, third round (blocked): a machine or part named in the question decides, however it is worded, whatever page it is asked on. */
not(/Hybrid|130 ?W/i, [["Can the Hydra 7 cut wood?"], ["Can the Hydra 7 cut wood?", XRF]]); says(/\S/, [["Can the Hydra 7 cut wood?"]]);
says(/does not cut flat sheets/, [["Can the VertiGo cut 3 mm wood?", XRF], ["Can the VertiGo cut 1/8 inch acrylic?", XRF], ["Can the VertiGo cut 3 mm wood?"]]);
for (const q of ["Which laser for steel that is not coated?", "Which machine should I buy to engrave non-coated stainless steel tags?", "best laser for steel without a coating", "recommend a laser for noncoated aluminum", "which machine for steel that isn't coated"]) { const a = ask(q); if (!NOTE.test(a.text) || a.cards) bad.push(`"${q}": bare metal, the note and no machine ("${a.text.slice(0, 90)}", ${a.cards} machines)`); }
says(/^No\. Never cut or engrave PVC/, [["Help me choose a laser for cutting PVC"], ["Help me choose a laser for cutting PVC", XRF], ["Which laser fits me for PVC?"]]);
says(/don't|book|talk|specialist|person|demo|return/i, [["Can I return my order in person?", LB]]); not(/demo host/i, [["Can I return my order in person?"], ["Can I return my order in person?", LB], ["Can I exchange it in person?", XRF]]);
says(/^Wood, acrylic, leather/, [["What materials can it engrave or cut?"], ["What materials can it engrave or cut?", XRF], ["What materials can it engrave or cut?", LB]]);
for (const q of ["online machine guidance", "remote machine guidance", "guidance sessions"]) says(/can't be returned/, [[`Can I get a refund for ${q}?`], [`Can I get a refund for ${q}?`, XRF]]);
/* every product of the catalog, by its own name: a thing that is shipped can be returned from the software's page too, and is shipped */
const GOODS = Object.values(byHandle).filter((p) => p.kind !== "machine" && !/software|license|training|guidance|installation|service|gift card|warranty/i.test(`${p.name} ${p.handle}`));
if (GOODS.length < 20) bad.push(`only ${GOODS.length} accessories and materials found in the catalog: the names are not read any more`);
for (const p of [...GOODS.map((x) => x.name.replace(/[™®]/g, "")), "air assist", "auto feeder", "rotary", "chiller", "riser base"]) not(/can't be returned|aren't shipped/, [[`Can I return my ${p}?`, LB], [`When will the ${p} ship?`, LB]]);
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
if (bad.length) { console.error(`assistant answers: ${bad.length} problem(s)\n  - ${bad.join("\n  - ")}\nFix in src/components/Assistant.jsx (BARE, NAKED, finalSale, PVC, ORDER, SAMPLE, VISIT…).`); process.exit(1); }
console.log("assistant answers: bare metal and final sale are right, and everyday questions get their answer");
