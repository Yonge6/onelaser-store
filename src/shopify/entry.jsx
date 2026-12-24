/* Entry of the redesign inside the 1laser.com theme (layout "os26"). Menu, page and footer as in App.jsx, each in its own place of the theme's layout, minus what the theme does not carry yet (product, cart, comparison, booking, knowledge base). The shopping assistant
   comes on the new home and listing pages, as in App.jsx; the old pages keep the store's own chat. */
import { CALENDAR, hasDays, keepAsking } from "./booking.js";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-800.css";
import "@fontsource/poppins/latin-900.css";
import "../styles.css";
import "./shop.css";
import "./blog.css";
import "./refurb.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Footer, Header } from "../components/Chrome.jsx";
import { Icon } from "../components/ui.jsx";
import { liftOverAppBars } from "./dock.js";
import { homeReviews, reviewSeries } from "../data/site.js";
import { hoverPlay } from "../hoverPlay.js";
import { OLD_PAGE, STORE_CART, collectionKey, drawBookingCalendar, keepPart, layer, shopData, toast } from "./shop.js";
import { byHandle } from "../lib.js";
import { refurbPages } from "./refurb.js";
import { ticketJustSent } from "../data/supportPages.js";
import { REFURB_URL, draftView, linkView, previewView } from "./view.js";
import { filled, refill } from "./carry.js";
import { ACCESSORIES, MATERIALS, ROTARIES } from "../data/supplies.js";
import { alignOldType } from "./oldtype.js";
import { teamPages } from "./teampages.js";
import { isSwapped, translateOldPage } from "./pagetext.js";
import { keepHeadWords } from "./headwords.js";
import { whenStyled } from "./styled.js";
import { syncCart } from "./cart.js";
import { langReady, t, useLang } from "../i18n.js";

/* A part of the page whose code comes after the page works (src/shopify/boot.js): nothing until then. When it cannot be had, it is
   tried again now and then. shown: called once it stands on the page. */
function Later({ code, draw, shown }) {
  const [part, setPart] = useState(null);
  useEffect(() => {
    let here = true, timer = 0;
    const get = () => code().then((m) => { if (here) setPart(m); }).catch(() => { if (here) timer = setTimeout(get, 20000); });
    get();
    return () => { here = false; clearTimeout(timer); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (part) shown?.(); }, [part]); // eslint-disable-line react-hooks/exhaustive-deps
  return part ? draw(part) : null;
}
/* When nothing else is going on: after the page works, before anyone is likely to ask. */
const quiet = (code) => () => new Promise((go) => { if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200); }).then(code);

/* Popups over the page (src/shopify/Popup.jsx). Their code is fetched once the page is quiet. Somebody who asks for one earlier gets
   a sign that it is coming, then the popup. The sign can be sent away (a tap anywhere, Esc) and goes by itself after 15 s: it lies
   over the whole page. A popup sent away does not open when its code arrives after all. */
const POPUP_WAIT = 15000;
function Popups({ code }) {
  const [Body, setBody] = useState(null);
  const [asked, setAsked] = useState(null);
  const waiting = useRef(0);
  const drop = () => { clearTimeout(waiting.current); waiting.current = 0; setAsked(null); };
  useEffect(() => {
    if (Body) { clearTimeout(waiting.current); return undefined; }
    let here = true;
    const take = (m) => { if (here) setBody(() => m.default); };
    const sorry = () => { if (!here || !waiting.current) return; drop(); toast(t("That did not load. Check your connection and try again.")); };
    const ask = (detail) => { clearTimeout(waiting.current); waiting.current = setTimeout(sorry, POPUP_WAIT); setAsked(detail); code().then(take).catch(sorry); };
    const onPopup = (e) => ask(e.detail);
    const onFinder = () => ask({ kind: "finder" });
    window.addEventListener("onelaser:popup", onPopup);
    window.addEventListener("onelaser:finder-open", onFinder);
    const onKey = (e) => { if (e.key === "Escape") drop(); };
    window.addEventListener("keydown", onKey);
    const early = window.__os26Ask; // asked for before anybody listened (early.js)
    window.__os26Ask = null;
    if (early) ask(early);
    quiet(code)().then(take).catch(() => {});
    return () => { here = false; window.removeEventListener("onelaser:popup", onPopup); window.removeEventListener("onelaser:finder-open", onFinder); window.removeEventListener("keydown", onKey); };
  }, [Body]); // eslint-disable-line react-hooks/exhaustive-deps
  if (Body) return <Body first={asked} />;
  return asked ? <div className="os26-coming" role="status" aria-label={t("Loading…")} onClick={drop}><i /><button type="button" aria-label={t("Close")} onClick={drop}><Icon name="close" size={20} /></button></div> : null;
}

/* Links between the new pages keep "?view=os26" during a theme preview, and only then (src/shopify/view.js). */
const VIEW_KEY = `os26-view:${window.Shopify?.theme?.id || ""}`; // one theme's own: a draft looked at never follows the visitor to the published store
const supplyKind = (handle) => (MATERIALS[handle] ? "material" : ROTARIES[handle] || ACCESSORIES[handle] ? "accessory" : "");
const remembered = () => { try { return sessionStorage.getItem(VIEW_KEY) || ""; } catch { return ""; } };
const draft = !!window.Shopify?.theme && window.Shopify.theme.role !== "main" && !window.Shopify.designMode; // a preview of an unpublished theme, not the theme editor
{
  const to = draftView({ pathname: window.location.pathname, search: window.location.search, oldPage: OLD_PAGE(), draft, editor: !!window.Shopify?.designMode, kindOf: supplyKind });
  if (to) {
    const u = new URL(window.location.href);
    u.searchParams.set("view", to);
    window.location.replace(u.href);
  }
}
const { view, keep } = previewView({ search: window.location.search, suffix: shopData().view, oldPage: OLD_PAGE(), remembered: remembered(), draft, onlyNew: ["catalog", "search", "notfound"].includes(shopData().page) });
try { if (keep) sessionStorage.setItem(VIEW_KEY, keep); else sessionStorage.removeItem(VIEW_KEY); } catch { /* links from old pages then lead to the default pages */ }
if (view) {
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || a.target === "_blank") return;
    const u = new URL(a.href, window.location.href);
    const to = u.origin === window.location.origin && !u.searchParams.has("view") ? linkView(u.pathname, view, supplyKind) : "";
    if (!to) return;
    if (u.pathname === REFURB_URL && shopData().refurb === "sample") u.pathname = "/collections/all"; // draft theme, no such collection yet: the sample page needs one that exists
    u.searchParams.set("view", to);
    a.href = u.pathname + u.search + u.hash;
  }, true);
}

/* The theme's layout (layout/os26.liquid) and the page sections hold three places of our own, each drawn ahead of time:
   "os26-header", "os26-page" (inside our section) and "os26-footer". Only those are taken over. Everything else the
   store puts on the page (sections or app blocks added in the theme editor, the layout's <main>) is left as it is.
   Menu, page and footer share no React state: cart and popups go through the stores and events in this folder. */
/* Draws one place again whenever the language changes (every t() call reads the language when it runs). */
function Place({ draw }) {
  useLang();
  return draw();
}
function mount(id, draw) {
  const el = document.getElementById(id);
  if (!el) return;
  /* The page is usable before this script arrives. Whatever the visitor already typed or picked there (the newsletter
     e-mail, the contact form's topic and SMS box) and where the cursor was is carried over to the live page (carry.js). */
  const before = filled(el);
  const active = document.activeElement;
  const focus = active && el.contains(active) && active.name ? [active.name, active.selectionStart, active.selectionEnd] : null;
  for (const part of el.querySelectorAll("[data-os26-keep]")) { part.remove(); keepPart(part.dataset.os26Keep, part); } // still alive, only out of the way
  el.dataset.os26Live = "1"; // from here on the page script answers, not early.js
  flushSync(() => createRoot(el).render(<Place draw={draw} />)); // in one go, so the pre-rendered part is swapped without a blank frame
  refill(el, before);
  if (focus) { const f = el.querySelector(`[name="${CSS.escape(focus[0])}"]`); if (f) { f.focus({ preventScroll: true }); try { f.setSelectionRange(focus[1], focus[2]); } catch { /* not a text field */ } } }
  replay(el);
}
/* A button tapped while it was only drawn (early.js), pressed now. Found by its name (data-os26-tap, where the live page may have
   other buttons than the drawn one: the laser settings), else by its class and place, which no language changes. */
function replay(el) {
  const was = window.__os26Tap;
  if (!was || was.root !== el.id) return;
  window.__os26Tap = null;
  if (Date.now() - was.at >= 12000) return;
  if (was.name) { [...el.querySelectorAll("[data-os26-tap]")].find((b) => b.dataset.os26Tap === was.name)?.click(); return; } // gone: never another one
  [...el.querySelectorAll("button")].filter((b) => b.className === was.look)[was.n]?.click();
}

/* The booking calendar comes from the booking app's server, which can take many seconds to answer (9 s measured on
   12-17; the user: "the popup loads very slowly"). On a machine page it is drawn out of sight once the page is idle,
   and the booking popup takes it as it is (StoreBooking in src/pages/Consult.jsx, takePart("booking")). */
function warmBooking() {
  const draw = () => {
    if (document.querySelector(".tdlg-book")) return; // someone opened the popup first: it draws its own
    const held = document.createElement("div");
    held.setAttribute("aria-hidden", "true");
    held.style.cssText = "position:absolute;left:-10000px;top:0;width:520px;height:1px;overflow:hidden;visibility:hidden;pointer-events:none";
    held.innerHTML = CALENDAR;
    document.body.append(held);
    keepPart("booking", held);
    /* the free call's calendar, not this machine (src/shopify/shop.js); asked for again when it fails (booking.js), a few times only while nobody has asked to see it; the popup goes on from there */
    held.os26Keeper = keepAsking({ here: (stood) => hasDays(held, stood), tries: 4, ask: (again) => { if (again) held.innerHTML = CALENDAR; held.dataset.os26Asked = "1"; drawBookingCalendar(); }, tell: (x) => { if (x === "ready") setTimeout(() => held.os26Keeper.stop()); }, alone: false });
  };
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(draw, { timeout: 3000 }) : setTimeout(draw, 1500));
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
}

/* "Add to cart" tapped on a drawn card before this script was here (early.js): done now, the way a tap does it. A card that is no
   longer shown (a filter ticked before the tap leaves it out): its own page, where it can be bought, rather than nothing. */
function earlyAdd() {
  const was = window.__os26Want;
  window.__os26Want = null;
  if (!was || Date.now() - was.at >= 9000) return;
  const b = document.querySelector(`#os26-page [data-os26-adds="${CSS.escape(was.handle)}"]:not(:disabled)`);
  if (b) b.click(); else window.location.assign(was.href);
}
/* The code of the page is late or could not be had: menu, footer and the rest do not wait for it longer than PAGE_WAIT, and it is asked
   for until it is there (every 10 s, at once when the device is back online). The page then comes to life by itself. */
const PAGE_WAIT = 8000, PAGE_AGAIN = 10000;
async function pageLater(get) {
  for (;;) {
    try { return await get(); } catch { /* not yet */ }
    await new Promise((go) => { const next = () => { clearTimeout(t); window.removeEventListener("online", next); go(); }; const t = setTimeout(next, PAGE_AGAIN); window.addEventListener("online", next); });
  }
}

async function start(parts, key) {
  const d = shopData();
  const home = d.page === "home" && !OLD_PAGE(); // the old home page keeps its own first screen: the menu is a plain bar there
  /* "/" tells the menu it floats over the new home page's banner. The old home page (old page, same address) gets the plain bar. */
  const path = home ? "/" : window.location.pathname === "/" ? "/index" : window.location.pathname;
  mount("os26-header", () => <><Header path={path} /><Popups code={parts.popup} /></>); // the cart that slides in is the store's own on every page (snippets/cart-drawer.liquid)
  /* Only a page the redesign draws is taken over; any other page with this view keeps the text the theme printed. */
  const wants = parts.page && !(key === "home" && !home);
  const code = wants ? await Promise.race([parts.page().catch(() => null), new Promise((go) => { setTimeout(go, PAGE_WAIT, null); })]) : null; // when it cannot be had, the page stays as it was drawn (readable, its links work) until pageLater has it
  const draw = (Page) => (key === "collection" ? () => <Page handle={collectionKey(d.collection.handle)} shop={d.collection} /> : key === "product" ? (byHandle[d.product.handle] ? () => <Page handle={d.product.handle} /> : null) : () => <Page />);
  const takeOver = (m) => { const page = draw(m.default); if (page) mount("os26-page", page); earlyAdd(); };
  if (code) takeOver(code); else if (wants) pageLater(parts.page).then(takeOver);
  mount("os26-footer", () => <Footer />);
  /* The shopping assistant (pill at the bottom, chat panel) is on every page (scripts/check-assistant.mjs). On a product
     page it answers about that product first. Not drawn ahead of time: its place stays empty until this script runs.
     The redesign's layout has the place (layout/os26.liquid); a page of the old design gets one inside "#os26-layer",
     the only part of such a page our styles reach (snippets/os26-chrome.liquid). */
  if (!document.getElementById("os26-assistant")) {
    const spot = document.createElement("div");
    spot.id = "os26-assistant";
    layer().append(spot);
  }
  const handle = (window.location.pathname.match(/\/products\/([^/?#]+)/) || [])[1];
  const product = (handle && byHandle[decodeURIComponent(handle)]) || null;
  mount("os26-assistant", () => <Later code={quiet(parts.assistant)} draw={(m) => <m.default product={product} words={home || key === "collection"} />} />);
  /* "Compare models" above the footer of a machine's page (snippets/os26-chrome.liquid): a button that opens the table. */
  const talks = !document.querySelector('#MainContent > .shopify-section[id*="feature_card_product"]');
  if (handle) mount("os26-compare", () => <Later code={quiet(parts.compare)} draw={(m) => <m.CompareEntry handle={decodeURIComponent(handle)} talk={talks} />} />);
  /* What owners say, after the videos and before the specs: this machine's owners, or the store's reviews said as they are
     (src/components/PdpReviews.jsx). The review app's own list is hidden on these pages (html.os26-revs-on, pdp.css), so nothing
     is told twice. */
  const revSpot = document.getElementById("os26-revs"); // an empty place in sections/os26-pdp-highlights.liquid
  const asItWas = /^onelaser-xt-desktop/.test(handle || ""); // the XT page keeps the review app's own list (the user, 12-21)
  if (handle && !asItWas && revSpot && document.querySelector(".os26-pdp")) {
    const at = document.querySelector('#MainContent > .shopify-section[id*="__product_specs_accordion_"]') || document.querySelector("#MainContent > .shopify-section:has(#FAQS)");
    if (at) {
      at.before(revSpot);
      const title = (document.querySelector(".os26-pdp h1")?.textContent || "").split(" - ")[0].replace(/^OneLaser\s+/, "").replace(/^(XRF Gen2)\b.*/, "$1").replace(/™/g, "").trim();
      // the review app's own list goes, and the stars lead here (pdp.js), only once ours stands: without a signal the page keeps the list
      const ours = () => {
        window.dispatchEvent(new Event("onelaser:reviews-here"));
        const list = document.querySelector("#MainContent .jdgm-review-widget, #MainContent #judgeme_product_reviews");
        if (!list) return;
        const r = list.getBoundingClientRect(), reading = r.height > 0 && r.top < window.innerHeight * 0.8 && r.bottom > 0; // somebody is at the list: they stay with the reviews
        document.documentElement.classList.add("os26-revs-on");
        window.dispatchEvent(new Event("onelaser:reviews-on"));
        if (reading) revSpot.scrollIntoView({ block: "start", behavior: "instant" });
      };
      mount("os26-revs", () => <Later code={quiet(parts.reviews)} shown={ours} draw={({ default: PdpReviews }) => <PdpReviews name={title} series={reviewSeries(handle)} />} />);
    }
  }
  document.documentElement.classList.add("os26-on");
  liftOverAppBars(); // a store app's bar pinned to the bottom pushes our floating buttons up (src/shopify/dock.js)
  if (document.querySelector(".os26-pdp:not(.os26-plain)")) warmBooking(); // a machine page: its call popup opens with the calendar ready
  teamPages(); // buttons without an address and pages without a title (src/shopify/teampages.js)
  if (STORE_CART()) alignOldType(); // the old theme's page between menu and footer: the store's font and sizes (src/shopify/oldtype.js)
  if (STORE_CART()) translateOldPage(); // a product page with its own word list (XRF Gen2) follows the language switch (src/shopify/pagetext.js)
  if (home && ticketJustSent()) langReady().then(() => toast(t("We got your ticket. Our support team will get back to you by email."))); // Zoho leads there after a ticket (src/pages/Ticket.jsx)
  hoverPlay(); // a video card plays while the mouse is over it (src/hoverPlay.js)
  keepHeadWords(isSwapped); // Chinese headings break between words, not inside them (src/shopify/headwords.js)
}
/** Called by src/shopify/boot.js with the parts that come later. */
export function run(parts, key) {
  syncCart();
  whenStyled(() => { // at once when the full stylesheet is there (src/shopify/styled.js)
    start(parts, key).then(refurbPages); // the page works at once, in English
  });
}
langReady(); // a visitor who chose another language gets it as soon as its dictionary has arrived
