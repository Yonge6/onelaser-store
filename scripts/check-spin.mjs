// The two capsules of a machine page (src/shopify/spin.js): "360°" and the video move by themselves, on computers and phones,
// and a tap opens either large in a popup (the user, 12-22). Every machine that has 360° has all its own pictures (36, or 79
// when its lid or door opens too, and turn.webp, the capsule's small turn), and every word on it exists in all five languages.
// Fix: render the missing picture into src/shopify/spin/<set>/ (turn.webp: 3d-models/tools/strip.py), add the word to WORDS.
import { existsSync, readFileSync, readdirSync } from "node:fs";

const bad = [];
const js = readFileSync("src/shopify/spin.js", "utf8");
const css = readFileSync("src/shopify/spin.css", "utf8");
const liquid = readFileSync("shopify-theme/snippets/os26-spin.liquid", "utf8");
const two = (n) => String(n).padStart(2, "0");
const all = [...Array(36).keys()].map(two), shut = all.map((i) => `c${i}`);
const open = all.map((i) => `o${i}`).concat([1, 2, 3, 4, 5, 6, 7].map((k) => `m${k}`));
const machines = [...liquid.matchAll(/'os26-spin-([\w-]+)-c00\.webp'\n +assign spin_name = '[^']+'(\n +assign spin_opens = '(?:lid|door)')?/g)].map((m) => [m[1], !!m[2]]);
// a machine in two versions (spin_models): a set for each, named after it
for (const m of liquid.matchAll(/spin_first = 'os26-spin-([\w-]+)-(\w+)-c00\.webp'[^']*spin_name = '[^']+'\n +assign spin_models = '([\w,]+)'/g)) for (const v of m[3].split(",")) if (v !== m[2]) machines.push([`${m[1]}-${v}`, false]);
const sets = machines.map(([s]) => s);
if (!sets.length) bad.push("os26-spin.liquid names no machine");
if (new Set(sets).size !== sets.length) bad.push("os26-spin.liquid: two machines share one set of pictures; each shows its own model");
for (const [s, opens] of machines) {
  for (const k of opens ? [...shut, ...open] : shut) if (!existsSync(`src/shopify/spin/${s}/${k}.webp`)) bad.push(`src/shopify/spin/${s}/${k}.webp is missing`);
  const turn = `src/shopify/spin/${s}/turn.webp`;
  if (!existsSync(turn)) bad.push(`${turn} is missing: the 360° capsule of this machine would be empty (3d-models/tools/strip.py)`);
  else { const b = readFileSync(turn), at = b.indexOf("VP8 ") + 14; if ((b.readUInt16LE(at) & 0x3fff) % 72) bad.push(`${turn}: its width must be 72 pictures side by side`); }
  if (!opens && existsSync(`src/shopify/spin/${s}/o00.webp`)) bad.push(`${s} has pictures of its open lid: give it spin_opens ('lid' or 'door') in os26-spin.liquid`);
}
for (const what of ['xrf-gen2-c00.webp|lid|3', 'vertigo-c00.webp|door|35']) { // the button names what opens, and the machine is turned to where m1-m7 were taken
  const [s, opens, at] = what.split("|"), part = (liquid.split(`'os26-spin-${s}'`)[1] || "").split(/\n +when/)[0];
  if (!part.includes(`spin_opens = '${opens}'`) || Number(/spin_at = (\d+)/.exec(part)?.[1] ?? 3) !== Number(at)) bad.push(`os26-spin.liquid ${s}: spin_opens '${opens}' with spin_at ${at}, or the machine jumps when it opens`);
}
if (!js.includes('[id("c", at), ') || !js.includes('[id("o", at), ')) bad.push("spin.js swing(): load the closed and open picture at `at` with the first ones, or the machine jumps to a neighbour as it opens");
if (!js.includes("let to = at;") || !js.includes("pos = at;")) bad.push("spin.js swing(): turn to `at`, the picture m1-m7 were taken at, before they play");
if (!js.includes("lidB.hidden = !opens")) bad.push("spin.js start(): a machine without lid pictures must not show the lid button");
for (const s of readdirSync("src/shopify/spin")) if (!sets.includes(s)) bad.push(`src/shopify/spin/${s} belongs to no machine in os26-spin.liquid`);
const words = new Function(`return ${js.match(/const WORDS = (\{[\s\S]*?\n {2}\});/)[1]}`)();
const said = new Set([...js.matchAll(/\b(?:t|say)\("([^"]+)"\)/g)].map((m) => m[1]).concat("Drag to turn", "Open the lid", "Close the lid", "Open the door", "Close the door", "Try again"));
for (const code of ["zh", "ja", "es", "fr", "de"]) for (const w of said) if (!words[code]?.[w]) bad.push(`spin.js WORDS.${code} has no "${w}"`);
// both capsules move by themselves, everywhere, and a tap opens the popup, never the theme's video in the big picture's place
if (!/\.os26-spin-strip img \{[^}]*animation: os26-turn [\d.]+s steps\(72\) infinite/.test(css)) bad.push("spin.css: the machine in the 360° capsule must turn by itself (os26-turn, 72 steps)");
if (!/turn\?\.addEventListener\("click", \(\) => open\("spin"\)\)/.test(js) || !/e\.stopPropagation\(\); open\("film"\); \}, true\)/.test(js) || !/dlg\.showModal\(\)/.test(js)) bad.push("spin.js: a tap on either capsule opens the popup (open(\"spin\"), open(\"film\") before the theme's own click)");
if (!/max-width: 750px\) \{[^@]*product-thumbnail-tabs-wrapper \{ display: none !important; \}[^@]*custom-hidden-mobile \{ display: flex !important;/.test(css)) bad.push("spin.css: phones show the two capsules too, in place of the theme's Image / Video tabs");
// three faults of the 12-22 review, each kept out by the shape of the code
if (js.split("cancelAnimationFrame(").length !== 2) bad.push("spin.js: stop a turn with halt() only; cancelAnimationFrame anywhere else leaves the lid button locked when the view is closed mid-turn");
if (!js.includes(".map(load))")) bad.push("spin.js swing(): load the lid-open, lid-closed and in-between pictures as sets of their own; in one count, lost open pictures go unnoticed");
if (!js.includes("const deg = k.slice(1) * 10")) bad.push("spin.js draw(): the angle read out must be that of the picture on show (k), not the one asked for (i)");
if (!/function still\(\) \{ halt\(\); vel = 0; drag = null; film\.pause\(\); \}/.test(js) || !/function show\(view\) \{\n +still\(\);/.test(js) || !/function rest\(\) \{\n +still\(\); small\(\);/.test(js)) bad.push("spin.js: still() comes first in show() and rest(): a drag kept while hidden makes the angle NaN, a video goes on unseen; and small() lets the capsule's video go on after the popup");
if ((js.match(/^ +handOver\(\);/gm) || []).length < 2) bad.push("spin.js: call handOver() before the lid button is hidden or disabled, or the keyboard is lost");
/* Every machine page has "360°" and the video side by side, as the XRF Gen2 page does (the user, 12-22: "360 度 和 视频 应该都要"). */
{
  const film = readFileSync("shopify-theme/snippets/os26-gallery-video.liquid", "utf8"), gallery = readFileSync("theme-patches/product-media-gallery.liquid", "utf8");
  const has = new Map([...film.matchAll(/when '([\w-]+)'\n +assign clip = '([0-9a-f]{32}\/\d+)'/g)].map((m) => [m[1], m[2]]));
  const OWN = ["xrf-gen2-desktop-laser-38w-70w-rf-metal-tube"]; // its product holds a video in the store
  const sold = [...readFileSync("src/shopify/pagetext.js", "utf8").matchAll(/"([\w-]+)": "(?:xrf-gen2|hydra-gen[12]|cobra|vertigo)"/g)].map((m) => m[1]);
  sold.push("cobra-galvo-fiber-laser-marking-machine"); // not in pagetext.js's list of machine families
  if (sold.length < 12) bad.push("check-spin: could not read the machine pages from src/shopify/pagetext.js");
  for (const h of new Set([...sold, ...[...liquid.matchAll(/when '([\w-]+)'/g)].map((m) => m[1])])) if (!OWN.includes(h) && !has.has(h)) bad.push(`${h} is a machine page without a video: add its clip to os26-gallery-video.liquid`);
  const said = (h) => (liquid.split(`when '${h}'`)[1] || "").split(/\n +(?:when|endcase)/)[0]; // what os26-spin.liquid says of a machine
  const NO_MODEL = ["onelaser-hydra-9-laser-engraving-machine", "onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube"]; // the first-generation Hydras go without 360° (the user, 12-22: "1代的Hydra不用做了")
  for (const h of sold) if (!NO_MODEL.includes(h) && !/assign spin_first = /.test(said(h))) bad.push(`${h} is a machine page without 360°: render its model (3d-models/README.md) and add it to os26-spin.liquid`);
  for (const h of NO_MODEL) if (!sold.includes(h) || /spin_first/.test(said(h))) bad.push(`check-spin NO_MODEL: ${h} has 360° now (or is no machine page any more), but the user wants none for the first-generation Hydras`);
  for (const h of sold) if (!/assign spin_name = '[^']+'/.test(said(h))) bad.push(`${h}: no spin_name in os26-spin.liquid, so its video would not open in the popup`);
  if (/<source media=/.test(film)) bad.push("os26-gallery-video.liquid: the capsule's video plays on phones too, no media on its source");
  const cobras = [...has].filter(([h]) => /^cobra-\d/.test(h)), rest = [...has].filter(([h]) => !/^cobra-\d/.test(h)).map(([, c]) => c);
  if (new Set(rest).size !== rest.length) bad.push("os26-gallery-video.liquid: two machines share one clip; each shows its own model first");
  if (cobras.length !== 3 || cobras.some(([h, c]) => c !== cobras[0][1] || rest.includes(c) || !film.split(`when '${h}'`)[1].split(/\n +(?:when|endcase)/)[0].includes("assign clip_talk = true"))) bad.push("os26-gallery-video.liquid: the three Cobra pages show the official film, the host with a Cobra 10 (the user, 12-22), with clip_talk");
  if (!/data-os26-talk="Cobra 10"/.test(film) || !/muted: !talk, loop: !talk/.test(readFileSync("src/shopify/spin.js", "utf8"))) bad.push("the Cobra pages' official film plays with its sound in the popup, and the heading says it shows the Cobra 10 (data-os26-talk, src/shopify/spin.js)");
  if (/file_img_url|file_url/.test(film)) bad.push("os26-gallery-video.liquid: Shopify's file filters do not know a video's cover (they print the grey no-image picture); write the cdn address");
  if ((gallery.match(/render 'os26-gallery-video'/g) || []).length !== 2 || !/if os26_clip != ''\n +assign custom_video_tab = true/.test(gallery)) bad.push("theme-patches/product-media-gallery.liquid lost the video of machines without one in the store");
  for (const m of gallery.matchAll(/<div [^>]*?onclick="show(?:Image|Video)Wrapper\(\)"/g)) if (!/role="button" tabindex="0" onkeydown=/.test(m[0])) bad.push("theme-patches/product-media-gallery.liquid: Image, Video and the video's capsule are plain boxes; without role, tabindex and onkeydown the keyboard cannot use them");
  // with one picture the small pictures go, the row with "360°" and the video stays (gpt-review 12-22, blocked): the real lines, run with one and with several pictures
  {
    const { Liquid } = await import("liquidjs"), lines = /\{%- liquid\n    assign os26_thumbs = false[\s\S]*?-%\}/.exec(gallery)?.[0];
    const row = gallery.slice(gallery.indexOf("{%- if os26_row -%}"), gallery.indexOf("{% if section.settings.cus_text_1"));
    if (!lines || !/^\{%- if os26_row -%\}\s*\{% if custom_video_tab %\}\s*<div class="product-thumbnail-has-video-wrapper">\s*\{% endif %\}\s*\{%- if os26_thumbs -%\}\s*<slider-component[\s\S]*<\/slider-component>\s*\{%- endif -%\}\s*\{% if custom_video_tab %\}/.test(row)) bad.push("theme-patches/product-media-gallery.liquid: only <slider-component> may depend on the number of pictures (os26_thumbs); the row with the two capsules needs os26_row");
    else for (const [n, video, thumbs, all, layout = "thumbnail_slider"] of [[1, true, "false", "true"], [5, true, "true", "true"], [1, false, "false", "false"], [5, false, "true", "true"], [5, true, "false", "true", "stacked"], [5, true, "false", "true", "columns"], [5, false, "false", "false", "stacked"]]) { // whatever the layout of the pictures
      const got = (await new Liquid().parseAndRender(`${lines}{{ os26_thumbs }},{{ os26_row }}`, { is_not_limited_to_single_item: true, media_count: n, custom_video_tab: video, section: { settings: { gallery_layout: layout, mobile_thumbnails: "hide" } } })).trim();
      if (got !== `${thumbs},${all}`) bad.push(`theme-patches/product-media-gallery.liquid: ${n} picture(s), video ${video}: small pictures and row are ${got}, expected ${thumbs},${all}`);
    }
  }
  if (!/max-width: 1199px\) \{\n[^}]*os26-spin-row \{ flex-wrap: wrap; \}/.test(css)) bad.push("spin.css: on tablets the small pictures need a line of their own, or only one shows beside the two capsules");
}
// a machine in two versions: the count, the arrows and the full-screen pictures go through the shown version's only
{ const pdp = readFileSync("src/shopify/pdp.js", "utf8"); if (!/const on = \(\) => thumbs\.filter\(\(b\) => shown\(b\.parentElement\)\)/.test(pdp) || /thumbs\[\(at|pad\(thumbs\.length\)/.test(pdp) || !/const list = shots\(\)\.filter\(shown\), i = list\.indexOf\(li\)/.test(pdp) || !/attributeFilter: \["data-os26-version"\]/.test(pdp)) bad.push("pdp.js: the gallery's count, arrows and full-screen pictures must leave out the hidden version's (shown)");
  if (!/const shown = \(li\) => li\.style\.display !== "none";/.test(pdp)) bad.push("pdp.js: shown() reads the inline style spin.js sets; the computed one is none for every picture but one on a desktop, and the enlarged view then holds a single picture");
  if (!/const shots = \(\) => /.test(pdp) || !/new MutationObserver\(dress\)\.observe\(gallery/.test(pdp)) bad.push("pdp.js: the pictures to enlarge must be asked anew at each tap (shots()): picking an option brings a picture that was not there at the start, and a tap on it opened nothing of ours"); }
// the version picked (gpt-review 12-24, blocked): never an empty picture area, no change to a picture that is not the page's own, a clip for each version
if (!/^ +seen\(\); if \(!start\) setTimeout\(seen, \d+\);/m.test(js)) bad.push("spin.js version(): after hiding the other version's pictures, seen() must bring one that may show, or the picture area stays white");
if (/querySelectorAll\(`img\[src\*="-\$/.test(js) || !/img\[src\*="\/os26-"\]\[src\*="-\$\{other\.key\}\.webp"\]/.test(js)) bad.push("spin.js version(): swap only the theme's own pictures (/os26-…); the cart's picture says which version was bought");
{
  const { Liquid } = await import("liquidjs"), src = readFileSync("shopify-theme/snippets/os26-gallery-video.liquid", "utf8").replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, "");
  for (const m of liquid.matchAll(/when '([\w-]+)'(?:(?!\n +when )[\s\S])*?assign spin_models = '([\w,]+)'/g)) {
    const seen = new Set();
    for (const v of m[2].split(",")) { const html = await new Liquid().parseAndRender(src, { product: { handle: m[1], selected_or_first_available_variant: { title: "" } }, place: "big", model: v }), clip = /<source src="([^"]+)"/.exec(html)?.[1]; if (!clip || seen.has(clip) || !html.toLowerCase().includes(` ${v}"`)) bad.push(`os26-gallery-video.liquid: ${m[1]} ${v} has no clip of its own, or not its name`); seen.add(clip); }
    if (seen.size < 2) bad.push(`os26-gallery-video.liquid: ${m[1]} needs a clip for each of ${m[2]}`);
  }
}
// seen() run on a stand-in of the theme's list: its rows carry "<section>-<number>", the button inside each picture a bare number (gpt-review 12-24, blocked: it took that one)
{
  const src = /const seen = \(\) => \{\n[\s\S]*?\n {6}\};/.exec(js)?.[0];
  const row = (n, hidden, on) => { const c = new Set(on ? ["is-active"] : []); return { dataset: { mediaId: `s-${n}` }, style: { display: hidden ? "none" : "" }, offsetLeft: n, classList: { contains: (x) => c.has(x), toggle: (x, y) => (y ? c.add(x) : c.delete(x)) } }; };
  for (const [what, rows, own, want, now = "m60", hero = 0] of [["the picture in view is the hidden version's", [row(1, true, true), row(2, true), row(3), row(4)], [], "s-3"], ["the same, and a later picture names this version", [row(1, true, true), row(3), row(4)], [4], "s-4"], ["this version has a picture of its own", [row(1, true, true), row(3), row(4), row(5)], [4, 5], "s-5", "m60", 5], ["its own picture is on its way (the theme fetches it)", [row(1, true, true), row(3), row(4)], [4], "still /x-m60-c33.webp M60", "m60", 7], ["the picture in view may stay", [row(1, true), row(2), row(3, false, true)], [2], "s-3"],
    ["no picture may show (gpt-review 12-24, blocked: an empty picture area)", [row(1, true, true)], [], "still /x-m60-c33.webp M60"], ["another version was picked meanwhile", [row(1, false, true), row(2)], [2], "s-1", "f30"]]) {
    const inside = { dataset: { mediaId: "1" }, style: { display: "" } }, thumbs = rows.map((r) => { const b = { current: r.classList.contains("is-active"), closest: () => ({ dataset: { target: r.dataset.mediaId } }), setAttribute() { b.current = true; }, removeAttribute() { b.current = false; } }; return b; });
    let still = null; const list = { children: rows, scrollTo() {}, append: (x) => { still = x; }, querySelector: () => still };
    const gallery = { dataset: { os26Version: now }, querySelector: (q) => (q === ".product__media-list" ? list : null), querySelectorAll: (q) => (q.includes("data-target") ? thumbs : [rows[0], inside, ...rows.slice(1)]) }, m = { key: "m60", name: "M60", first: "/x-m60-c00.webp", hero }, other = { key: "f30" };
    try { new Function("gallery", "models", "m", "items", "make", "id", "HERO", "MutationObserver", `${src}\nseen(); seen();`)(gallery, [other, m], m, (o) => (o === other ? rows.filter((r) => own.includes(r.offsetLeft)) : []), () => ({ firstChild: {}, dataset: {}, offsetLeft: 0, isConnected: true }), (p, i) => p + i, 33, class { observe() {} }); } catch (e) { bad.push(`spin.js seen(), ${what}: ${e.message}`); continue; }
    const on = still ? `still ${still.firstChild.src} ${still.firstChild.alt}` : rows.filter((r) => r.classList.contains("is-active")).map((r) => r.dataset.mediaId).join(), marked = thumbs.filter((b) => b.current).map((b) => b.closest().dataset.target).join();
    if (on !== want || marked !== (still ? "" : want)) bad.push(`spin.js seen(): ${what}: shows "${on}", small picture "${marked}", expected ${want}`);
  }
}
// os26-spin.liquid as the store draws it: what the script reads is whole for every machine, and "M60" is M60 however it is typed (gpt-review 12-24, blocked)
{
  const { Liquid } = await import("liquidjs"), engine = new Liquid(), src = liquid.replace(/\{% doc %\}[\s\S]*?\{% enddoc %\}/, "").replace(/\{%- render 'os26-gallery-video'[^%]*-%\}/g, "<video></video>");
  engine.registerFilter("asset_url", (x) => `/${x}`); engine.registerFilter("stylesheet_tag", () => "");
  const drawn = async (product) => { const html = await engine.parseAndRender(src, { product }), at = /id="os26-spin-data">([\s\S]*?)<\/script>/.exec(html)?.[1]; return at ? { ...JSON.parse(at), css: /<style>([\s\S]*?)<\/style>/.exec(html)?.[1] || "" } : null; };
  for (const h of new Set([...liquid.matchAll(/when '([\w-]+)'/g)].map((m) => m[1]))) try { if (!(await drawn({ handle: h, selected_or_first_available_variant: { title: "x" }, variants: [], media: [] }))) bad.push(`os26-spin.liquid: nothing for ${h}`); } catch (e) { bad.push(`os26-spin.liquid: the script cannot read what is written for ${h} (${e.message})`); }
  for (const how of [(x) => x, (x) => x.toLowerCase(), (x) => x.toUpperCase()]) for (const v of ["F30", "M60"]) {
    const titles = ["Cobra Galvo F30 - 30W Fiber", "Cobra Galvo M60 - 60W MOPA"].map(how), own = titles.find((x) => x.toUpperCase().includes(v)), other = v === "F30" ? 2 : 1;
    const d = await drawn({ handle: "cobra-galvo-fiber-laser-marking-machine", selected_or_first_available_variant: { title: own }, variants: titles.map((title, i) => ({ title, featured_media: { id: i + 1 } })), media: [{ id: 1, alt: how("Cobra Galvo F30, front") }, { id: 2, alt: how("Cobra Galvo M60, front") }, { id: 3, alt: "Both" }] });
    const m = d.models.find((x) => x.key === v.toLowerCase());
    if (m.hero !== 3 - other || d.drawn !== m.key || String(m.options) !== own || String(m.away) !== String(other) || !d.css.includes(`-${other}"]`) || d.css.includes(`-${3 - other}"]`)) bad.push(`os26-spin.liquid: with "${own}" picked: drawn ${d.drawn}, its options "${m.options}", put away ${m.away}`);
  }
}
// each version's own picture is put away for the others by its number, also when its text names no version (gpt-review 12-24, blocked)
{ const src = /const items = \(on\) => [^\n]+/.exec(js)?.[0] || "", got = (on, models) => new Function("models", "gallery", "on", `${src}\nreturn items(on);`)(models, { querySelectorAll: (q) => [/-(\d+)"\]/.exec(q)[1]] }, on).join(); const a = { away: [], hero: 1 }, b = { away: [9], hero: 2 }, c = { away: [], hero: 0 };
  if (got(a, [a, b]) !== "2" || got(b, [a, b]) !== "9,1" || got(a, [a, { ...b, hero: 1 }]) !== "" || got(a, [a, c]) !== "") bad.push("spin.js items(): the other versions' own pictures (hero) must be put away, a shared one must not"); }
if (!/while \(q\.length && img === set\)/.test(js)) bad.push("spin.js load(): the pictures still waiting for one version must not be asked for after another was picked");
if (!/\[\.\.\.mine\.querySelectorAll\("variant-selects input:checked/.test(js)) bad.push("spin.js picked(): read the choices of this product only (product-info), not of another one on the page");
if (bad.length) { console.error("360° view:\n  " + bad.slice(0, 20).join("\n  ")); process.exit(1); }
console.log(`360° view: ${sets.length} machine(s), ${machines.filter(([, o]) => o).length} with a lid or door opening, 5 languages`);
