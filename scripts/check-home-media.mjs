// Fails the build when the home banner or a machine card plays something other than our own clip in the store's Files.
// The team asked for banner clips that show the machine, the machine at work and what it makes, and card clips that show
// only the machine: cut from OneLaser's own footage, never another creator's video, never a YouTube player (it always shows
// its own pause button, notices and title). So every hero slide and every card clip must:
//  - have no `youtube` field;
//  - play a file uploaded to the store's Files (https://cdn.shopify.com/videos/c/o/v/…mp4, the os26-hero-* / os26-card-*
//    uploads), and a hero slide also its phone copy (`videoSmall`, Shopify's …/videos/c/vp/<same id>/… rendition), or
//    an upright cut of its own made for phones (`videoPhone`, also in Files);
//  - a hero slide stays as long as its clip (`ms`), so the finished pieces at the end of the clip are seen.
//  - a card clip fills the whole card (upright 3:4 file, no `band` or other layout switch), as the team asked;
//  - each card has its own clip, of the model it sells: no two cards share one (Hydra 7 and Hydra 16 are different machines).
// Fix: cut the clip from OneLaser's footage, upload it to Files and put its address in heroSlides / CLIPS (src/data/site.js).
// Also: every video the team sent (homeVideos in site.js) is on the home page, in the owners' band (ownerVideos), the
// video wall (wallMoreFilms) or the brand / TV / news / show films written in Home.jsx. Fix: add a missing one to wallMoreFilms.
import fs from "fs";
import { build } from "esbuild";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "node_modules", ".os26-check", "home-media.mjs"); // inside the project, so "react" resolves
await build({
  stdin: { contents: 'export { buildQuality, COMPARE_EXTRA, homeTabs, heroSlides, cardVideo, homeVideos, ownerVideos, wallMoreFilms } from "./src/data/site.js"; export { SHOP_PROMO } from "./src/shopify/shop.js";', resolveDir: root, loader: "js" },
  bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".js": "jsx", ".json": "json" },
  external: ["react", "react-dom"], define: { "import.meta.env.BASE_URL": '"/"' },
});
const { buildQuality, COMPARE_EXTRA, homeTabs, heroSlides, cardVideo, homeVideos, ownerVideos, wallMoreFilms, SHOP_PROMO } = await import(pathToFileURL(out).href);

const OWN = /^https:\/\/cdn\.shopify\.com\/videos\/c\/o\/v\/([0-9a-f]{32})\.mp4$/;
const bad = [];
for (const s of [SHOP_PROMO.slide, ...heroSlides]) { // the campaign slide leads the banner inside the store
  const name = `hero "${s.eyebrow}"`;
  if ("youtube" in s) bad.push(`${name}: has a YouTube clip`);
  // every banner slide plays a clip, the campaign's too (the user, 12-10: a picture alone is not enough); `image` is only
  // the still shown until the clip plays
  if (!s.video) { bad.push(`${name}: no clip; every banner slide needs \`video\` (its picture goes in \`image\`, shown until the clip plays)`); continue; }
  const own = OWN.exec(s.video || "");
  if (!own) { bad.push(`${name}: video is not one of our uploads in Files (${s.video})`); continue; }
  // phones play either the store's small copy of the same file, or a cut of its own made for the upright phone frame
  if (s.videoPhone) { if (!OWN.test(s.videoPhone)) bad.push(`${name}: videoPhone is not one of our uploads in Files (${s.videoPhone})`); }
  else if (!String(s.videoSmall || "").startsWith(`https://cdn.shopify.com/videos/c/vp/${own[1]}/`)) bad.push(`${name}: videoSmall is not the phone copy of the same file`);
  // the clip ends on what the machine makes: the slide must stay for the whole clip, not the default 10 s
  if (!(s.ms >= 15000)) bad.push(`${name}: ms (how long the slide stays) must be the clip's length, 15000 or more`);
}
for (const [handle, c] of Object.entries(cardVideo)) {
  if ("youtube" in c) bad.push(`card ${handle}: has a YouTube clip`);
  if (!OWN.test(c.src || "")) bad.push(`card ${handle}: clip is not one of our uploads in Files (${c.src})`);
  // the team asked for the clip to fill the whole card: an upright clip, no band or other layout switch
  for (const k of Object.keys(c)) if (!["src", "start", "end", "rate", "pos"].includes(k)) bad.push(`card ${handle}: "${k}" is not allowed, a card clip fills the whole card (cut it upright, 3:4)`);
}
// "Built to last" is about XRF and Hydra, the core machines (the user, 12-22); its subtitle and the owners band's stay on one line on a computer in every language, their labels brand red.
{
  const words = JSON.stringify(buildQuality), css = fs.readFileSync("src/styles.css", "utf8"), page = fs.readFileSync("src/pages/Home.jsx", "utf8");
  if (/Cobra|VertiGo/i.test(words)) bad.push("buildQuality (src/data/site.js): only XRF and Hydra are named in this block");
  for (const c of ["ibq-sub", "iown-sub"]) {
    if (new RegExp(`\\.${c} \\{[^}]*max-width`).test(css)) bad.push(`.${c} (src/styles.css): no max-width, it stays on one line on a computer`);
    const en = new RegExp(`className="${c}">\\{t\\("([^"]+)"\\)`).exec(page)?.[1];
    if (!en) { bad.push(`.${c}: not found in src/pages/Home.jsx`); continue; }
    for (const l of ["en", "zh", "ja", "es", "fr", "de"]) {
      const said = l === "en" ? en : (await import(pathToFileURL(`src/locales/${l}.js`).href)).default?.[en], most = /zh|ja/.test(l) ? 56 : 112;
      if (!said) bad.push(`.${c}: no ${l} text`); else if (said.length > most) bad.push(`.${c} in ${l} has ${said.length} characters, more than ${most} do not fit on one line: ${said}`);
    }
  }
  if (/\.(?:iown|ibook)[^{},]*\.ist-kicker[^{]*\{[^}]*color/.test(css)) bad.push("src/styles.css: the small labels are brand red everywhere (.ist-kicker), no colour of their own in the dark bands");
  if (!/\.ibq-h span \{ color: var\(--accent-ink\)/.test(css)) bad.push("src/styles.css: the second line of \"Built to last\" is blue (--accent-ink)");
}
// A card's clip shows the very model the card sells; a machine only the store knows (COMPARE_EXTRA) needs its card's front picture and store data too.
{
  const lib = fs.readFileSync(path.join(root, "src/lib.js"), "utf8"), data = fs.readFileSync(path.join(root, "shopify-theme/snippets/os26-data.liquid"), "utf8");
  const known = new Set(JSON.parse(fs.readFileSync(path.join(root, "src/data/catalog.json"), "utf8")).products.map((p) => p.handle));
  for (const h of new Set(homeTabs.flatMap((x) => x.picks || []))) {
    if (!cardVideo[h]) bad.push(`card ${h}: no clip in cardVideo (src/data/site.js)`);
    if (known.has(h)) continue;
    if (!COMPARE_EXTRA[h]) bad.push(`card ${h}: not in the catalog; give it a short name in COMPARE_EXTRA (src/data/site.js)`);
    if (!lib.includes(`"${h}": "`)) bad.push(`card ${h}: not in the catalog; give it a front picture in MODEL_FRONT (src/lib.js)`);
    if (!data.includes(`os26_page == 'home' -%}{%- assign os26_p = all_products['${h}']`)) bad.push(`card ${h}: not in the catalog; hand its price over on the home page (shopify-theme/snippets/os26-data.liquid), or the card never shows`);
  }
}
// The cards turn by themselves while they are on screen and stop where they are under the pointer (the user, 12-22).
{
  const home = fs.readFileSync(path.join(root, "src/components/cardClip.jsx"), "utf8"), hook = home.slice(home.indexOf("function useCardClip"));
  /* every machine comparison turns its machines too (the user, 12-23: "所有机器对比 都用旋转的") */
  const cmp = fs.readFileSync(path.join(root, "src/components/CompareMachines.jsx"), "utf8");
  if ((cmp.match(/<Turning key=\{m\.handle\}/g) || []).length !== 2 || (cmp.match(/<HeadPicture /g) || []).length !== 1 || !/useCardClip\(dark \? null : cardVideo\[m\.handle\]\)/.test(cmp)) bad.push("CompareMachines.jsx: every machine shown goes through <Turning key={m.handle}>, which plays its cardVideo clip; no bare <HeadPicture>");
  if (!/if \(seen && !held\) \{[^}]*v\.play\(\)/.test(hook) || !/else v\.pause\(\);/.test(hook)) bad.push("cardClip.jsx useCardClip: a card on screen plays by itself, and only pauses (no jump to the start) under the pointer");
  if (!/const \[held, hold\] = useHeld\(\)/.test(hook) || !/e\.pointerType === "mouse"/.test(fs.readFileSync(path.join(root, "src/lib.js"), "utf8"))) bad.push("cardClip.jsx useCardClip: only a mouse may stop a card; a finger that touched it would leave it stopped");
  if (!/!NO_MOTION &&[^;]*saveData/.test(home)) bad.push("cardClip.jsx mayTurn: visitors who asked for less motion or less data keep the still picture");
}
if (!/\.ih-card-clip \{[^}]*object-fit: contain;/.test(fs.readFileSync(path.join(root, "src/styles.css"), "utf8"))) bad.push("styles.css .ih-card-clip: object-fit contain, a card taller than 3:4 (phones) must not cut the machine");
const seen = new Map();
for (const [handle, c] of Object.entries(cardVideo)) {
  if (seen.has(c.src)) bad.push(`cards ${seen.get(c.src)} and ${handle} play the same clip: each card shows its own model, cut one from that model's photos`);
  else seen.set(c.src, handle);
}
const homeSrc = fs.readFileSync(path.join(root, "src/pages/Home.jsx"), "utf8");
const shown = new Set([...ownerVideos.map((v) => v.id), ...wallMoreFilms.map(([id]) => id)]);
for (const g of homeVideos) for (const [id, title] of g.items)
  if (!shown.has(id) && !homeSrc.includes(`"${id}"`)) bad.push(`video ${id} ("${title}") from the team's list is not on the home page: add it to wallMoreFilms`);
// The Christmas slide's picture and clip stand at the bottom of the frame: from 1440 px wide the banner keeps its 620 px
// height, so "cover" would enlarge them with the window and cut the machines off. They must be shown whole there.
{
  const css = fs.readFileSync("src/shopify/shop.css", "utf8");
  const wide = (css.match(/@media \(min-width: 1440px\) \{[^}]*\.ih-slide\.os26-xmas[^}]*\}/) || [""])[0];
  const mid = (css.match(/@media \(min-width: 861px\) and \(max-width: 1439px\) \{[^}]*\.ih-slide\.os26-xmas[^}]*\}/) || [""])[0];
  if (!/inset:\s*auto 0 0 0/.test(mid)) bad.push("src/shopify/shop.css: at 861-1439 px the Christmas slide must stand on the banner's bottom edge (inset: auto 0 0 0), or a black strip shows under the floor");
  if (!/object-fit:\s*contain/.test(wide)) bad.push("src/shopify/shop.css: from 1440 px the Christmas slide (.ih-slide.os26-xmas > video, > picture > img) must use object-fit: contain, or a wide window cuts the machines off at the bottom");
}
// The banner keeps playing while the mouse rests on it or a finger touches it (the team asked): nothing in Hero() pauses it.
{
  const home = fs.readFileSync("src/pages/Home.jsx", "utf8");
  const tag = (home.match(/<section[^>]*className="ih-hero"[^>]*>/) || [""])[0];
  if (!tag) bad.push("src/pages/Home.jsx: the banner <section className=\"ih-hero\"> was not found; update this check");
  const hero = (home.match(/function Hero\(\)[\s\S]*?\n}\n/) || [""])[0];
  if (/setPaused|\[paused\b|run=\{[^}]*paused/.test(hero)) bad.push("src/pages/Home.jsx: the banner (function Hero) pauses again (setPaused / paused); the clip and slides keep running under the mouse and under a finger");
  if (/onMouse(Enter|Over|Leave|Out)|onPointer(Enter|Over|Leave|Out)/.test(tag)) bad.push("src/pages/Home.jsx: the banner pauses on mouse hover; remove onMouseEnter/onMouseLeave from <section className=\"ih-hero\"> (the clip keeps playing while the mouse is on it)");
}
// The machine stills share one size (the user, 12-13: one size for all, the machine never oversized on a wide screen):
// every machine slide has a 1536x640 strip `image` (hero-still-*.webp, drawn by styles.css .ih-band at the banner's height,
// never enlarged with the window), a 1200x667 `imageTablet` (600-860px; the user, 12-13: tablets too) and a 750x938 upright
// `imagePhone`; the old per-slide fixes (`imageMid`, `stillPos`) are gone.
// Fix: cut both from one ChatGPT generation (scratchpad crop_banner.py) and name them hero-still-<model>(-phone).webp.
{
  const webpSize = (file) => { // width and height from a WebP header (VP8, VP8L or VP8X)
    const b = fs.readFileSync(file); const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (kind === "VP8L") { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
    if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    return [0, 0];
  };
  const want = (name, field, w, h, re) => {
    if (!re.test(name || "")) return bad.push(`hero: \`${field}\` "${name}" must be named ${re.source.replace(/\\/g, "")}`);
    const f = path.join(root, "public/assets", name);
    if (!fs.existsSync(f)) return bad.push(`hero: ${field} public/assets/${name} is missing`);
    const [fw, fh] = webpSize(f);
    if (fw !== w || fh !== h) bad.push(`hero: public/assets/${name} is ${fw}x${fh}; every banner still's ${field} is ${w}x${h} (one size for all)`);
  };
  for (const s of heroSlides.filter((x) => x !== SHOP_PROMO.slide)) { // the campaign slide keeps its own picture size
    for (const k of ["imageMid", "stillPos"]) if (k in s) bad.push(`hero "${s.eyebrow}": \`${k}\` is not used any more; the stills share one size (1536x640 strip + 1200x667 tablet + 750x938 phone)`);
    want(s.image, "image", 1536, 640, /^hero-still-[a-z0-9-]+\.webp$/);
    want(s.imagePhone, "imagePhone", 750, 938, /^hero-still-[a-z0-9-]+-phone\.webp$/);
    want(s.imageTablet, "imageTablet", 1200, 667, /^hero-still-[a-z0-9-]+-tablet\.webp$/);
  }
  const css = fs.readFileSync(path.join(root, "src/styles.css"), "utf8");
  if (!/img\.ih-band\s*\{[^}]*width:\s*auto[^}]*left:\s*max\(calc\(100% - 1488px\)/.test(css)) bad.push("src/styles.css: .ih-band must keep the strip at its own shape (width: auto, left: max(calc(100% - 1488px), …)) so a wide screen never enlarges the machine");
  const TAB = "(min-width: 600px) and (max-width: 860px)";
  const tabAt = homeSrc.indexOf("{s.imageTablet && <source media={TABLET}"), phoneAt = homeSrc.indexOf('<source media="(max-width: 860px)" srcSet={pic(s.imagePhone)}');
  if (!homeSrc.includes(`const TABLET = "${TAB}"`)) bad.push(`src/pages/Home.jsx: keep \`const TABLET = "${TAB}"\` (the tablet picture and poster use it)`);
  if (tabAt < 0 || phoneAt < 0 || tabAt > phoneAt) bad.push("src/pages/Home.jsx: the banner picture must list the `imageTablet` source (media={TABLET}) before the phone source, or tablets pick the phone still");
  if (!/posterMid=\{s\.imageTablet && pic\(s\.imageTablet\)\}/.test(homeSrc)) bad.push("src/pages/Home.jsx: HeroVideo needs posterMid={s.imageTablet && pic(s.imageTablet)} so tablets don't flash the phone still");
  if (!css.includes(`@media ${TAB} {\n  .ih-slide > picture > img.ih-band { object-position: 50% 50%; }`)) bad.push(`src/styles.css: centre the tablet still only inside @media ${TAB}; narrower screens get the phone still, bottom-aligned`);
  if (!/const BAND = \/\^hero-still-/.test(homeSrc) || !/className=\{BAND\.test\(s\.image\) \? "ih-band"/.test(homeSrc)) bad.push("src/pages/Home.jsx: the banner stills must carry className \"ih-band\" (BAND test on s.image)");
}
/* What moves by itself (gpt-review 12-22, blocked): isIntersecting is already true for a sliver, so "half of it on screen" needs the ratio too; and the
   mouse leaving must not let go of what the keyboard holds: useHeld (src/lib.js) keeps the two apart. */
for (const dir of ["src/pages", "src/components", "src/shopify"]) for (const f of fs.readdirSync(path.join(root, dir)).filter((x) => /\.jsx?$/.test(x))) {
  const code = fs.readFileSync(path.join(root, dir, f), "utf8");
  for (const part of code.split("new IntersectionObserver").slice(1)) { const end = /threshold: ?\[?[^\n}]*/.exec(part.slice(0, 700))?.[0]; if (end && /0?\.(?:[2-9]|1\d)/.test(end) && !part.slice(0, 700).includes("intersectionRatio")) bad.push(`${dir}/${f}: an observer with a threshold must read intersectionRatio as well (${end})`); }
  if (/on(?:Mouse|Pointer)Leave[^\n]{0,60}set(?:Hold|Held)\(false\)/.test(code)) bad.push(`${dir}/${f}: use useHeld() from src/lib.js for what stops under the mouse or the keyboard`);
}
if (bad.length) { console.error("[home media] Banner and card clips must be our own uploads, and every video the team sent is on the home page:\n  " + bad.join("\n  ")); process.exit(1); }
console.log(`home media: ${heroSlides.length} banner slides and ${Object.keys(cardVideo).length} cards play our own clips.`);
