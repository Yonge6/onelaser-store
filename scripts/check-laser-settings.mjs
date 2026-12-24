/* The laser settings page must show every value of the live page, unchanged (src/data/laser-settings.json, read word for
   word by scripts/fetch-live-settings.mjs). Checked in the page the theme build draws ahead of time
   (shopify-theme/snippets/os26-pre-settings-1 and -2.liquid, so run after scripts/shopify-theme.mjs): every laser power, every
   material in the live order with its name, and every row cell by cell, as the page writes it (units and words added
   around the live value, nothing else). A thickness without a speed has no usable setting: it must be named in the line under
   the table instead (.lset-without). Also: each live tab belongs to a machine people can pick (MACHINES) and each material its group in
   src/data/laserSettings.js, or the page would drop it.
   --live: also fetches www.1laser.com and fails when the live page no longer matches the saved JSON.
   Fix: a value differs in the drawing → Settings.jsx or laserSettings.js changed a value: show the JSON's value.
        a tab or material is missing in laserSettings.js → add it to POWERS / GROUP_OF / materialName.
        the live page changed → run node scripts/fetch-live-settings.mjs, look at the diff, rebuild. */
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { LIVE_URL, parseSettingsPage } from "./fetch-live-settings.mjs";

const saved = JSON.parse(readFileSync("src/data/laser-settings.json", "utf8")), whole = saved.tabs; // whole: with the tabs the page leaves out
const fails = [];

/* 1. Every tab and material of the JSON is known to the page's own data. */
const own = readFileSync("src/data/laserSettings.js", "utf8");
const block = (name) => { const m = own.match(new RegExp(`export const ${name}[^=]*= (?:\\(name\\) => \\()?\\{([\\s\\S]*?)\\n\\}`)); if (!m) throw new Error(`check-laser-settings: no ${name} in src/data/laserSettings.js`); return m[1]; };
const keys = (text) => new Set([...text.matchAll(/(?:^|[\s,{])(?:"([^"]+)"|([A-Za-z]\w*)):/g)].map((m) => m[1] || m[2]));
const powers = keys(block("POWERS")), groups = keys(block("GROUP_OF")), names = keys(block("materialName"));
/* The page's own data, run as the page runs it: every table belongs to a machine people can pick, a machine shows only tables
   made for it, and a material typed in full is the one Enter takes. */
const out = mkdtempSync(join(tmpdir(), "laser-"));
await build({ stdin: { contents: 'export * from "./src/data/laserSettings.js"; export * from "./src/data/settingsShop.js"; export { fits } from "./src/data/site.js"; export { FILTRA_FOR } from "./src/data/supplies.js";', resolveDir: process.cwd() }, bundle: true, format: "esm", platform: "node", outfile: join(out, "page.mjs"), logLevel: "error", define: { "import.meta.env": "{}" } });
const page = await import(pathToFileURL(join(out, "page.mjs")).href);
rmSync(out, { recursive: true });
/* Changing the machine never puts another material's numbers on the page, and a search finds what the change of machine finds. */
const same = (a, b) => a.replace(/-/g, "").toLowerCase() === b.replace(/-/g, "").toLowerCase() || [a, b].sort().join() === "Birch Ply,Plywood";
/* Live numbers that contradict each other carry the line that sends people to support, and only those; a material without any number shows no table. */
const doubts = page.TABS.flatMap((x) => [...new Set(x.materials.map((m) => m.name))].filter((n) => page.doubtful(x, n)).map((n) => `${x.id} ${n}`)).join();
if (doubts !== "38w Marble,38w Slate,130w Marble,150w Melamine") fails.push(`doubtful numbers: ${doubts || "none"}. A new one: ask the team (docs/pre-launch-list.md), then name it here; one that is settled: take it out here`);
if (page.TABS.flatMap((x) => x.materials.filter((m) => page.blank(x, m.name)).map((m) => `${x.id} ${m.name}`)).join() !== "150w Fiberglass") fails.push("the materials without any number changed: look at the page");
for (const a of page.TABS) for (const { name } of a.materials) for (const b of page.TABS) {
  const got = page.nameAt(b, name), there = [...new Set(b.materials.map((m) => m.name))];
  if (got && !same(got, name)) fails.push(`${name} (${a.tab}) becomes ${got} on ${b.tab}: another material's numbers`);
  if (!got && there.some((n) => same(n, name))) fails.push(`${name} (${a.tab}) is lost on ${b.tab}`);
  if (got && page.findMaterials(there, name).best !== got) fails.push(`${b.tab}: typing "${name}" and Enter opens "${page.findMaterials(there, name).best}", the change of machine ${got}`);
}
for (const { tab, id } of page.TABS) if (!page.MACHINES.some((m) => m.lasers.some((l) => l[0] === id))) fails.push(`laser power "${tab}" is on no machine of MACHINES (src/data/laserSettings.js): nobody can reach its table`);
if (page.MACHINES.some((m) => m.id === "vertigo" && m.lasers.some((l) => page.TABS.some((x) => x.id === l[0])))) fails.push("VertiGo shows another machine's table (its top speed is 800 mm/s, the 38W table says 1000): give it a table of its own first");
/* One choice per series: the numbers depend on the laser, not on the machine's size (the user, 12-22). */
/* What a visitor picked before the sizes became one series each (12-22) still opens, by its laser and not by its place. */
for (const [was, want] of [[{ machine: "hydra-16", laser: 1, material: "Acrylic" }, "hydra 150w Acrylic"], [{ machine: "hydra-7", laser: 2 }, "hydra 70w "], [{ machine: "hydra-9", laser: 0 }, "hydra 38w "], [{ machine: "cobra-14", laser: 0 }, "cobra 130w "], [{ machine: "xrf", laser: 1 }, "xrf 70w "], [{ machine: "hydra", laser: 0, laserId: "130w" }, "hydra 130w "], [{ machine: "gone" }, ""], [{}, ""]]) {
  const r = page.fromSaved(was), got = r ? `${r.machine} ${page.MACHINES.find((m) => m.id === r.machine).lasers[r.laser][0]} ${r.material || ""}` : "";
  if (got !== want) fails.push(`src/data/laserSettings.js, fromSaved: ${JSON.stringify(was)} opens "${got}", expected "${want}"`);
}
/* What was tapped before the page script was there (early.js), with the names the drawn page really has. */
{
  const drawn = [1, 2].map((n) => readFileSync(`shopify-theme/snippets/os26-pre-settings-${n}.liquid`, "utf8")).join(""), names = [...drawn.matchAll(/data-os26-tap="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"'));
  const xrf = { machine: "xrf", laser: 0, material: "Plywood" }, cobra = { machine: "cobra", laser: 1, material: "Acrylic" };
  if (names.length < 20 || new Set(names).size !== names.length) fails.push(`the drawn settings page has ${names.length} named buttons, ${new Set(names).size} different ones`);
  for (const n of names) { const [what, a, b] = n.split("|"), r = page.tapped(cobra, [{ name: n }]), m = page.MACHINES.find((x) => x.id === r.machine); if (what === "material" ? r.material !== a || r.machine !== "cobra" : r.machine !== a || (b && m.lasers[r.laser][0] !== b)) fails.push(`tapped early, "${n}" opens ${JSON.stringify(r)}`); }
  for (const [start, taps, want] of [[xrf, ["laser|xrf|70w", "material|Rubber"], "xrf 70w Rubber"], [cobra, ["machine|xrf"], "xrf 38w Acrylic"], [xrf, ["machine|hydra", "material|Rubber"], "hydra 38w Rubber"], [xrf, ["laser|xrf|70w", "machine|xrf"], "xrf 70w Plywood"], [xrf, ["machine|gone", "laser|xrf|gone"], "xrf 38w Plywood"]]) {
    for (const t of taps) if (!t.includes("gone") && !names.includes(t)) fails.push(`the drawn settings page has no button "${t}"`);
    const r = page.tapped(start, taps.map((name) => ({ name }))), got = `${r.machine} ${page.MACHINES.find((m) => m.id === r.machine).lasers[r.laser][0]} ${r.material}`;
    if (got !== want) fails.push(`src/data/laserSettings.js, tapped: ${taps.join(" then ")} opens "${got}", expected "${want}"`);
  }
}
if (page.MACHINES.map((m) => m.name).join() !== "XRF,Cobra,Hydra,VertiGo") fails.push(`machines to pick from: ${page.MACHINES.map((m) => m.name)}. One per series, a size (Hydra 9, Cobra 10) is no choice of its own: name it on its laser in MACHINES (src/data/laserSettings.js)`);
for (const m of page.MACHINES) for (const [id, , kind, model] of m.lasers) if (kind === "glass" && !model?.startsWith(`${m.name} `)) fails.push(`${m.name} ${id}: the button must name the machine this glass tube comes in`);
for (const name of page.LEFT_OUT) if (!saved.tabs.some((x) => x.tab === name)) fails.push(`LEFT_OUT names "${name}", which the live page does not have`);
saved.tabs = saved.tabs.filter((x) => !page.LEFT_OUT.includes(x.tab));
for (const { tab, materials } of page.TABS) {
  const all = [...new Set(materials.map((m) => m.name))];
  for (const n of all) {
    if (page.findMaterials(all, n).best !== n) fails.push(`${tab}: typing "${n}" and Enter opens "${page.findMaterials(all, n).best}"`);
    for (const pic of [page.materialPic(n), page.materialPic(n, true)]) if (!existsSync(`public/assets/${pic}`)) fails.push(`${tab}: no picture public/assets/${pic} for "${n}"`);
  }
}
for (const tab of saved.tabs) {
  if (!powers.has(tab.tab)) fails.push(`laser power "${tab.tab}" has no entry in POWERS (src/data/laserSettings.js)`);
  for (const m of tab.materials) {
    if (!groups.has(m.name)) fails.push(`${tab.tab}: material "${m.name}" has no group in GROUP_OF`);
    if (!names.has(m.name)) fails.push(`${tab.tab}: material "${m.name}" has no translated name in materialName`);
  }
}

/* 2. The drawn page shows all of it, cell by cell. */
const decode = (s) => s.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const X = "×";
const show = (v) => (v === "x" ? X : v);
const JOB = { Engraving: "Engrave", Cutting: "Cut", "Stamp Engraving": "Stamp engrave" };
const AIR = { low: "Low", high: "High" };
const expected = ([thick, job, speed, min, max, air, dpi]) => [
  (JOB[job] || job) + (thick === "/" ? "" : `${thick}${(parseFloat(thick) / 25.4).toFixed(2)}″`),
  show(speed),
  show(min),
  show(max),
  air === "x" ? X : AIR[air] || air,
  dpi === "x" ? X : /"$/.test(dpi) ? `${dpi} lens` : /^\d+$/.test(dpi) ? `${dpi} DPI` : dpi,
];
/* What the page sells (src/data/settingsShop.js): for every machine, laser and material something to buy, four at most, only
   accessories listed for that machine in `fits` (site.js), its own sheets for acrylic and leatherette, and a lens whose
   version names the machine's series and the size in the table. The numbers of a store product always come from the store. */
const { products } = JSON.parse(readFileSync("src/data/catalog.json", "utf8"));
let offers = 0;
for (const m of page.MACHINES) for (const [laserId, , , model] of m.lasers) {
  const fam = page.familiesOf(m.id, laserId), series = m.id.startsWith("x") ? "X Series" : "Hydra Series";
  const wrong = (p) => p.kind === "accessory" && !fam.every((f) => page.fits[p.handle]?.includes(f));
  const where = `${m.name} ${laserId}`, gear = page.gearFor(products, m.id, laserId);
  if (gear.length < (m.id === "vertigo" ? 3 : 4)) fails.push(`${where}: only ${gear.length} accessories on the shelf`);
  /* Only versions made for this machine, and nothing over the laser's rating (gpt-review 12-22). */
  const bad = (p) => p.variants.some((v) => !v.available || (series === "X Series" && /hydra/i.test(v.title) && !/X Series/.test(v.title)) || (series !== "X Series" && /X Series/.test(v.title) && !/hydra/i.test(v.title))) || (laserId === "150w" && p.handle === "2-inch-focal-lens-laser-engraver");
  /* From the card to the cart: its address opens on a version for this machine, and when one version is left the card is that one (name, picture, price). */
  const shown = (p, option) => {
    const all = products.find((x) => x.handle === p.handle).variants, asked = p.to?.split("?variant=")[1];
    if (all.length > p.variants.length && !p.variants.some((v) => v.id === asked)) fails.push(`${where}: the link of ${p.handle} (${p.to}) does not open on a version for this machine`);
    if (all.length > p.variants.length && p.variants.length === 1 && option !== p.variants[0]) fails.push(`${where}: the card of ${p.handle} must be about "${p.variants[0].title}", the version it adds`);
    if (/^Reflective Mirror \(/.test(p.variants[0].title) && (/bracket/i.test(p.name) || p.images.some((u) => !/hand-held/.test(u)) || !/hand-held/.test(option?.image || ""))) fails.push(`${where}: the mirror without its bracket is shown as the kit`);
  };
  gear.forEach((p) => shown(p, p.option));
  /* The filter goes by the machine's size: a glass tube tells it, an RF laser is in every Hydra, so each size gets its own and the card says for which. */
  const filters = gear.filter((p) => /^filtrabox-/.test(p.handle)).map((p) => `${p.handle} ${p.note || ""}`.trim()).join();
  const sizes = m.id !== "hydra" ? [] : model ? [Number(model.split(" ")[1])] : [7, 9, 13, 16], small = (n) => new RegExp(`Hydra[^;]*\\b${n}\\b[^;]*normal use`).test(page.FILTRA_FOR["filtrabox-compact-x"][1]);
  const right = !sizes.length ? (/^(xrf|vertigo)/.test(m.id) ? "filtrabox-micro" : "filtrabox-compact-x") : [sizes.some(small) && "filtrabox-compact-x Hydra 7 / 9", !sizes.every(small) && "filtrabox-expand-x-2 Hydra 13 / 16"].filter(Boolean).join();
  if (filters !== right) fails.push(`${where}: offers the filters "${filters}", FILTRA_FOR in supplies.js says "${right}"`);
  gear.filter(bad).forEach((p) => fails.push(`${where}: ${p.handle} is offered in a version or for a laser it is not made for: ${p.variants.map((v) => v.title)}`));
  const noX = products.map((p) => ({ ...p, variants: p.variants.map((v) => (series === "X Series" && v.title === "X Series (XRF)" ? { ...v, available: false } : v)) }));
  if (series === "X Series" && page.gearFor(noX, m.id, laserId).some((p) => p.handle === "piburn-omni-for-onelaser")) fails.push(`${where}: PiBurn OMNI is offered though its X Series version is sold out`);
  gear.filter(wrong).forEach((p) => fails.push(`${where}: the shelf shows ${p.handle}, which fits in site.js does not list for ${fam}`));
  for (const mat of page.TABS.find((t) => t.id === laserId)?.materials || []) {
    const list = page.jobShop(products, { machineId: m.id, laserId, material: mat.name, rows: mat.rows }); offers += list.length;
    /* a lens size not made for the machine is said under the table, and only that one */
    const lenses = [...new Set(mat.rows.filter((r) => r[1] === "Cutting" && r[2] !== "x" && /"$/.test(r[6])).map((r) => r[6]))], said = page.lensesNotFor(m.id, laserId, mat.rows);
    if (said.join() !== (series === "X Series" ? lenses.filter((s) => s !== '2"' && s !== '2.5"') : []).join()) fails.push(`${where} / ${mat.name}: the lenses said not to fit are "${said}", of ${lenses}`);
    /* one of its sheets sold out: fewer things, never another kind */
    if (page.SOLD[mat.name]) for (const gone of products.filter((p) => p.category === page.SOLD[mat.name])) {
      const rest = page.jobShop(products.map((p) => (p === gone ? { ...p, available: false } : p)), { machineId: m.id, laserId, material: mat.name, rows: mat.rows });
      if (rest.some((x) => x.product.kind === "material" && x.product.category !== page.SOLD[mat.name])) fails.push(`${where} / ${mat.name}: with ${gone.handle} sold out it offers another material`);
    }
    if (list.length < 3 || list.length > 4) fails.push(`${where} / ${mat.name}: ${list.length} things to buy, should be 3 or 4`);
    if (page.SOLD[mat.name] && list[0].product.category !== page.SOLD[mat.name]) fails.push(`${where} / ${mat.name}: the store sells it, but ${list[0].product.handle} comes first`);
    for (const { product, option } of list) {
      if (option && product.to?.split("?variant=")[1] !== option.id) fails.push(`${where} / ${mat.name}: the link of ${product.handle} does not open on ${option.title}`);
      if (product.handle !== "2-inch-focal-lens-laser-engraver") shown(product, option);
      if (bad(product)) fails.push(`${where} / ${mat.name}: offers ${product.handle} in a version or for a laser it is not made for`);
      if (wrong(product)) fails.push(`${where} / ${mat.name}: offers ${product.handle}, not listed for ${fam}`);
      if (option && product.handle === "2-inch-focal-lens-laser-engraver" && (!option.title.includes(series) || !mat.rows.some((r) => option.title.startsWith(`${r[6]} for`)))) fails.push(`${where} / ${mat.name}: offers the lens ${option.title}`);
    }
  }
}
if (/\$\d/.test(readFileSync("src/data/settingsShop.js", "utf8"))) fails.push("src/data/settingsShop.js holds a price: prices come from the store's data");
/* The gate itself, also for things no list asks for yet (gpt-review 12-22). */
const TUBE = "co2-glass-laser-tube", tubes = (m, l) => (page.goods(products, TUBE, m, l)?.variants || []).map((v) => v.title.split(" ")[0]).join();
for (const [m, l, want] of [["hydra", "100w", "C100"], ["hydra", "130w", "C130"], ["hydra", "150w", "C150"], ["hydra", "38w", ""], ["hydra", "80w", ""], ["hydra", "70w", ""], ["cobra", "100w", ""], ["cobra", "130w", ""]]) if (tubes(m, l) !== want) fails.push(`goods: spare tube for ${m} ${l} is "${tubes(m, l)}", should be "${want}"`);
if (!page.goods(products, "hydra-focal-lens-tube", "hydra", "80w")) fails.push("goods: Hydra 7 with the 80W tube is a Gen1, its focal lens tube must be offered");
if (page.goods(products, "hydra-focal-lens-tube", "hydra", "70w")) fails.push("goods: Hydra 7 Gen2 must not get the Gen1 focal lens tube");
for (const mat of ["Glass", "Acrylic", "Plywood"]) for (const { product } of page.jobShop(products, { machineId: "vertigo", laserId: "vertigo-38w", material: mat })) if (product.kind === "material" && product.category !== "leatherette") fails.push(`VertiGo / ${mat}: offers ${product.handle}, a flat sheet`);
let drawn = "";
// the page is drawn in two halves (snippets/os26-pre-settings-1 and -2, rendered in that order by os26-pre-settings)
try {
  const whole = readFileSync("shopify-theme/snippets/os26-pre-settings.liquid", "utf8");
  if (!whole.includes("{% render 'os26-pre-settings-1' %}{% render 'os26-pre-settings-2' %}")) fails.push("snippets/os26-pre-settings.liquid no longer renders os26-pre-settings-1 then -2");
  drawn = ["1", "2"].map((n) => readFileSync(`shopify-theme/snippets/os26-pre-settings-${n}.liquid`, "utf8").replace(/^\{% doc %\}[\s\S]*?\{% enddoc %\}\n/, "")).join("");
} catch { fails.push("shopify-theme/snippets/os26-pre-settings(-1, -2).liquid are missing: run node scripts/shopify-theme.mjs first"); }
if (drawn) {
  const panels = drawn.split('<div class="lset-list"').slice(1);
  if (panels.length !== saved.tabs.length) fails.push(`the drawn page has ${panels.length} laser powers, the live page ${saved.tabs.length}`);
  let cells = 0;
  saved.tabs.forEach((tab, i) => {
    const cards = (panels[i] || "").split('<article class="lset-card"').slice(1);
    if (cards.length !== tab.materials.length) fails.push(`${tab.tab}: ${cards.length} materials drawn, ${tab.materials.length} on the live page`);
    tab.materials.forEach((m, n) => {
      const card = cards[n] || "";
      const name = decode((card.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [])[1] || "");
      if (name !== m.name) fails.push(`${tab.tab}, material ${n + 1}: drawn as "${name}", live "${m.name}"`);
      const rows = [...((card.split("<tbody>")[1] || "").matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g))].map((r) => [...r[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => decode(c[1])));
      const usable = m.rows.filter((row) => row[2] !== "x"), without = m.rows.filter((row) => row[2] === "x").map((row) => (row[0] === "/" ? "engraving" : row[0]));
      const line = decode((card.match(/<p class="lset-without">([\s\S]*?)<\/p>/) || [])[1] || "");
      if (line !== (without.length ? `No settings for ${without.join(", ")} with this laser.` : "")) fails.push(`${tab.tab} / ${m.name}: the thicknesses without a speed (${without.join(", ") || "none"}) are not named under the table: "${line}"`);
      if (rows.length !== usable.length) fails.push(`${tab.tab} / ${m.name}: ${rows.length} rows drawn, ${usable.length} live with a speed`);
      usable.forEach((row, r) => {
        const want = expected(row), got = (rows[r] || []).map((c) => c.replace(/\s/g, "")), wanted = want.map((c) => c.replace(/\s/g, ""));
        wanted.forEach((w, c) => { cells++; if (got[c] !== w) fails.push(`${tab.tab} / ${m.name} row ${r + 1} (${row.join(" | ")}), column ${c + 1}: drawn "${(rows[r] || [])[c]}", expected "${want[c]}"`); });
      });
    });
  });
  if (!fails.length) console.log(`laser settings: ${saved.tabs.length} laser powers, ${saved.tabs.reduce((n, t) => n + t.materials.length, 0)} material tables, ${cells} cells drawn as on the live page; ${offers} offers under them, all for their machine`);
}

/* 3. --live: the saved JSON is still what www.1laser.com shows. */
if (process.argv.includes("--live")) {
  const html = await (await fetch(LIVE_URL, { headers: { "user-agent": "Mozilla/5.0" } })).text();
  const live = parseSettingsPage(html);
  const a = JSON.stringify(live), b = JSON.stringify(whole);
  if (a !== b) {
    const diff = [];
    live.forEach((t, i) => {
      const s = whole[i];
      if (!s || s.tab !== t.tab) { diff.push(`tab ${i + 1}: live "${t.tab}", saved "${s?.tab}"`); return; }
      t.materials.forEach((m, n) => { const sm = s.materials[n]; if (JSON.stringify(m) !== JSON.stringify(sm)) diff.push(`${t.tab} / ${m.name}: live ${JSON.stringify(m.rows)} saved ${JSON.stringify(sm)}`); });
      if (s.materials.length !== t.materials.length) diff.push(`${t.tab}: live ${t.materials.length} materials, saved ${s.materials.length}`);
    });
    if (live.length !== whole.length) diff.push(`live ${live.length} tabs, saved ${whole.length}`);
    fails.push(`the live page changed since ${saved.read} (run node scripts/fetch-live-settings.mjs):\n    ${diff.slice(0, 20).join("\n    ")}`);
  } else console.log(`laser settings: the saved values equal ${LIVE_URL} today`);
}

if (fails.length) {
  console.error(`\n[laser settings] ${fails.length} problem(s):\n  ${fails.slice(0, 40).join("\n  ")}\n(see the notes at the top of scripts/check-laser-settings.mjs for the fix)`);
  process.exit(1);
}
