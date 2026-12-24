/* Details found on the page-by-page pass of 12-22, each kept from coming back. Run by npm run theme. */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(f, "utf8"), fails = [], need = (ok, say) => { if (!ok) fails.push(say); };

/* 1. Chinese headings break between words ("为什|么", "激光|机" on a phone). The real function, on the site's own headings. */
const out = await build({ stdin: { contents: 'export { joinWords } from "./src/shopify/headwords.js";', resolveDir: process.cwd() }, bundle: true, format: "esm", platform: "node", write: false, loader: { ".json": "json" }, define: { "import.meta.env": '{"BASE_URL":"/"}', __SHOP__: "false" } });
const { joinWords } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
const lines = (s) => joinWords(s).split(/(?<=[^\u2060])(?=[^\u2060])/u).join("|").replace(/\u2060/g, ""); // "|" where a break may fall
for (const [s, whole] of [["看看 OneLaser 为什么领跑 CO₂ 激光机。", ["为什么", "领跑", "激光机"]], ["第一年好用，往后每一年也好用。", ["往后", "好用"]], ["该不该买一台工业尺寸的激光机？", ["该不该", "尺寸的", "激光机"]], ["超大、超长、超厚，都能做", ["能做"]]]) {
  for (const w of whole) need(lines(s).includes(w), `heading words: "${w}" may be cut in two in "${lines(s)}"`);
  need(lines(s).includes("|"), `heading words: "${s}" cannot break at all`);
  need(joinWords(joinWords(s)) === joinWords(s) && joinWords(s).replace(/\u2060/g, "") === s, `heading words: "${s}" does not stay the same text`);
}
/* A rare character takes two places in a JavaScript string: it is held whole, never cut (gpt-review 12-22: "𠮷野" came out broken). */
for (const s of ["𠮷野家的激光机", "你好𠮷", "𠮷𠮷", "看看𠮷野，再买", "𠮷的店"]) { const j = joinWords(s); need(j.isWellFormed() && j.replace(/\u2060/g, "") === s && joinWords(j) === j, `heading words: "${s}" comes out broken`); }
need(lines("你好𠮷").endsWith("好𠮷") && lines("𠮷的店").startsWith("𠮷的"), "heading words: a rare character is held to its neighbour like any other");
/* What a customer typed is shown as typed, also in the title of the search results (numbers in it are not rewritten). */
need(/<h1 className="il-sr" data-os26-typed="">\{tf\("Results for “\{q\}”", \{ q: search \}\)\}<\/h1>/.test(read("src/pages/Collection.jsx")), "Collection.jsx: the search title must go through tf(…, { q: search }), so what was typed stays as typed");
/* Stopping XRF Gen2's sale again: both powers, every warehouse, and an old cart tried. */
{ const back = read("docs/launch-steps.md").split("\n").find((l) => l.startsWith("- XRF Gen2 要重新停售")) || ""; need(/38W 和 70W 在\*\*每个能发货的仓库\*\*/.test(back) && /旧购物车/.test(back), "launch-steps.md: stopping XRF Gen2's sale must name the stock of both powers in every warehouse, and the old-cart test"); }
need(joinWords("Find the laser that fits your work.") === "Find the laser that fits your work.", "heading words: an English heading was changed");
need(/\n  keepHeadWords\(isSwapped\);/.test(read("src/shopify/entry.jsx")) && /closest\(HEADINGS\)\) next = joinWords\(next\)/.test(read("src/shopify/pagetext.js")), "heading words: entry.jsx and pagetext.js must both keep Chinese headings whole");

/* 2.–7. */
const css = read("src/styles.css"), kb = read("src/shopify/kb.css");
need(/\.os26-pdp \.scroll-trigger, [^{]*\{ opacity: 1 !important; transform: none !important; animation: none !important; \}/.test(read("src/shopify/pdp.css")), "pdp.css: a machine page's pictures and price must not fade in (the first screen stood nearly white)");
need(/\.ih-wrap:last-child > :is\(\.ih-viewall, \.ih-acc\) \{ order: 1; \}\s*\.ih-products \.fx \{ order: 2; \}/.test(css), 'styles.css: on a phone "View all" belongs right under the machine cards, before the finder');
need(/\.il-card\.part \.ih-card-btns \.ih-btn\.dark \{ display: none; \}/.test(css) && /machine \? "" : " part"/.test(read("src/pages/Collection.jsx")), "phones: an accessory's or a material's card has one button (Add to cart)");
need(!/\.su-lens \{[^}]*bottom:/.test(css), "styles.css: the magnifier stands at the top right; at the bottom it covered the label on a pack");
need(/\.kb:has\(\.kb-hero-search\) \.kb-subnav \{ display: none; \}/.test(kb), "kb.css: the Help Center shows one search box on a phone");
for (const sel of [".kb-mlink", ".kb-still a", ".kb-body a"]) need(new RegExp(`${sel.replace(/\./g, "\\.")} \\{[^}]*color: var\\(--link\\)`).test(kb), `kb.css: ${sel} is a link, links are blue (--link)`);

/* 8. Cobra's optional infrared laser: 3W or 5W, as the live product pages say. */
const wrong = ["data-source/machine-specs.json", "src/data/catalog.json", "src/data/compare.js", "src/data/site.js", "src/components/Assistant.jsx", "src/components/answers.js"].filter((f) => /\b2W ?\/ ?3W/.test(read(f)));
need(!wrong.length, `${wrong.join(", ")}: Cobra's infrared option is 3W / 5W (live product pages), not 2W`);

/* 9. The countdown's digits stand there from the start; only one that changes turns over (the bar opened with four empty boxes). */
need(/\.countdown strong i\.turn \{ animation: cd-flip/.test(css) && !/\.countdown strong i \{[^}]*animation: cd-/.test(css) && /className=\{turned\(/.test(read("src/components/ui.jsx")), "countdown: the first digits must show at once, without the flip");
/* 10. The 10–12% power note stands in the specs with its blue link to the calculator, never above the buy buttons (the user, 12-23). */
need(/\.os26-spec-link \{ color: #0a70aa;/.test(read("src/shopify/pdp.css")), "pdp.css: .os26-spec-link is blue (#0a70aa)");
for (const f of ["product.xrf-model.json", "product.demo-host-detail.json"]) {
  const s = Object.values(JSON.parse(read(`theme-patches/${f}`).replace(/^\s*\/\*[\s\S]*?\*\//, "")).sections);
  need(!/10–12%|os26-rf-note/.test(JSON.stringify(s.find((x) => x.type === "main-product"))), `${f}: the power note is back in the buy box; it belongs in the specs`);
  need(s.some((x) => x.type === "Product-specs-accordion" && /10–12% loss/.test(JSON.stringify(x))), `${f}: the specs lost the power note under "RF metal tube"`);
}

if (fails.length) { console.error(`details: ${fails.length} problem(s)\n- ${fails.join("\n- ")}`); process.exit(1); }
console.log("details: headings, cards, links and the first screen are as decided");
