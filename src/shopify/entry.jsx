/* Entry of the redesign inside the 1laser.com theme (layout "os26"). Menu, page and footer as in App.jsx, each in its own place of the theme's layout, minus what the theme does not carry yet (product, cart, comparison, booking, knowledge base). The shopping assistant
   comes on the new home and listing pages, as in App.jsx; the old pages keep the store's own chat. */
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
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Footer, Header } from "../components/Chrome.jsx";
import Home, { ReviewsDialog, TrustDialog } from "../pages/Home.jsx";
import Collection from "../pages/Collection.jsx";
import Supply from "../pages/Supply.jsx";
import Consult, { Booking } from "../pages/Consult.jsx";
import Settings from "../pages/Settings.jsx";
import Contact from "../pages/Contact.jsx";
import Community from "../pages/Community.jsx";
import Stories from "../pages/Stories.jsx";
import Rewards from "../pages/Rewards.jsx";
import Partners from "../pages/Partners.jsx";
import Finance from "../pages/Finance.jsx";
import Payment from "../pages/Payment.jsx";
import About from "../pages/About.jsx";
import LoanForm from "../pages/LoanForm.jsx";
import Ticket from "../pages/Ticket.jsx";
import HelpChoose from "../pages/HelpChoose.jsx";
import Reviews from "../pages/Reviews.jsx";
import Catalog from "../pages/Catalog.jsx";
import NotFound from "../pages/NotFound.jsx";
import Search from "../pages/Search.jsx";
import Assistant from "../components/Assistant.jsx";
import { liftOverAppBars } from "./dock.js";
import { CompareEntry } from "../components/CompareMachines.jsx";
import { homeReviews, reviewSeries } from "../data/site.js";
import PdpReviews from "../components/PdpReviews.jsx";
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
import { langReady, t, useLang } from "../i18n.js";

/* Popups over the page: "finder" (Find my machine), "financing" (payment estimate), "book" (the store's own booking
   calendar, as on the booking page), "reviews" (behind the owners' score) and "trustpilot" (from there). */
function Popup() {
  const [p, setP0] = useState(null);
  /* On the booking page the calendar is already on the page (and may be in use): "book" goes there instead of opening
     a second one in a popup. */
  const setP = (next) => {
    const card = next?.kind === "book" && document.querySelector("#os26-page #book");
    if (!card) { setP0(next); return; }
    setP0(null);
    card.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useEffect(() => {
    const onPopup = (e) => setP(e.detail);
    const onFinder = () => setP({ kind: "finder" });
    window.addEventListener("onelaser:popup", onPopup);
    window.addEventListener("onelaser:finder-open", onFinder);
    return () => { window.removeEventListener("onelaser:popup", onPopup); window.removeEventListener("onelaser:finder-open", onFinder); };
  }, []);
  if (!p) return null;
  if (p.kind === "trustpilot") return <ReviewsDialog onClose={() => setP(null)} />;
  return <TrustDialog key={p.kind} kind={p.kind} start={p} onClose={() => setP(null)} onTrustpilot={() => setP({ kind: "trustpilot" })} onBook={() => setP({ kind: "book" })}>{p.kind === "book" ? <div className="tdlg-book"><Booking /></div> : null}</TrustDialog>;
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
  flushSync(() => createRoot(el).render(<Place draw={draw} />)); // in one go, so the pre-rendered part is swapped without a blank frame
  refill(el, before);
  if (focus) { const f = el.querySelector(`[name="${CSS.escape(focus[0])}"]`); if (f) { f.focus({ preventScroll: true }); try { f.setSelectionRange(focus[1], focus[2]); } catch { /* not a text field */ } } }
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
    held.innerHTML = '<div class="appointo-custom-btn" data-appointo-product-handle="sales-consultation-call" type="embed"></div>';
    document.body.append(held);
    keepPart("booking", held);
    drawBookingCalendar(); // the free call's calendar, not this machine (src/shopify/shop.js)
  };
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(draw, { timeout: 3000 }) : setTimeout(draw, 1500));
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
}

function start() {
  const d = shopData();
  const home = d.page === "home" && !OLD_PAGE(); // the old home page keeps its own first screen: the menu is a plain bar there
  /* "/" tells the menu it floats over the new home page's banner. The old home page (old page, same address) gets the plain bar. */
  const path = home ? "/" : window.location.pathname === "/" ? "/index" : window.location.pathname;
  mount("os26-header", () => <><Header path={path} /><Popup /></>); // the cart that slides in is the store's own on every page (snippets/cart-drawer.liquid)
  /* Only a page the redesign draws is taken over; any other page with this view keeps the text the theme printed. */
  const page = home ? () => <Home /> : d.page === "consult" ? () => <Consult /> : d.page === "settings" ? () => <Settings /> : d.page === "financing" ? () => <Finance /> : d.page === "payment" ? () => <Payment /> : d.page === "about" ? () => <About /> : d.page === "loan" ? () => <LoanForm /> : d.page === "contact" ? () => <Contact /> : d.page === "ticket" ? () => <Ticket /> : d.page === "community" ? () => <Community /> : d.page === "stories" ? () => <Stories /> : d.page === "rewards" ? () => <Rewards /> : d.page === "partners" ? () => <Partners /> : d.page === "choose" ? () => <HelpChoose /> : d.page === "reviews" ? () => <Reviews /> : d.page === "catalog" ? () => <Catalog /> : d.page === "notfound" ? () => <NotFound /> : d.page === "search" ? () => <Search /> : d.collection ? () => <Collection handle={collectionKey(d.collection.handle)} shop={d.collection} /> : d.product && byHandle[d.product.handle] ? () => <Supply handle={d.product.handle} /> : null;
  if (page) mount("os26-page", page);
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
  mount("os26-assistant", () => <Assistant product={product} />);
  /* "Compare models" above the footer of a machine's page (snippets/os26-chrome.liquid): a button that opens the table. */
  const talks = !document.querySelector('#MainContent > .shopify-section[id*="feature_card_product"]');
  if (handle) mount("os26-compare", () => <CompareEntry handle={decodeURIComponent(handle)} talk={talks} />);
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
      if (document.querySelector("#MainContent .jdgm-review-widget, #MainContent #judgeme_product_reviews")) document.documentElement.classList.add("os26-revs-on");
      mount("os26-revs", () => <PdpReviews name={title} series={reviewSeries(handle)} />);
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
whenStyled(() => { // at once when the full stylesheet is there (src/shopify/styled.js)
  start(); // the page works at once, in English
  refurbPages();
});
langReady(); // a visitor who chose another language gets it as soon as its dictionary has arrived
