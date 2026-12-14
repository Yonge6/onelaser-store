/* The booking app's own popup (#appointo-modal, on a product that books a paid time such as
   engineer-1-on-1-training-support) must look like the "Book a free call" popup (src/shopify/shop.css):
   - every calendar rule written for the free-call card (.cs-book-shop) is shared with the popup, written as
     ":is(.cs-book-shop, :where(#appointo-modal)) …", so a change to one is a change to both;
   - the popup has its card: 560px wide with rounded corners, the dark head with the product's name (the app's
     header is shown again in the popup), a visible "Back" button and a dark close cross.
   Fix: write a new calendar rule with the shared selector; keep the card rules under "The same calendar in the app's
   own popup" in src/shopify/shop.css. */
import { readFileSync } from "node:fs";

const css = readFileSync("src/shopify/shop.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const SHARED = ":is(.cs-book-shop, :where(#appointo-modal))";
const fails = [];
const rules = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].map((m) => m[1].trim());
for (const sel of rules) {
  if (!/\.cs-book-shop\b/.test(sel) || !/appointo|vanilla-calendar/.test(sel)) continue;
  for (const one of sel.split(/,(?![^()]*\))/).map((s) => s.trim())) {
    if (one.startsWith(".cs-book-shop")) fails.push(`"${one}" is for the free-call card only: write it as "${SHARED} …" so the training popup looks the same`);
  }
}
const need = [
  [/#appointo-modal #appointo-modal-content \{[^}]*width: min\(calc\(100% - 48px\), 560px\)[^}]*border-radius: 22px/, "the popup card: 560px wide, rounded 22px (#appointo-modal #appointo-modal-content)"],
  [/#appointo-modal #appointo-body-calendar \.appointo-left-header \{ display: block !important;[^}]*background: #111113/, "the dark head with the product's name (#appointo-modal … .appointo-left-header)"],
  [/#appointo-modal #appointo-body-custom > \.appointo-left \{[^}]*background: #111113/, "the dark head on the details step (#appointo-modal #appointo-body-custom > .appointo-left)"],
  [/\.appointo-footer \.appointo-footer-back \{[^}]*background: #f0f0f3/, "a visible Back button (.appointo-footer .appointo-footer-back)"],
  [/#appointo-modal \.appointo-close::before/, "the dark close cross (#appointo-modal .appointo-close::before / ::after)"],
];
for (const [re, what] of need) if (!re.test(css)) fails.push(`src/shopify/shop.css lost ${what}`);
if (/#appointo-modal #appointo-modal-content \{[^}]*translate\(-50%/.test(css)) fails.push("the popup card is centred with a transform: its opening animation (lead-in) moves it off centre. Centre it with inset: 0; margin: auto");
if (fails.length) { console.error(`\n[booking popup] ${fails.length} problem(s):\n  ${fails.join("\n  ")}\n(see the notes at the top of scripts/check-booking-popup.mjs)`); process.exit(1); }
console.log(`booking popup: ${rules.filter((s) => s.includes(SHARED)).length} calendar rules shared with the free-call card, card rules in place`);
