/* Shopify adapter. The same components run inside the 1laser.com theme (layout "os26"): links become real store
   addresses, prices and stock come from the store (window.__OS26__, written by the theme on every page load), and
   "Add to cart" talks to the real cart. Nothing here runs in the GitHub preview build (SHOP is false there). */
/* __OS26_SHOP__ is defined (as true) only by the theme build (vite.shopify.config.mjs); everywhere else it does not exist. */
export const SHOP = typeof __OS26_SHOP__ !== "undefined";
const W = typeof window !== "undefined" ? window : null;
/** True while the theme build draws the pages ahead of time (scripts/shopify-theme.mjs): no browser, no store data.
    Whatever depends on the day or on the store (prices, countdown) is left out there and printed by the theme instead. */
export const PRERENDER = SHOP && !W;
/** What the theme wrote for this page: { live, cart, page, collection, assets, preview }. Empty while pre-rendering. */
export const shopData = () => (W && W.__OS26__) || {};
/** The currency the visitor's prices are in, as the store says (snippets/os26-data.liquid): the label next to every
    price the page script draws. Never write "USD" next to a price by hand (scripts/check-theme-layout.mjs refuses it). */
export const cur = () => shopData().currency || "USD";

/* Prototype collection key → address in the store. Keys without a store collection point at the closest real page. */
export const COLLECTION_URL = {
  machines: "/collections/laser-engraving-cutting-marking-machines",
  "xrf-series": "/collections/x-series",
  "cobra-series": "/collections/cobra-series",
  "hydra-gen2": "/collections/hydra-gen-2-rf-laser-engravers-cutters",
  vertigo: "/products/vertigo-vertical-laser-engraver",
  "previous-generation": "/collections/hydra-series",
  clearance: "/collections/limited-offers",
  accessories: "/collections/laser-accessories",
  rotary: "/collections/laser-rotary-attachments",
  fume: "/collections/fume-extractors",
  optics: "/collections/laser-focus-lens-mirrors",
  cooling: "/collections/chiller-base",
  expansion: "/collections/laser-accessories",
  software: "/collections/laser-accessories",
  materials: "/collections/materials-for-laser-engraving-cutting",
  acrylic: "/collections/acrylic-sheets-for-laser-engraving-cutting",
  leatherette: "/collections/leatherette-for-laser-engraving-cutting",
  deals: "/pages/xmas26",
};
/** Keys that have a store collection of their own (the listing page shows only these in its category strip). */
export const hasOwnCollection = (key) => !["expansion", "software", "deals"].includes(key);
/** Store collection handle → prototype key (null when the redesign has no matching category). */
export const collectionKey = (shopHandle) => Object.keys(COLLECTION_URL).find((k) => hasOwnCollection(k) && COLLECTION_URL[k] === `/collections/${shopHandle}`) || null;

const PAGE_URL = {
  "/wiki": "/pages/knowledge",
  "/wiki/materials": "/pages/laser-cutter-engraving-settings-for-different-materials",
};
export const CONSULT_URL = "/pages/sales-consultation";
const OWN = "https://www.1laser.com";

/** Store address for a prototype route such as "/collections/rotary" or "/products/x". */
export function shopUrl(to = "/") {
  const [path, query] = to.split("?");
  const m = path.match(/^\/collections\/([^/]+)$/);
  const out = m ? COLLECTION_URL[m[1]] || path : PAGE_URL[path] || (path.startsWith("/wiki/") ? PAGE_URL["/wiki"] : path);
  return query ? `${out}?${query}` : out;
}
/** A full 1laser.com address becomes a same-site path (same tab); anything else is left alone. */
/** Outside the store, a store address ("/policies/…") on the official site; any other address, "//cdn…" too, as it is. */
export const officialUrl = (href) => (/^\/(?!\/)/.test(href) ? `https://www.1laser.com${href}` : href);
export const ownPath = (href) => (href && href.startsWith(OWN) ? href.slice(OWN.length) || "/" : null);

/* Theme assets live in one flat folder, so "front/cobra-8-front.webp" is stored as "os26-front-cobra-8-front.webp".
   While pre-rendering (no window) the name is left as a marker that the build turns into the theme's asset_url. */
/* Parts of the page drawn ahead of time that a third-party script may already be using (the booking calendar): the page
   script takes them out before it draws the page (entry.jsx) and the component that shows them puts them back in. */
const keptParts = new Map();
export const keepPart = (name, node) => { keptParts.set(name, node); };
export const takePart = (name) => { const n = keptParts.get(name) || null; keptParts.delete(name); return n; };

/* The free-call calendar (Appointo, product "sales-consultation-call"). The booking app chooses what to book from the
   address bar: on any /products/ page it books that page's product and ignores the calendar's own product, so the
   free-call popup stayed empty on every machine page (found 12-17). For the moment it reads the address, the address
   is the booking page's, then the page's own again; nothing loads and the buy buttons are left alone. */
export function drawBookingCalendar() {
  if (!W || typeof window.onRefreshAppointoWidget !== "function") return false;
  const here = location.pathname + location.search + location.hash;
  const away = /\/products\//.test(location.pathname);
  try {
    if (away) history.replaceState(history.state, "", CONSULT_URL + location.search + location.hash);
    window.onRefreshAppointoWidget();
    return true;
  } catch {
    return false; // the calendar then stays on its loading line; the help line has the phone
  } finally {
    if (away) history.replaceState(history.state, "", here);
  }
}

export const shopAssetName = (name) => `os26-${name.replace(/\//g, "-")}`;
/* shopData().files gives each asset's address with its version (snippets/os26-assets.liquid, written by the build), so a
   replaced picture is never served from an old cached copy. */
export const shopAsset = (name) => { const n = shopAssetName(name); return W ? shopData().files?.[n] || `${shopData().assets || ""}${n}` : `@@ASSET:${n}@@`; };

/* The option a "from" price is about, and the one a one-click "Add" puts in the cart: the cheapest that can be bought.
   A sold-out option is skipped (its lower price is not on offer); when every option is sold out the cheapest is shown. */
export const lowestOption = (variants) => {
  const open = variants.filter((v) => v.available !== false);
  return (open.length ? open : variants).reduce((a, b) => (b.price < a.price ? b : a));
};

/* Prices, stock and options always come from the store. The bundled catalog only adds what the store does not hold
   (short names, one-line slogans, spec tables, series). live[handle] = { t, a, k, i, v: [[id, title, cents, compareCents, available]] }. */
export function mergeLive(list) {
  const live = shopData().live;
  if (!live) return list; // pre-render: structure only, the theme prints the prices
  const out = [];
  const known = new Set();
  const fromStore = (L, old) => {
    const variants = L.v.map(([id, title, price, compare, available]) => {
      const was = old?.variants.find((v) => v.id === String(id));
      return { ...was, id: String(id), title: title === "Default Title" ? "" : title, price: price / 100, compareAt: compare > price ? compare / 100 : null, available: !!available, image: was?.image || null };
    });
    const cheapest = lowestOption(variants);
    return { variants, price: cheapest.price, compareAt: cheapest.compareAt, priceVaries: new Set(variants.map((v) => v.price)).size > 1, available: !!L.a };
  };
  for (const p of list) {
    const L = live[p.handle];
    if (!L || !L.v.length) continue; // not sold in the store right now
    known.add(p.handle);
    out.push({ ...p, ...fromStore(L, p) });
  }
  // Products the store has added since the bundled catalog was made: shown with the store's own title and photo.
  for (const [handle, L] of Object.entries(live)) {
    if (known.has(handle) || !L.v.length) continue;
    out.push({ handle, title: L.t, name: L.t, images: L.i ? [L.i] : [], kind: L.k || "accessory", category: "other", tagline: "", optionName: "", description: "", fit: "", machines: [], ...fromStore(L) });
  }
  return out;
}

/* The campaign running on 1laser.com: Christmas & Year-End 2026. Wording follows the live store's own promo bar
   (read 2026-12-08); "/collections/deals" leads to the campaign page /pages/xmas26 (COLLECTION_URL above).
   No prices in this copy: prices are always printed from the store's data. After endsAt the bar, the menu item
   and the slide disappear by themselves. */
const FILES = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/";
const LINEUP = `${FILES}xmas26-hd-hero.jpg?v=1796291476`; // machines on dark green, no text
export const SHOP_PROMO = {
  label: "Holiday Pricing · Through Dec 31",
  headline: "Save up to $3,500",
  image: "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/xmas26-santa-sleigh.png?v=1796287725",
  endsAt: "2027-01-01T07:59:59Z", // Dec 31, 11:59 PM PT
  link: "/collections/deals",
  nav: "Christmas Sale",
  lineup: LINEUP,
  navMark: "\u{1F384}", // the tree in front of the menu item, as in the live store's menu
  /* First slide of the home banner: opens on its still (below) with a slow push-in and light snow drawn in code, then the
     team's own Christmas shoot (warm documentary style B, chosen 12-10): XRF + rotary engraving a tumbler, XRF engraving a
     family-photo heart, Hydra Gen2 cutting acrylic snowflakes, and the pieces under and on the tree. Opener made with
     scratchpad xr2/opener.py from the still, cut with xr2/cut.py; in Files as xmas26-hero-real-desktop-2.mp4 /
     xmas26-hero-real-phone-2.mp4; 17.6 s, so the slide holds 17600 ms.
     Its still (shown until the clip plays) is the Christmas page's current top picture (onelaser-xmas26-qa-lineup-desktop
     / -mobile.webp: Hydra 9, XRF, Hydra 7 Gen2 under the garland), as the user asked 12-10, the page's newest, not the
     earlier xmas26-hd-hero.jpg. Desktop (2048x882): the picture bottom-right so the machines start past the middle; phones
     (750x960): the page's phone picture at the bottom. Made with scratchpad xr2/still.py; remake it when the page's top
     picture changes. The clip stays (the user: the banner needs its video).
     Offer in gold (shop.css, .os26-xmas). Wording as on the live store's banner pictures. */
  slide: { eyebrow: "Christmas & Year-End Sale · Through Dec 31", title: "Holiday pricing on laser engravers & cutters", text: "Up to $3,500 off",
    cta: "Shop the deals", to: "/pages/xmas26", cls: "os26-xmas", dark: true, ms: 17600,
    image: "hero-xmas-lineup-desktop.webp", imagePhone: "hero-xmas-lineup-phone.webp",
    video: "https://cdn.shopify.com/videos/c/o/v/f93838a91d724e3fb2f544d4adc6d11f.mp4",
    videoPhone: "https://cdn.shopify.com/videos/c/o/v/1fd284cb6b4645818edffb00346ebe2d.mp4" },
};
/** The home page's one main heading inside the theme (read by search engines and screen readers; the slides are sub-headings there). */
export const HOME_H1 = "OneLaser Laser Engravers & Laser Cutting Machines";
/* Wording used only inside the theme, where it must match what the store really does.
   Returns: only what every page of the store agrees on, the 30 days, and where the conditions are written. No fee or
   percentage here: on 2026-12-08 the Refund Policy named a 25% restocking fee while the XRF product page named a 3%
   payment processing fee plus round-trip shipping. Put a figure back only once the store says one thing
   (scripts/shopify-theme.mjs refuses a percentage or "restocking" in the drawn pages until then). */
export const SHOP_COPY = {
  returnsAnswer: "You can request a return within 30 days of delivery. Conditions and fees apply. See our Refund Policy before you order.",
  returnsPromise: "30-day returns. Conditions and fees apply.",
  returnsHead: "30-day returns, with conditions",
  returnsOrder: "Check our Refund Policy first: conditions and fees apply.",
  // the finder's result: there is no written-quote form in the store, so it offers the real booking page instead
  finderLead: "Talk it through with a laser expert before you decide.",
  // the shopping assistant's sale wording: the store's own campaign (SHOP_PROMO above), never Black Friday
  sale: {
    deals: "Christmas Sale", ask: "Show me Christmas deals", line: "Holiday pricing: save up to $3,500 through Dec 31.",
    ends: "Holiday pricing ends Dec 31.", offer: "Christmas Sale",
    ended: "The Christmas sale has ended, so every price is back to regular. Here are our laser machines at today's prices:",
    endedNote: "The Christmas sale has ended. Prices earlier in this chat may have changed.",
  },
};
/** Added to the payment estimate inside the theme. */
export const CREDIT_NOTE = " Subject to credit approval.";

/** Where popups and messages that sit over the whole page are put. On pages of the old theme that carry only the new menu
    and footer this is "#os26-layer" (snippets/os26-chrome.liquid): our styles reach only our own places there. */
export const layer = () => (W && document.getElementById("os26-layer")) || document.body;
/** True on a page of the old theme that carries only the new menu and footer (layout/theme.liquid + snippets/os26-chrome.liquid). */
export const OLD_PAGE = () => !!W && !document.getElementById("os26-root") && !!document.getElementById("os26-layer");
/** True where the cart is the store's own: the pages above, and the redesign's pages, which have the same cart drawer (snippets/os26-cart-drawer.liquid). */
export const STORE_CART = () => OLD_PAGE() || (!!W && !!document.querySelector("cart-drawer"));

/** Small message at the bottom of the screen (added to cart, cart errors), with an optional link: toast("Added", ["View cart", "/cart"]). */
export function toast(text, link) {
  if (!W) return;
  document.querySelectorAll(".os26-toast").forEach((x) => x.remove());
  const el = document.createElement("div");
  el.className = "os26-toast";
  el.setAttribute("role", "status");
  const span = document.createElement("span");
  span.textContent = text;
  el.append(span);
  if (link) { const a = document.createElement("a"); a.href = link[1]; a.textContent = link[0]; el.append(a); }
  layer().append(el);
  setTimeout(() => el.remove(), 6000);
}
