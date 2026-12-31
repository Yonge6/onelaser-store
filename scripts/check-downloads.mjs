/* The Help Center's Downloads (theme-patches/kb-hub.liquid + page.knowledge.json, the team's page with our block).
   1. Every line has a card the section shows, a title and an address: a file on the store's own CDN, a guide, or LightBurn.
   2. Firmware stands under the board it is for, never loose beside the manuals, and "Before you start" comes first: the wrong
      file is the mistake owners make. Nothing calls a file the latest: support checks the version per machine.
   3. A file name with "1G" is only for boards whose label shows it (X Series), and the other way round.
   With --net every address is asked for as well (needs the internet, so not part of the build): node scripts/check-downloads.mjs --net */
import { readFileSync } from "node:fs";

const fails = [];
const hub = readFileSync("theme-patches/kb-hub.liquid", "utf8");
const { blocks, block_order } = JSON.parse(readFileSync("theme-patches/page.knowledge.json", "utf8").replace(/^\s*\/\*[\s\S]*?\*\//, "")).sections.main;
const cards = /assign groups = '([^']+)'/.exec(hub)?.[1].split(",") || [];
const schema = JSON.parse(/\{% schema %\}([\s\S]*?)\{% endschema %\}/.exec(hub)[1]);
const offered = schema.blocks.find((b) => b.type === "file")?.settings.find((s) => s.id === "group")?.options.map((o) => o.value) || [];
if (!cards.length || cards.join() !== offered.join()) fails.push(`kb-hub.liquid shows the cards "${cards}", its settings offer "${offered}": keep both lists the same`);
const files = block_order.map((k) => ({ k, ...blocks[k] })).filter((b) => b.type === "file").map((b) => ({ k: b.k, ...b.settings }));
if (files.length < 20) fails.push(`page.knowledge.json: only ${files.length} downloads`);
const CDN = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/";
const seen = new Map();
for (const f of files) {
  const at = `page.knowledge.json ${f.k} "${f.title}"`;
  if (!cards.includes(f.group)) fails.push(`${at}: no card "${f.group}"`);
  if (!f.title || !f.note) fails.push(`${at}: title and the line under it are both needed`);
  if (!f.url || !(f.url.startsWith(CDN) || /^\/blogs\/knowledge\/(tagged\/)?[a-z0-9-]+$/.test(f.url) || f.url.startsWith("https://lightburnsoftware.com/"))) fails.push(`${at}: ${f.url || "no address"} is no file of the store, guide or LightBurn page`);
  if (/\b(latest|newest)\b/i.test(`${f.title} ${f.note} ${f.board || ""}`)) fails.push(`${at}: do not call a file the latest, support checks the version per machine`);
  const firmware = /\.(upd|hmt|rar)(\?|$)/i.test(f.url || "");
  if (firmware && !f.board) fails.push(`${at}: firmware needs the board it is for`);
  if (firmware && f.group === "X Series" && (/-1G-|MOD5_01/.test(f.url) !== /^“1G”/.test(f.board || ""))) fails.push(`${at}: ${f.url.split("/").pop()} stands under "${f.board}": see /blogs/knowledge/firmware-update`);
  if (f.board && !seen.has(f.group)) { seen.set(f.group, f.board); if (f.board !== "Before you start") fails.push(`${at}: the first line under Firmware is "Before you start"`); }
}
if (/\b(latest|newest)\b/i.test(schema.settings.map((s) => s.default || "").join(" "))) fails.push("kb-hub.liquid: do not call a file the latest");
if (!/href="\/pages\/knowledge#downloads"/.test(readFileSync("theme-patches/kb-subnav.liquid", "utf8")) || !/id="downloads"/.test(hub)) fails.push("kb-subnav.liquid must lead to #downloads of kb-hub.liquid");
if (process.argv.includes("--net") && !fails.length) await Promise.all(files.filter((f) => /^https/.test(f.url)).map(async (f) => {
  const r = await fetch(f.url, { method: f.url.startsWith(CDN) ? "HEAD" : "GET", signal: AbortSignal.timeout(30000) }).catch((e) => ({ status: e.message, headers: new Headers() }));
  if (r.status !== 200) return fails.push(`${f.title}: ${f.url} answers ${r.status}`);
  const said = /([\d.]+) MB/.exec(f.note)?.[1], is = +r.headers.get("content-length") / 1e6;
  if (said && is && Math.abs(said - is) > 0.06) fails.push(`${f.title}: the page says ${said} MB, the file has ${is.toFixed(1)} MB`);
}));
if (fails.length) { console.error(`\n[downloads] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-downloads.mjs)`); process.exit(1); }
console.log(`downloads: ${files.length} files and guides, firmware under its board`);
