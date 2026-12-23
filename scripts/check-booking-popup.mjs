/* The booking app's own popup (#appointo-modal, on a product that books a paid time such as
   engineer-1-on-1-training-support) must look like the "Book a free call" popup (src/shopify/shop.css):
   - every calendar rule written for the free-call card (.cs-book-shop) is shared with the popup, written as
     ":is(.cs-book-shop, :where(#appointo-modal)) …", so a change to one is a change to both;
   - the popup has its card: 560px wide with rounded corners, the dark head with the product's name (the app's
     header is shown again in the popup), a visible "Back" button and a dark close cross;
   - a booked product's page (ACCESSORIES[handle].booked in src/data/supplies.js) has one button, as the live page:
     the app's own, made from ".appointo-custom-btn", drawn ahead of time for the same products
     (sections/os26-supply.liquid) and moved into the new page (Supply.jsx, BookButton); no add to cart or buy now;
     the app's floating orange tab is never shown;
   - the product page shows every picture the store has for the product (window.__OS26__.product.images), not only
     the bundled catalog's first one, and the training page keeps the live page's promises row and "Safe & Secure
     Checkout" (a page must not show less than the live one).
   Fix: write a new calendar rule with the shared selector; keep the card rules under "The same calendar in the app's
   own popup" in src/shopify/shop.css. */
import { DRAWER_MATERIALS } from "../src/data/site.js";
import { MATERIALS } from "../src/data/supplies.js";
import { readFileSync } from "node:fs";
import { ACCESSORIES } from "../src/data/supplies.js";

const css = readFileSync("src/shopify/shop.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const SHARED = ":is(.cs-book-shop, :where(#appointo-modal))";
const fails = [];
// the free-call calendar is drawn only through drawBookingCalendar (src/shopify/shop.js): called directly on a machine
// page, the booking app books that machine and the popup stays empty
for (const f of ["src/pages/Consult.jsx", "src/shopify/Popup.jsx", "src/shopify/entry.jsx"]) {
  if (/onRefreshAppointoWidget/.test(readFileSync(f, "utf8"))) fails.push(`${f} calls the booking app directly: use drawBookingCalendar() from src/shopify/shop.js, or the calendar stays empty on product pages`);
}
const rules = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].map((m) => m[1].trim());
for (const sel of rules) {
  if (!/\.cs-book-shop\b/.test(sel) || !/appointo|vanilla-calendar/.test(sel)) continue;
  for (const one of sel.split(/,(?![^()]*\))/).map((s) => s.trim())) {
    if (one.startsWith(".cs-book-shop")) fails.push(`"${one}" is for the free-call card only: write it as "${SHARED} …" so the training popup looks the same`);
  }
}
const need = [
  [/#appointo-body-calendar\[style\*="display: flex"\] \{ display: grid !important; \}/, "the one-column calendar when the popup is opened again: the app writes display: flex on it (#appointo-body-calendar[style*=\"display: flex\"])"],
  [/#appointo-modal #appointo-modal-content \{[^}]*width: min\(calc\(100% - 48px\), 560px\)[^}]*border-radius: 22px/, "the popup card: 560px wide, rounded 22px (#appointo-modal #appointo-modal-content)"],
  [/#appointo-modal #appointo-body-calendar \.appointo-left-header \{ display: block !important;[^}]*background: #111113/, "the dark head with the product's name (#appointo-modal … .appointo-left-header)"],
  [/#appointo-modal #appointo-body-custom > \.appointo-left \{[^}]*background: #111113/, "the dark head on the details step (#appointo-modal #appointo-body-custom > .appointo-left)"],
  [/\.appointo-footer \.appointo-footer-back \{[^}]*background: #f0f0f3/, "a visible Back button (.appointo-footer .appointo-footer-back)"],
  [/#appointo-modal \.appointo-close::before/, "the dark close cross (#appointo-modal .appointo-close::before / ::after)"],
];
for (const [re, what] of need) if (!re.test(css)) fails.push(`src/shopify/shop.css lost ${what}`);
if (/#appointo-modal #appointo-modal-content \{[^}]*translate\(-50%/.test(css)) fails.push("the popup card is centred with a transform: its opening animation (lead-in) moves it off centre. Centre it with inset: 0; margin: auto");
const booked = Object.keys(ACCESSORIES).filter((h) => ACCESSORIES[h].booked).sort();
const liquid = readFileSync("shopify-theme/sections/os26-supply.liquid", "utf8");
const inLiquid = [...liquid.matchAll(/product\.handle == '([^']+)'[^%]*%\}\{%-? assign op_booked = true/g)].map((m) => m[1]).sort();
if (JSON.stringify(booked) !== JSON.stringify(inLiquid)) fails.push(`booked products differ: src/data/supplies.js has ${booked.join(", ") || "none"}, sections/os26-supply.liquid has ${inLiquid.join(", ") || "none"}. Keep both lists the same`);
if (!/data-os26-keep="booking-btn"><div class="appointo-custom-btn buy-now"/.test(liquid)) fails.push('sections/os26-supply.liquid: a booked product must be drawn with <div ... data-os26-keep="booking-btn"><div class="appointo-custom-btn buy-now" ...> in place of the add-to-cart form');
if (!/images: \[\{%-? for im in product\.images/.test(liquid)) fails.push("sections/os26-supply.liquid no longer gives the page every product picture (window.__OS26__.product.images)");
const supply = readFileSync("src/pages/Supply.jsx", "utf8");
if (!supply.includes('takePart("booking-btn")')) fails.push('src/pages/Supply.jsx (BookButton) must move the drawn booking button in with takePart("booking-btn"): drawn again, the app would not wire it');
if (!/const button = a\.booked \?/.test(supply)) fails.push("src/pages/Supply.jsx: a booked product's button (and bottom bar) must be the booking button only (const button = a.booked ? …)");
if (!/own\(\)\.images/.test(supply)) fails.push("src/pages/Supply.jsx must show the store's pictures (own().images), not only the catalog's");
if (!/\.su-book > :is\(#appointo-btn, \.appointo-custom-btn\) \{ display: flex !important;[^}]*line-height: 54px/.test(css)) fails.push("src/shopify/shop.css: the booking button must force display: flex !important and line-height: 54px (the app writes style=\"display: block\" on it, which left the label stuck to the top)");
if (!/html\.os26 #appointo-btn\.appointo-check-avail \{ display: none !important; \}/.test(css)) fails.push("src/shopify/shop.css must hide the app's floating tab (html.os26 #appointo-btn.appointo-check-avail { display: none !important; })");
/* A booked product never reaches the cart without a booked time: both carts' one "add" (the store's, which the old
   theme's drawer uses too, and the preview's) send it to its page instead; the drawer's suggestions offer "Book", a
   link, instead of a one-tap add; "#book" opens the calendar there. (GPT review, 2026-12-14: the drawer and the home
   popup added the training with no time.) */
const read = (f) => readFileSync(f, "utf8");
if (!/export const isBooked = \(handle\) => !!ACCESSORIES\[handle\]\?\.booked;/.test(read("src/data/supplies.js"))) fails.push("src/data/supplies.js must export isBooked(handle) from ACCESSORIES[handle].booked");
if (!/async function add\(handle, variantId, qty = 1, more = false\) \{\n  if \(isBooked\(handle\)\) \{ window\.location\.assign\(bookingUrl\(handle\)\); return null; \}/.test(read("src/shopify/cart.js"))) fails.push("src/shopify/cart.js: add() must start with: if (isBooked(handle)) { window.location.assign(bookingUrl(handle)); return null; }  (a booked product is bought only through its booking)");
if (!/const add = \(handle, variantId, qty = 1, more = false\) => \{\n      if \(isBooked\(handle\)\)/.test(read("src/cart.jsx"))) fails.push("src/cart.jsx: the preview cart's add() must start with an isBooked(handle) check that goes to the product page");
const drawerSrc = read("scripts/cart-drawer-snippets.mjs");
if (!/assign os26_booked = ',\$\{BOOKED\.join\(","\)\},'/.test(drawerSrc) || !/\{%- if os26_booked contains os26_key -%\}\s*<a class="os26-cd-add os26-cd-book" href="\{\{ p\.url \}\}#book">/.test(drawerSrc)) fails.push('scripts/cart-drawer-snippets.mjs: a booked product in "Pairs well with" must be a "Book" link to {{ p.url }}#book, not the one-tap add button');
// the materials' rows (os26-cd-sheet) have a button of their own: sheets, never something booked
if (Object.values(DRAWER_MATERIALS).flat().some((h) => !MATERIALS[h])) fails.push("src/data/site.js: DRAWER_MATERIALS may name materials only (MATERIALS in src/data/supplies.js), or a booked product could go into the cart without a time");
if ((drawerSrc.replace(/<li class="[^"]*os26-cd-sheet[^]*?<\/li>/, "").match(/data-os26-pair=/g) || []).length !== 1) fails.push("scripts/cart-drawer-snippets.mjs: the one-tap add button (data-os26-pair) must appear once, in the not-booked branch");
if (!/window\.location\.hash === "#book"/.test(supply)) fails.push('src/pages/Supply.jsx (BookButton) must open the calendar when the page is reached with "#book"');
if (!/isBooked\(product\.handle\) \? <><Icon name="calendar"/.test(read("src/components/ui.jsx"))) fails.push('src/components/ui.jsx: AddButton must say "Schedule Your Time" for a booked product (it leads to the booking, not into the cart)');

const training = ACCESSORIES["engineer-1-on-1-training-support"] || {};
/* The training's length is not stated anywhere in our copy (the user, 2026-12-14: "不用写时长"; the booking app and the
   product said different lengths). Any interface sentence about the technician / engineer / 1-on-1 training that names
   hours or minutes fails, in every page and data file and in each language's translation of it. */
const LENGTH = /\b(\d+|one|an?|half)[- ](hours?|minutes?|mins?)\b|\bDuration\b/i;
const ABOUT = /technician|engineer|1-on-1|one-on-one|training/i;
const literals = (text) => [...text.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1]);
const copyFiles = ["src/pages/Home.jsx", "src/pages/Cart.jsx", "src/pages/Settings.jsx", "src/pages/Supply.jsx", "src/components/Assistant.jsx", "src/data/supplies.js", "src/data/site.js"];
for (const f of copyFiles) for (const str of literals(read(f))) if (ABOUT.test(str) && LENGTH.test(str)) fails.push(`${f}: the training's length must not be stated: "${str.slice(0, 90)}"`);
if ((training.specs || []).some(([k]) => /duration|length|time/i.test(k))) fails.push("src/data/supplies.js: the training's specs must not list a duration");
const LOCAL_LENGTH = /小时|分钟|時間|分間|\bhoras?\b|\bheures?\b|\bStunden?\b|\bminut/i;
for (const lang of ["zh", "es", "fr", "de", "ja"]) for (const file of [`src/locales/${lang}.js`, `src/locales/laser-settings/${lang}.js`]) {
  for (const line of read(file).split("\n")) {
    const m = line.match(/^  ("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*"),?$/);
    if (!m) continue;
    const [en, out] = [JSON.parse(m[1]), JSON.parse(m[2])];
    if (ABOUT.test(en) && /technician|engineer|1-on-1|training/i.test(en) && /video|session|live/i.test(en) && LOCAL_LENGTH.test(out)) fails.push(`${file}: the training's length must not be stated: "${en.slice(0, 70)}"`);
  }
}

/* What the live training page shows besides the button (read 2026-12-14): the row of six promises under it and
   "Safe & Secure Checkout". A new page must not show less than the live one. */
if ((training.trust || []).length < 6 || !training.secure) fails.push('src/data/supplies.js: the training product lost what its live page shows under the button (trust: the six promises with the store\'s icons; secure: "Safe & Secure Checkout")');
if (!/a\.trust && <ul className="su-trust">/.test(supply) || !/<Pay \/>\}?\s*\{a\.trust/.test(supply) || !supply.includes('t("Safe & secure checkout")')) fails.push("src/pages/Supply.jsx no longer draws the product's promises (su-trust) or the secure-checkout line");
/* On the old theme's pages (product pages) our popups sit in places whose reset ("all: revert", outranking class rules)
   would also undo the booking app's own calendar styles: no grid, past days not greyed, time slots as plain text, unlike
   the home page (the user, 12-18). The calendar stays out of the reset in all three of its parts. */
{
  const scope = read("scripts/scope-chrome-css.mjs");
  const reset = scope.slice(scope.indexOf("const RESET"), scope.indexOf("`;", scope.indexOf("const RESET")));
  if (!/export const BOOKING = "\.appointo-modal-content";/.test(scope) || (reset.match(/\$\{BOOKING\} \*/g) || []).length < 3)
    fails.push('scripts/scope-chrome-css.mjs: the reset must leave the booking calendar (BOOKING = ".appointo-modal-content") alone, in the element rule and both ::before / ::after rules, or the calendar loses its own styles on product pages');
}
if (fails.length) { console.error(`\n[booking popup] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-booking-popup.mjs)`); process.exit(1); }
console.log(`booking popup: ${rules.filter((s) => s.includes(SHARED)).length} calendar rules shared with the free-call card, card rules in place; ${booked.length} booked product(s): one booking button, every other add leads to the booking, every store picture shown`);
