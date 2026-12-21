// The machine pages' generator (scripts/pdp-templates.py) must bring a draft made before today's changes up to date, and
// must stop when the team took the question list out in the theme editor (gpt-review 12-21, blocked: it stopped on the
// draft of 12-20 and wrote no page). BASE is the draft as pushed on 12-20. Fix: add the earlier wording to EARLIER there.
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const BASE = "1fef1c2";
const tmp = mkdtempSync(join(tmpdir(), "pdp-up-"));
const run = (src, out) => { mkdirSync(out, { recursive: true }); try { execFileSync("python3", ["-I", "scripts/pdp-templates.py", src, out], { stdio: "pipe" }); return ""; } catch (e) { return String(e.stderr || e.message).trim(); } };
const fails = [];
try {
  const names = readdirSync("theme-patches").filter((f) => /^product\..+\.json$/.test(f));
  mkdirSync(join(tmp, "old"));
  for (const n of names) writeFileSync(join(tmp, "old", n), execFileSync("git", ["show", `${BASE}:theme-patches/${n}`]));
  const err = run(join(tmp, "old"), join(tmp, "up"));
  if (err) fails.push(`the draft of ${BASE} does not come up to date: ${err.split("\n").at(-1)}`);
  else for (const n of names) if (readFileSync(join(tmp, "up", n), "utf8") !== readFileSync(`theme-patches/${n}`, "utf8")) fails.push(`the draft of ${BASE} comes out different from theme-patches/${n}`);
  mkdirSync(join(tmp, "cut"));
  for (const n of names) writeFileSync(join(tmp, "cut", n), readFileSync(`theme-patches/${n}`));
  const f = join(tmp, "cut", "product.cobra8.json");
  const t = readFileSync(f, "utf8");
  const head = (t.match(/^\s*\/\*[\s\S]*?\*\//) || [""])[0];
  const d = JSON.parse(t.slice(head.length));
  delete d.sections.product_feature_faq_os26;
  d.order = d.order.filter((k) => k !== "product_feature_faq_os26");
  writeFileSync(f, head + JSON.stringify(d, null, 2));
  if (!/question list .* was taken out/.test(run(join(tmp, "cut"), join(tmp, "cut-out")))) fails.push("a question list taken out in the theme editor is put back without a word");
} finally { rmSync(tmp, { recursive: true, force: true }); }
if (fails.length) { console.error(`machine page generator:\n  - ${fails.join("\n  - ")}`); process.exit(1); }
console.log(`machine page generator: the draft of ${BASE} comes up to date; a removed question list stops it`);
