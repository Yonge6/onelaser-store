/* "Compare models" on a machine's buying page never offers a machine of COMPARE_NOT_BESIDE (the user, 12-22: "购买页的机器对比
   不要放 XT"; XRF Gen2: "也暂时不出现在产品购买页的机器对比"), neither in the row of cards nor in the table's pickers; that machine's own page keeps its comparison. */
import { build } from "esbuild";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const out = join(tmpdir(), `os26-compare-${process.pid}.mjs`), fails = [];
await build({ stdin: { contents: 'export { comparable, bandSet, startSet } from "./src/components/CompareMachines.jsx"; export { COMING_SOON, COMPARE_LINES, COMPARE_NOT_BESIDE } from "./src/data/site.js";', resolveDir: process.cwd() }, bundle: true, format: "esm", platform: "node", jsx: "automatic", outfile: out, logLevel: "error", define: { "import.meta.env": "{}" }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
try {
  const { comparable, bandSet, startSet, COMING_SOON, COMPARE_LINES, COMPARE_NOT_BESIDE: off } = await import(pathToFileURL(out));
  if (!off.includes("onelaser-xt-desktop-laser-machine")) fails.push("src/data/site.js: the XT must stay in COMPARE_NOT_BESIDE");
  for (const h of COMING_SOON) if (!off.includes(h)) fails.push(`src/data/site.js: ${h} is not for sale yet, so it must be in COMPARE_NOT_BESIDE too`);
  const all = comparable().map((m) => m.handle);
  for (const h of COMPARE_LINES.flatMap(([, l]) => l)) {
    if (!all.includes(h)) continue; // not in the bundled catalog (XRF Gen2: the store has it)
    const list = comparable(h), seen = [...list, ...bandSet(list, h)].map((m) => m.handle).concat(startSet(list, h));
    for (const x of off) if (x !== h && seen.includes(x)) fails.push(`${h}: its page compares it with ${x}`);
    if (!seen.includes(h) || bandSet(list, h).length < 3) fails.push(`${h}: its page needs this machine and at least two others to compare`);
  }
} finally { rmSync(out, { force: true }); }
const jsx = readFileSync("src/components/CompareMachines.jsx", "utf8");
if ((jsx.match(/useMemo\(\(\) => comparable\(handle\), \[handle\]\)/g) || []).length !== 2 || /useMemo\(comparable,/.test(jsx)) fails.push("src/components/CompareMachines.jsx: the cards and the table must both take comparable(handle)");
if (fails.length) { console.error(`compare: ${fails.length} problem(s)\n- ${fails.join("\n- ")}`); process.exit(1); }
console.log("compare: no buying page offers the XT or a machine not for sale yet beside its machine");
