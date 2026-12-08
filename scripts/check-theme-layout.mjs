/* The redesign's own layout (shopify-theme/layout/os26.liquid) replaces layout/theme.liquid on the pages that use it.
   Anything theme.liquid loads for the whole store (tracking, app hooks, the free-gift cart script, chat position…)
   must therefore be in os26.liquid too, or be listed below as left out on purpose, with the reason.
   LIVE is what the live theme's layout/theme.liquid loads (read from the store on 2026-12-08). When theme.liquid
   changes, add the new item to LIVE; this check then fails until os26.liquid carries it or DROPPED explains why not. */
import { readFileSync } from "node:fs";

const LIVE = [
  "render 'onelaser-consultation-preload'", "GTM-TWSXC5J8", "render 'meta-tags'", "window.dataLayer", "'jquery.js'",
  "render 'onelaser-bfcm-gift-cart'", "content_for_header", "render 'onelaser-affirm-head'", "spb__cartToastContainer",
  "activity-switch", "content_for_layout", "window.routes", "'onelaser-chat-position.js'", "sca_aff_customer_refer_container",
  "jdgm-popup-widget", "Shopify.designMode", "canonical_url", "onelaser_favicon",
  "'onelaser-swiper-8.4.7.min.js'", "'onelaser-swiper-8.4.7.min.css'", "'constants.js'", "'pubsub.js'", "'global.js'", "'details-disclosure.js'",
  "'details-modal.js'", "'search-form.js'", "'new_theme.js'", "'animations.js'", "'base.css'", "'new_theme.css'", "'component-cart-items.css'",
  "'component-cart-drawer.css'", "'component-cart.css'", "'component-totals.css'", "'component-price.css'", "'component-discounts.css'",
  "'component-localization-form.css'", "'localization-form.js'", "'component-predictive-search.css'", "'predictive-search.js'",
  "'onelaser-mobile.css'", "'onelaser-responsive-content.css'", "'onelaser-responsive-content.js'",
  "render 'cart-drawer'", "'cart-drawer.js'", "sections 'header-group'", "sections 'footer-group'",
  "'onelaser-expired-campaign-form.js'", "render 'onelaser-event-ended'", "render 'ol-shipping-policy'", "settings.color_schemes", "font_face",
  // printed by the old menu section (sections/header.liquid) on every page: search-engine data about the company and the site search
  '"@type": "Organization"', '"@type": "WebSite"',
];
const OLD_THEME = "styles and scripts of the old theme's own menu, footer, sections and cart drawer, which os26 pages do not use";
const DROPPED = {
  "'onelaser-swiper-8.4.7.min.js'": OLD_THEME, "'onelaser-swiper-8.4.7.min.css'": OLD_THEME, "'constants.js'": OLD_THEME, "'pubsub.js'": OLD_THEME,
  "'global.js'": OLD_THEME, "'details-disclosure.js'": OLD_THEME, "'details-modal.js'": OLD_THEME, "'search-form.js'": OLD_THEME, "'new_theme.js'": OLD_THEME,
  "'animations.js'": OLD_THEME, "'base.css'": OLD_THEME, "'new_theme.css'": OLD_THEME, "'component-cart-items.css'": OLD_THEME,
  "'component-cart-drawer.css'": OLD_THEME, "'component-cart.css'": OLD_THEME, "'component-totals.css'": OLD_THEME, "'component-price.css'": OLD_THEME,
  "'component-discounts.css'": OLD_THEME, "'component-localization-form.css'": OLD_THEME, "'localization-form.js'": OLD_THEME,
  "'component-predictive-search.css'": OLD_THEME, "'predictive-search.js'": OLD_THEME, "'onelaser-mobile.css'": OLD_THEME,
  "'onelaser-responsive-content.css'": OLD_THEME, "'onelaser-responsive-content.js'": OLD_THEME, "render 'cart-drawer'": OLD_THEME, "'cart-drawer.js'": OLD_THEME,
  "settings.color_schemes": OLD_THEME, "font_face": OLD_THEME,
  "sections 'header-group'": "replaced by the redesign's own menu (with the store's Christmas promo bar content)",
  "sections 'footer-group'": "replaced by the redesign's own footer (with the store's newsletter form)",
  "'onelaser-expired-campaign-form.js'": "only for the ended Black Friday page and articles, which keep layout/theme.liquid",
  "render 'onelaser-event-ended'": "only for Black Friday articles, which keep layout/theme.liquid",
  "render 'ol-shipping-policy'": "only for policy pages, which keep layout/theme.liquid",
};

const layout = readFileSync("shopify-theme/layout/os26.liquid", "utf8");
const missing = LIVE.filter((x) => !layout.includes(x) && !DROPPED[x]);
const stale = Object.keys(DROPPED).filter((x) => layout.includes(x) || !LIVE.includes(x));
if (missing.length || stale.length) {
  if (missing.length) console.error(`shopify-theme/layout/os26.liquid does not load what the live layout loads:\n  ${missing.join("\n  ")}\nAdd each one to os26.liquid (copy the line from layout/theme.liquid), or add it to DROPPED in scripts/check-theme-layout.mjs with the reason it is not needed.`);
  if (stale.length) console.error(`DROPPED lists items that os26.liquid loads after all, or that are not in LIVE:\n  ${stale.join("\n  ")}\nRemove them from DROPPED.`);
  process.exit(1);
}
/* Hand-written theme files print a product's price and compare-at price from the same (cheapest) option, like the page
   script does. product.price with product.compare_at_price can pair the price of one option with the old price of another. */
import { readdirSync } from "node:fs";
const paired = ["sections", "snippets", "layout"].flatMap((d) => readdirSync(`shopify-theme/${d}`).map((f) => `shopify-theme/${d}/${f}`))
  .filter((f) => /\bp\.compare_at_price\b/.test(readFileSync(f, "utf8")));
if (paired.length) { console.error(`These theme files use p.compare_at_price:\n  ${paired.join("\n  ")}\nUse the cheapest option instead: {%- assign v = p.variants | sort: 'price' | first -%}, then v.price and v.compare_at_price (see snippets/os26-card-price.liquid).`); process.exit(1); }
console.log(`theme layout: ${LIVE.length - Object.keys(DROPPED).length} live hooks carried over, ${Object.keys(DROPPED).length} left out with a reason`);
