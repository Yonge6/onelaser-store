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

/* 4. The drawn header (before the script arrives) is tightened by the same code. */
if (process.argv.includes("--theme")) {
  const file = "shopify-theme/snippets/os26-pre-header.liquid";
  const snippet = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (!snippet.includes(`const STEPS = ${STEPS};`) || !snippet.includes("if(bar)fitHeader(bar)})()</script>")) fails.push(`${file} must end with the fitHeader script (scripts/shopify-theme.mjs writes it from src/components/fitHeader.js). Run npm run theme.`);
}

if (fails.length) { console.error(`header fit: ${fails.length} problem(s)\n- ${fails.join("\n- ")}`); process.exit(1); }
console.log(`header fit: ${STEPS} steps, each with its look; the bar is measured on every drawing, window change and font arrival`);
