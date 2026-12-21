/* What the assistant says when asked for reviews (gpt-review 12-20, blocked: on a Hydra page it gave the Hydra count as the
   whole store's). Asked about the store: the store's score and count. On a Hydra page: Hydra owners only, and the sentence
   says so. A lens or chiller for a Hydra is not a Hydra. Runs on the build's own drawing code, so after shopify-theme.mjs.
   Fix: reviewsReply and productReply in src/components/Assistant.jsx, reviewSeries in src/data/site.js. */
import { homeReviews, reviewSeries, reviewSet } from "../src/data/site.js";
import { reply } from "../node_modules/.os26-ssr/ssr.js";

const fails = [];
const HYDRA = { handle: "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", title: "OneLaser Hydra™ 9 Gen2", series: "hydra", price: 1, compareAt: 1, specs: {} };
const said = (q, p) => { const a = reply(q, p); const x = [].concat(a.text); return { all: x.map((t) => (typeof t === "string" ? t : t?.tpl || "")).join(" "), n: x.map((t) => t?.v?.n).find((n) => n !== undefined), about: (a.quotes || []).map((r) => r.product) }; };
const all = homeReviews.count, own = reviewSet("hydra").count;
for (const [q, p, n] of [["How many reviews does OneLaser have in total across all machines?", HYDRA, all], ["What is your overall rating?", HYDRA, all], ["What do owners say?", HYDRA, own], ["Show me reviews", null, all]]) {
  const a = said(q, p);
  if (a.n !== n) fails.push(`"${q}" ${p ? "on a Hydra page" : "with no machine open"}: answers ${a.n} reviews, expected ${n}`);
  if (n === own && (!/^Hydra owners/.test(a.all) || !a.about.length || a.about.some((x) => !/^Hydra/.test(x)))) fails.push(`"${q}" on a Hydra page: must say "Hydra owners" and quote only them`);
}
for (const [h, s] of [["hydra-7-gen-2-70w-rf-co2-dual-laser-machine", "hydra"], ["onelaser-hydra-9-laser-engraving-machine", "hydra"], ["hydra-focal-lens-tube", ""], ["onelaser-industrial-chiller-for-hydra-laser-engraver", ""], ["cobra-8-90w-co2-laser-engraver-cutter", ""]]) if (reviewSeries(h) !== s) fails.push(`reviewSeries("${h}") is "${reviewSeries(h)}", expected "${s}"`);
if (fails.length) { console.error(`reviews in the assistant:\n  ${fails.join("\n  ")}`); process.exit(1); }
console.log("reviews in the assistant: the store's for the store, Hydra owners' on a Hydra page");
