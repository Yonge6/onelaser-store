/* The header must fit its bar in every language and with a campaign's extra menu item. Screen-width rules cannot know
   how long the words are, so src/components/fitHeader.js measures the bar and tightens it step by step.
   Finding of 2026-12-13: in German, Spanish and French the account, cart and language buttons were pushed off the
   screen on desktop. This check keeps the pieces of that fix together. Run: node scripts/check-header-fit.mjs
   With --theme (after the theme build) it also checks that the drawn header carries the same code. */
import { existsSync, readFileSync } from "node:fs";
import { STEPS, fitHeader } from "../src/components/fitHeader.js";

const fails = [];
const css = readFileSync("src/styles.css", "utf8");
const chrome = readFileSync("src/components/Chrome.jsx", "utf8");

/* 1. fitHeader stops at the first step that fits, clears the mark when nothing is needed, and ends at the last step. */
const fakeBar = () => { const bar = { fit: null, tries: [] }; bar.setAttribute = (name, v) => { if (name === "data-fit") bar.fit = v; }; bar.removeAttribute = (name) => { if (name === "data-fit") bar.fit = null; }; return bar; };
for (let need = 0; need <= STEPS; need++) {
  const bar = fakeBar(); bar.fit = "3"; // a mark left from an earlier, longer language
  const got = fitHeader(bar, (b) => Number(b.fit || 0) >= need);
  if (got !== need || bar.fit !== (need ? String(need) : null)) fails.push(`fitHeader: a bar that fits from step ${need} on must end at step ${need} (got ${got}, data-fit ${bar.fit})`);
}
{ const bar = fakeBar(); const got = fitHeader(bar, () => false); if (got !== STEPS || bar.fit !== String(STEPS)) fails.push(`fitHeader: a bar that never fits must end at the last step (${STEPS}), where the menu words are in the menu button`); }

/* 2. Every step has a look in styles.css, and the last one moves the menu words into the menu button. */
for (let step = 1; step <= STEPS; step++) {
  const mark = step === 1 ? /\.site-header-bar\[data-fit\][^{]*\{/ : new RegExp(`\\.site-header-bar[^{]*\\[data-fit="${step}"\\][^{]*\\{`);
  if (!mark.test(css)) fails.push(`src/styles.css has no rule for step ${step} of fitHeader (${step === 1 ? ".site-header-bar[data-fit] …" : `.site-header-bar[data-fit="${step}"] …`}). Add the step's look, or lower STEPS in src/components/fitHeader.js.`);
}
if (new RegExp(`\\[data-fit="${STEPS + 1}"\\]`).test(css)) fails.push(`src/styles.css has a rule for step ${STEPS + 1}, but fitHeader stops at ${STEPS}. Raise STEPS in src/components/fitHeader.js.`);
const last = `.site-header-bar[data-fit="${STEPS}"]`;
if (!css.includes(`${last} .site-nav { display: none; }`) || !css.includes(`${last} .only-mobile { display: inline-grid !important; }`)) fails.push(`the last step (${last}) must hide .site-nav and show the menu button (.only-mobile): it is the step that always fits.`);

/* 3. The header measures itself: on every drawing, on a window size change and once the web font has arrived. */
if (!/<div className="site-header-bar" ref=\{barRef\}/.test(chrome)) fails.push("Chrome.jsx: the bar (.site-header-bar) must carry ref={barRef}, or fitHeader has nothing to measure.");
if (!/fitHeader\(bar\)/.test(chrome) || !/useLayoutEffect\(\(\) => \{ fit\(\); \}\);/.test(chrome)) fails.push("Chrome.jsx: fitHeader(bar) must run in a useLayoutEffect after every drawing (the words change with the language).");
if (!/addEventListener\("resize", again\)/.test(chrome) || !/document\.fonts\?\.ready\?\.then\(again\)/.test(chrome)) fails.push("Chrome.jsx: the bar must be measured again when the window changes size and when the web font has arrived.");
/* A button whose words can be hidden needs its name said another way. */
for (const cls of ["finder-pill", "store-btn"]) if (!new RegExp(`className="${cls}" aria-label=|className="${cls}" onClick=\\{openFinder\\} aria-label=`).test(chrome)) fails.push(`Chrome.jsx: the header's .${cls} loses its words when the bar is tight, so it needs an aria-label.`);

/* Phones of 320-359px: menu 30 + logo 109 + buttons 36 + 30 + 30 + 32 with the spacing below fit 320; with the usual spacing
   they need 357 and the booking button is cut off (12-24). */
{
  const at = css.lastIndexOf("@media (max-width: 359px) {\n  .site-header > .site-header-bar { padding: 0 10px; }"), part = at < 0 ? "" : css.slice(at, css.indexOf("\n}", at));
  for (const rule of [".brand img { height: 14px; }", ".site-actions { gap: 3px; }", ".site-actions > * { margin-left: 0; margin-right: 0; }", ".site-actions > .store-btn { margin-left: 9px; }", ":is(.icon-btn, .store-btn)::after { inset: -8px -1px; }"]) if (!part.includes(rule)) fails.push(`src/styles.css: the top bar of phones up to 359px wide must keep "${rule}" (last block for .site-header-bar), or the booking button is cut off at 320px`);
}

if (!/@media \(max-width: 860px\) \{ :is\([^)]*\) :is\(\.fx-quote, \.fx-call\) \{ height: auto;[^}]*white-space: normal;/.test(css)) fails.push("src/styles.css: the contact buttons (.fx-quote, .fx-call) must wrap on phones, or a longer language stretches the page (German at 320px: +19px)");

/* The menus keep to their own subject (the user, 12-22): no Accessories under Lasers, no knowledge base under Accessories or
   Materials (it is under Support and in the footer). */
{
  const site = readFileSync("src/data/site.js", "utf8"), menu = (label) => { const at = site.indexOf(`label: "${label}", to: "/collections/`); return at < 0 ? "" : site.slice(at, site.indexOf("\n  },", at)); };
  for (const [label, url, what] of [["Lasers", '"/collections/accessories"', "Accessories"], ["Accessories", '"/wiki"', "the knowledge base"], ["Materials", '"/wiki"', "the knowledge base"]]) {
    if (!menu(label)) fails.push(`src/data/site.js: the menu "${label}" was not found, so its links cannot be checked`);
    else if (menu(label).includes(url)) fails.push(`src/data/site.js: the menu "${label}" must not offer ${what} (${url}); take the link out of nav`);
  }
  if (!/title: "Knowledge Center", to: "\/wiki"/.test(site)) fails.push('src/data/site.js: the knowledge base must stay under Support ("Knowledge Center")');
}

/* "From $" stands on one line across the cards of a menu (the user, 12-22). */
if (!css.includes(".mega-tiles .mega-series-main strong { margin-top: auto;") || !/\.mega-series-main \{[^}]*flex-direction: column; flex: 1;/.test(css)) fails.push("src/styles.css: the price in a menu card must stand at the card's foot (.mega-tiles .mega-series-main strong { margin-top: auto }), or prices sit at different heights");
if (!css.includes(".mega-series:not(.mega-tiles) .mega-series-main { display: grid; grid-row: span 4; grid-template-rows: subgrid; }")) fails.push("src/styles.css: the cards of the Lasers menu must share their rows (subgrid), or a longer line in one card (German, French) pushes its price down");

if (!/\.mega-tiles \.mega-series-main strong \{[^}]*white-space: nowrap;/.test(css) || !css.includes("@media (max-width: 1400px) { .mega-tiles.n6 + .mega-more { width: 220px;")) fails.push("src/styles.css: a price in a menu card must not break in two (Spanish, a 1300px window): keep white-space: nowrap on it and the narrower .mega-more beside six cards up to 1400px");

/* The menu under the hand (12-22): it once changed to "Accessories" on the way from "Lasers" to its own right side, Escape
   closed nothing, a finger could not open a menu without leaving the page, and a screen reader was not told of the menus. */
for (const [ok, say] of [
  [!/onMouse(Enter|Leave)=\{\(\) => \{? ?setOpen\(|onMouse(Enter|Leave): \(\) => setOpen\(/.test(chrome) && /onMouseEnter: \(\) => aim\(n\.label, open \? \d{3} : \d+\)/.test(chrome), "a menu must open or change through aim() (after a short rest), never at once on mouse enter or leave"],
  [/className="mega" onMouseEnter=\{stay\}/.test(chrome), "reaching the open menu must call a pending change off (onMouseEnter={stay} on .mega)"],
  [/e\.key !== "Escape" \|\| dialogOpen\(\)/.test(chrome) && ["setOpen(null)", "setSearch(false)", "setMobile(false)", "setLangOpen(false)"].every((x) => (chrome.match(/const esc = [\s\S]*?\n    \};/) || [""])[0].includes(x)), "Escape must close the menu, the search, the phone menu and the language list"],
  [/e\.pointerType === "touch" && open !== n\.label/.test(chrome), "the first tap of a finger on a word with a menu must open the menu"],
  [/"aria-haspopup": "true", "aria-expanded": open === n\.label,\n  \}\);/.test(chrome), "every word with a menu must carry aria-haspopup and aria-expanded"],
  [/onBlur=\{\(e\) => \{ if \(open && e\.relatedTarget && !e\.currentTarget\.contains\(e\.relatedTarget\)\)/.test(chrome), "the menu must close when the keyboard leaves the header"],
  [!/\.lang-menu:(hover|focus-within)[^{]* ul/.test(css) && /closest\?\.\("\.lang-menu"\)/.test(chrome), "only langOpen may show the language list (no :hover or :focus-within in src/styles.css), or Escape cannot close it"],
]) if (!ok) fails.push(`src/components/Chrome.jsx: ${say}`);

/* 4. The drawn header (before the script arrives) is tightened by the same code. */
if (process.argv.includes("--theme")) {
  const file = "shopify-theme/snippets/os26-pre-header.liquid";
  const snippet = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (!snippet.includes(`const STEPS = ${STEPS};`) || !snippet.includes("if(bar)fitHeader(bar)})()</script>")) fails.push(`${file} must end with the fitHeader script (scripts/shopify-theme.mjs writes it from src/components/fitHeader.js). Run npm run theme.`);
}

if (fails.length) { console.error(`header fit: ${fails.length} problem(s)\n- ${fails.join("\n- ")}`); process.exit(1); }
console.log(`header fit: ${STEPS} steps, each with its look; the bar is measured on every drawing, window change and font arrival`);
