/* The redesign's own layout (shopify-theme/layout/os26.liquid) replaces layout/theme.liquid on the pages that use it.
   Anything theme.liquid loads for the whole store (tracking, app hooks, the free-gift cart script, chat position…)
   must therefore be in os26.liquid too, or be listed below as left out on purpose, with the reason.
   LIVE is what the live theme's layout/theme.liquid loads (read from the store on 2026-12-08). When theme.liquid
   changes, add the new item to LIVE; this check then fails until os26.liquid carries it or DROPPED explains why not. */
import { readFileSync, readdirSync } from "node:fs";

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
const OLD_THEME = "styles and scripts of the old theme's own menu, footer and sections, which os26 pages do not use";
const DROPPED = {
  "'onelaser-swiper-8.4.7.min.js'": OLD_THEME, "'onelaser-swiper-8.4.7.min.css'": OLD_THEME, 
  "'details-disclosure.js'": OLD_THEME, "'details-modal.js'": OLD_THEME, "'search-form.js'": OLD_THEME, "'new_theme.js'": OLD_THEME,
  "'animations.js'": OLD_THEME, "'base.css'": OLD_THEME, "'new_theme.css'": OLD_THEME, "'component-cart-items.css'": OLD_THEME,
  "'component-cart-drawer.css'": OLD_THEME, "'component-cart.css'": OLD_THEME, "'component-totals.css'": OLD_THEME, "'component-price.css'": OLD_THEME,
  "'component-discounts.css'": OLD_THEME, "'component-localization-form.css'": OLD_THEME, "'localization-form.js'": OLD_THEME,
  "'component-predictive-search.css'": OLD_THEME, "'predictive-search.js'": OLD_THEME, "'onelaser-mobile.css'": OLD_THEME,
  "'onelaser-responsive-content.css'": OLD_THEME, "'onelaser-responsive-content.js'": OLD_THEME,
  "settings.color_schemes": OLD_THEME, "font_face": OLD_THEME,
  "sections 'header-group'": "replaced by the redesign's own menu (with the store's Christmas promo bar content)",
  "sections 'footer-group'": "replaced by the redesign's own footer (with the store's newsletter form)",
  "'onelaser-expired-campaign-form.js'": "only for the ended Black Friday page and articles, which keep layout/theme.liquid",
  "render 'onelaser-event-ended'": "only for Black Friday articles, which keep layout/theme.liquid",
  "render 'ol-shipping-policy'": "only for policy pages, which keep layout/theme.liquid",
};

const seo = readFileSync("shopify-theme/snippets/os26-seo.liquid", "utf8"); // the company data, shared with the old pages' new menu
const os26 = readFileSync("shopify-theme/layout/os26.liquid", "utf8");
const drawer = readFileSync("shopify-theme/snippets/os26-cart-drawer.liquid", "utf8"); // the store's cart drawer, the same on every page (the user, 12-23)
const layout = os26 + (os26.includes("{% render 'os26-seo' %}") ? seo : "") + (os26.includes("{% render 'os26-cart-drawer' %}") ? drawer : "");
for (const css of ["quantity-popover.css", "component-card.css"]) if (!drawer.includes(`<link rel="stylesheet" href="{{ '${css}' | asset_url }}" media="print" onload="this.media='all'">{%- endcapture -%}`) || !readFileSync("theme-patches/cart-drawer.liquid", "utf8").includes(`<link rel="stylesheet" href="{{ '${css}' | asset_url }}" media="print" onload="this.media='all'">`)) { console.error(`snippets/os26-cart-drawer.liquid must leave out ${css}, which the theme's drawer brings along (theme-patches/cart-drawer.liquid, the very same line): it restyles the redesign's pages`); process.exit(1); }
if (/className="drawer"|(^|[ ,}])\.drawer[ ,{]/m.test(readFileSync("src/components/Chrome.jsx", "utf8") + readFileSync("src/styles.css", "utf8"))) { console.error('the class "drawer" belongs to the store\'s cart drawer, whose styles hide it until it opens: name ours otherwise (nav-drawer)'); process.exit(1); }
const missing = LIVE.filter((x) => !layout.includes(x) && !DROPPED[x]);
const stale = Object.keys(DROPPED).filter((x) => layout.includes(x) || !LIVE.includes(x));
if (missing.length || stale.length) {
  if (missing.length) console.error(`shopify-theme/layout/os26.liquid does not load what the live layout loads:\n  ${missing.join("\n  ")}\nAdd each one to os26.liquid (copy the line from layout/theme.liquid), or add it to DROPPED in scripts/check-theme-layout.mjs with the reason it is not needed.`);
  if (stale.length) console.error(`DROPPED lists items that os26.liquid loads after all, or that are not in LIVE:\n  ${stale.join("\n  ")}\nRemove them from DROPPED.`);
  process.exit(1);
}
/* The page script takes over only its own places (mount("…") in src/shopify/entry.jsx). What the store renders itself,
   {{ content_for_layout }} with every section a colleague adds in the theme editor, must sit outside of them, or it would
   vanish when the script starts. */
{
  const entry = readFileSync("src/shopify/entry.jsx", "utf8");
  const ids = [...entry.matchAll(/\bmount\("([\w-]+)"/g)].map((m) => m[1]);
  const layout = readFileSync("shopify-theme/layout/os26.liquid", "utf8");
  const inside = (text, id) => { // what the element with this id contains (elements are <div>s; snippets are balanced)
    const open = text.indexOf(`<div id="${id}">`);
    if (open < 0) return null;
    const re = /<div\b|<\/div>/g; re.lastIndex = open + 4;
    for (let depth = 1, m; (m = re.exec(text)); ) { depth += m[0] === "</div>" ? -1 : 1; if (!depth) return text.slice(open, m.index); }
    return text.slice(open);
  };
  // the old pages' places (snippets/os26-chrome.liquid) count as well: "#os26-compare" is there, above the footer of machine pages
  const sections = readdirSync("shopify-theme/sections").map((f) => readFileSync(`shopify-theme/sections/${f}`, "utf8")).concat(readFileSync("shopify-theme/snippets/os26-chrome.liquid", "utf8"));
  const bad = [];
  if (!ids.length) bad.push('src/shopify/entry.jsx no longer calls mount("…"): the page script must take over named places only.');
  if ((entry.match(/createRoot\(/g) || []).length !== 1) bad.push("src/shopify/entry.jsx: createRoot( must be called in mount() only, never on a place that holds the store's own sections.");
  if (!layout.includes("{{ content_for_layout }}")) bad.push("layout/os26.liquid must print {{ content_for_layout }}.");
  for (const id of ids) {
    const inLayout = inside(layout, id);
    if (inLayout === null && !sections.some((t) => inside(t, id) !== null)) bad.push(`mount("${id}") has no <div id="${id}"> in layout/os26.liquid, a section or snippets/os26-chrome.liquid.`);
    if (inLayout?.includes("content_for_layout")) bad.push(`<div id="${id}"> in layout/os26.liquid contains {{ content_for_layout }}: move it outside, the page script replaces everything inside its own places.`);
  }
  if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
}

/* Pages of the old theme get the new menu and footer through snippets/os26-chrome.liquid (rendered by the store's
   layout/theme.liquid in place of its header and footer groups). It must offer the same places to the page script, the
   layer for popups, the stand-in for the old cart symbol, and what the old menu section printed for search engines. */
{
  const chrome = readFileSync("shopify-theme/snippets/os26-chrome.liquid", "utf8");
  const need = ['<div id="os26-header">', '<div id="os26-footer">', '<div id="os26-layer">', 'id="cart-icon-bubble"', "{% render 'os26-seo' %}", "{% render 'os26-data' %}",
    "render 'os26-css', name: 'os26-chrome'", "render 'os26-script'", "render 'os26-pre-header', home: false", "render 'os26-pre-footer'",
    "html body a.return_top.return_top{display:none!important}", // the old layout's back-to-top button; the new menu has its own (two showed, 12-12; again on the Christmas page, 12-21)
    "{% render 'os26-klaviyo' %}", // the coupon popup's look, and its tab waiting behind our panels (12-21)
    "html .sticky-tab-nav{z-index:39}"]; // the machine pages' 01-07 bar sat over the menu's dropdowns and closed them (12-12)
  const gone = need.filter((x) => !chrome.includes(x));
  if (chrome.includes("render 'os26-css', name: 'os26-style'")) gone.push("(must not load render 'os26-css', name: 'os26-style': that stylesheet is not tied to our places and restyles the old page)");
  if (gone.length) { console.error(`shopify-theme/snippets/os26-chrome.liquid lacks:\n  ${gone.join("\n  ")}\nThe old pages' new menu needs each of these (see the snippet's own notes and src/shopify/oldtheme.js).`); process.exit(1); }
}

/* The page script labels prices with the currency the store says (cur() in src/shopify/shop.js). */
if (!readFileSync("shopify-theme/snippets/os26-data.liquid", "utf8").includes("currency: {{ cart.currency.iso_code | json }}")) {
  console.error("shopify-theme/snippets/os26-data.liquid must hand over the visitor's currency: currency: {{ cart.currency.iso_code | json }} (read by cur() in src/shopify/shop.js).");
  process.exit(1);
}

/* Hand-written theme files print a product's price and compare-at price from the same (cheapest) option, like the page
   script does. product.price with product.compare_at_price can pair the price of one option with the old price of another. */
const paired = ["sections", "snippets", "layout"].flatMap((d) => readdirSync(`shopify-theme/${d}`).map((f) => `shopify-theme/${d}/${f}`))
  .filter((f) => /\bp\.compare_at_price\b/.test(readFileSync(f, "utf8")));
if (paired.length) { console.error(`These theme files use p.compare_at_price:\n  ${paired.join("\n  ")}\nUse the cheapest option instead: {%- assign v = p.variants | sort: 'price' | first -%}, then v.price and v.compare_at_price (see snippets/os26-card-price.liquid).`); process.exit(1); }
/* A "from" price is the cheapest option that can be bought: a sold-out option's lower price is not on offer (and the
   monthly estimate is worked out from it). Only when every option is sold out is the cheapest of all shown. */
const FALLBACK = "{%- unless v -%}{%- assign v = p.variants | sort: 'price' | first -%}{%- endunless -%}";
const anyStock = ["sections", "snippets", "layout"].flatMap((d) => readdirSync(`shopify-theme/${d}`).map((f) => `shopify-theme/${d}/${f}`))
  .filter((f) => /p\.variants\s*\|\s*sort:\s*'price'/.test(readFileSync(f, "utf8").split(FALLBACK).join("")));
if (anyStock.length) { console.error(`These theme files take the cheapest option without asking whether it is in stock:\n  ${anyStock.join("\n  ")}\nUse {%- assign v = p.variants | where: 'available' | sort: 'price' | first -%}${FALLBACK} (see snippets/os26-card-price.liquid).`); process.exit(1); }

/* The booking calendar drawn ahead of time may already be in use when the page script takes over: it must sit inside an
   element with data-os26-keep, which entry.jsx moves into the new page as it is (StoreBooking in Consult.jsx). */
const bare = readdirSync("shopify-theme/sections").filter((f) => f.startsWith("os26-")).flatMap((f) => readFileSync(`shopify-theme/sections/${f}`, "utf8").split("\n").map((l, i) => [f, i + 1, l]))
  .filter(([, , l]) => /class="appointo-/.test(l) && !/data-os26-keep=/.test(l));
if (bare.length) { console.error(`A booking calendar is drawn ahead of time outside data-os26-keep, so the page script would throw away a time already picked:\n  ${bare.map(([f, n]) => `shopify-theme/sections/${f}:${n}`).join("\n  ")}\nWrap it: <div class="cs-appt" data-os26-keep="booking">…</div> (see sections/os26-consult.liquid).`); process.exit(1); }
/* The booking popup can be closed by a tap outside it while a time is picked and details are typed: StoreBooking must
   hand its live calendar to keepPart("booking") when it closes, so the next booking card on the page takes it back. */
{
  const consult = readFileSync("src/pages/Consult.jsx", "utf8");
  const sb = consult.slice(consult.indexOf("function StoreBooking"), consult.indexOf("export function Booking"));
  if (!/keepPart\("booking"/.test(sb) || !(sb.slice(sb.indexOf('takePart("booking")')).match(/return (?:\(\) => \{[^}]*\}|\w+);/g) || [""]).every((r) => /keepIt/.test(r))) { console.error("src/pages/Consult.jsx StoreBooking: when the card closes (every return of its effect), move the calendar's nodes into a detached element and keepPart(\"booking\", it), so a popup closed by mistake opens again with the time and details kept."); process.exit(1); }
}

/* Messages from frames reach Google Tag Manager only from the store's own custom pixels (Shopify's sandbox frames on this
   site), never from any frame on the page: a made-up event could set off conversion tags. */
const os26Layout = readFileSync("shopify-theme/layout/os26.liquid", "utf8");
if (/dataLayer\.push\(event\.data\)/.test(os26Layout) || !os26Layout.includes('iframe[name^="web-pixel-sandbox-CUSTOM-"]') || !os26Layout.includes("frame.contentWindow === event.source")) {
  console.error("layout/os26.liquid: the message listener must push to window.dataLayer only what a custom pixel frame sent (iframe[name^=\"web-pixel-sandbox-CUSTOM-\"] whose contentWindow === event.source and whose src is on this site's /web-pixels path), and never event.data unchecked.");
  process.exit(1);
}
console.log(`theme layout: ${LIVE.length - Object.keys(DROPPED).length} live hooks carried over, ${Object.keys(DROPPED).length} left out with a reason`);
