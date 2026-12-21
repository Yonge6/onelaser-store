/* What the assistant says when asked for reviews (gpt-review 12-20, blocked twice: on a Hydra page the Hydra count came as the
   whole store's, and telling the two questions apart by their words went wrong in other wordings and languages). So nothing is
   guessed: on a Hydra without its own reviews both figures are said, each by name, and only Hydra owners are quoted; a machine
   with its own reviews gives its own. A lens or chiller for a Hydra is not a Hydra. Runs on the build's own drawing code, so
   after shopify-theme.mjs.
   Fix: reviewsReply in src/components/Assistant.jsx, reviewSeries in src/data/site.js. */
import { homeReviews, reviewSeries, reviewSet } from "../src/data/site.js";
import { byHandle, reply } from "../node_modules/.os26-ssr/ssr.js";

const fails = [];
const all = homeReviews, own = reviewSet("hydra");
const of = (handle) => { const p = byHandle[handle]; if (!p) fails.push(`${handle} is not in the catalog`); return p; };
const said = (q, p) => { const a = reply(q, p); return { figures: [].concat(a.text).filter((x) => x?.v?.avg).map((x) => `${x.tpl.split(" ").slice(0, 2).join(" ")} ${x.v.avg}/${x.v.n}`), about: (a.quotes || []).map((r) => r.product) }; };
const ASK = ["How many reviews does OneLaser have in total across all machines?", "How many reviews does your store have?", "What is the overall rating?", "What do owners say?", "Show me reviews"];
const xrf = all.machines.find((m) => /xrf/.test(m.handle));
for (const [handle, want, only] of [
  ["hydra-9-gen-2-70w-rf-co2-dual-laser-machine", [`Across all ${all.average}/${all.count}`, `Hydra owners ${own.average}/${own.count}`], /^Hydra/],
  [xrf.handle, [`Owners rate ${xrf.avg}/${xrf.count}`], /^XRF/],
  [null, [`OneLaser owners ${all.average}/${all.count}`], /./],
]) for (const q of ASK) {
  const a = said(q, handle && of(handle));
  if (a.figures.join() !== want.join()) fails.push(`"${q}" on ${handle || "no machine"}: says [${a.figures.join(", ")}], expected [${want.join(", ")}]`);
  if (!a.about.length || a.about.some((x) => !only.test(x))) fails.push(`"${q}" on ${handle || "no machine"}: quotes owners of ${a.about.join(", ") || "nothing"}`);
}
for (const [h, s] of [["hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "hydra"], ["onelaser-hydra-9-laser-engraving-machine", "hydra"], ["hydra-focal-lens-tube", ""], ["onelaser-industrial-chiller-for-hydra-laser-engraver", ""], ["cobra-8-90w-co2-laser-engraver-cutter", ""]]) if (reviewSeries(h) !== s) fails.push(`reviewSeries("${h}") is "${reviewSeries(h)}", expected "${s}"`);
if (fails.length) { console.error(`reviews in the assistant:\n  ${fails.join("\n  ")}`); process.exit(1); }
console.log("reviews in the assistant: every figure named by whose it is, Hydra owners only on a Hydra page");
