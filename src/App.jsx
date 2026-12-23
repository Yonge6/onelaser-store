import { CartProvider } from "./cart.jsx";
import { useRoute } from "./lib.js";
import { useLang } from "./i18n.js";
import { Footer, Header } from "./components/Chrome.jsx";
import Home, { ReviewsDialog, TrustDialog } from "./pages/Home.jsx";
import Collection from "./pages/Collection.jsx";
import Product from "./pages/Product.jsx";
import Supply from "./pages/Supply.jsx";
import { ACCESSORIES, MATERIALS, ROTARIES } from "./data/supplies.js";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import Compare from "./pages/Compare.jsx";
import Consult, { Booking } from "./pages/Consult.jsx";
import { PolicyBody } from "./components/Terms.jsx";
import Finance from "./pages/Finance.jsx";
import Assistant from "./components/Assistant.jsx";
import FinderFlow from "./components/FinderFlow.jsx";
import CartDrawer from "./components/CartDrawer.jsx";
import { byHandle } from "./lib.js";
import { Component, lazy, Suspense, useEffect, useState } from "react";
import { t } from "./i18n.js";

// The Knowledge Base (236 guides) loads only when someone opens it, so shop pages stay as light as before.
const Wiki = lazy(() => import("./pages/Wiki.jsx"));
import Settings from "./pages/Settings.jsx";
import Contact from "./pages/Contact.jsx";
import Community from "./pages/Community.jsx";
import Stories from "./pages/Stories.jsx";
import Rewards from "./pages/Rewards.jsx";
import Partners from "./pages/Partners.jsx";
import Payment from "./pages/Payment.jsx";
import About from "./pages/About.jsx";
import LoanForm from "./pages/LoanForm.jsx";
import Ticket from "./pages/Ticket.jsx";
import Catalog from "./pages/Catalog.jsx";
import HelpChoose from "./pages/HelpChoose.jsx";
import Reviews from "./pages/Reviews.jsx";
import NotFound from "./pages/NotFound.jsx";

/** If a page loaded on demand fails (an old tab after a new version went live, or a dropped connection), show a way out
    instead of letting the error take down the whole store. */
class PageBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="container page-failed" style={{ padding: "96px 24px", display: "grid", gap: 12, justifyItems: "start" }}>
        <h1 style={{ fontSize: 32, lineHeight: "40px", fontWeight: 700 }}>{t("This page didn't load.")}</h1>
        <p className="muted">{t("Refresh to load the latest version of the store.")}</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>{t("Refresh")}</button>
          <a href="#/" className="btn-soft">{t("Back to the store")}</a>
        </div>
      </section>
    );
  }
}

/** Shown when Black Friday ends while the page is open: prices on screen are the old ones until the visitor refreshes. */
function SaleEnded() {
  const [on, setOn] = useState(() => typeof window !== "undefined" && !!window.__saleEnded);
  useEffect(() => { const f = () => setOn(true); window.addEventListener("onelaser:sale-ended", f); return () => window.removeEventListener("onelaser:sale-ended", f); }, []);
  if (!on) return null;
  return (
    <div className="sale-ended" role="status">
      <span>{t("Black Friday has ended, so prices have changed. Refresh to see today's prices; your checkout details stay filled in.")}</span>
      <button type="button" onClick={() => window.location.reload()}>{t("Refresh prices")}</button>
    </div>
  );
}

function Page({ path, query }) {
  const [, section, handle] = path.split("/");
  if (section === "collections" && !handle) return <Catalog />;
  if (section === "404") return <NotFound />;
  if (section === "pages" && handle === "help-me-choose") return <HelpChoose />;
  if (section === "pages" && handle === "reviews") return <Reviews />;
  if (section === "collections" && handle) return <Collection key={handle} handle={handle} />;
  if (section === "products" && (MATERIALS[handle] || ROTARIES[handle] || ACCESSORIES[handle])) return <Supply handle={handle} />; // the new material and accessory pages
  if (section === "products" && handle) return <Product handle={handle} />;
  if (section === "search") return <Collection key={`s-${query.get("q")}`} search={query.get("q") || ""} />;
  if (section === "compare") return <Compare />;
  if (section === "pages" && handle === "sales-consultation") return <Consult />;
  if (section === "pages" && handle === "laser-cutter-engraving-settings-for-different-materials") return <Settings />; // laser settings per material, same address as the store
  if (section === "pages" && handle === "after-sales-service") return <Ticket />;
  if (section === "pages" && handle === "contact-us") return <Contact />; // the three Support pages, same addresses as the store
  if (section === "pages" && handle === "laser-engraving-community") return <Community />;
  if (section === "pages" && handle === "testimonials") return <Stories />;
  if (section === "pages" && handle === "onelaser-rewards") return <Rewards />;
  if (section === "pages" && handle === "partners") return <Partners />;
  if (section === "pages" && handle === "financing") return <Finance />;
  if (section === "pages" && handle === "payment-methods") return <Payment />;
  if (section === "pages" && handle === "about-us") return <About />;
  if (section === "pages" && handle === "onelaser-loan-form") return <LoanForm />;
  if (section === "find-my-machine") return <FinderFlow page />; // Figma 4-question version, to compare with the home finder
  if (section === "wiki") return <PageBoundary key={path}><Suspense fallback={<div className="page-loading" style={{ minHeight: "70vh" }} />}><Wiki rest={path.slice("/wiki".length)} query={query} /></Suspense></PageBoundary>; // Product Knowledge Base, later 1laser.com/wiki
  if (section === "cart") return <Cart />;
  return <Home />;
}

/* Popups over the current page, so the visitor never loses their place:
   - "finder": "Find my machine" in the header, the listing banner, the assistant (same finder card as the home page);
   - "financing": the payment estimate, started on the cart total or a machine ({ h, amount });
   - "book": the free-call time picker from the booking page;
   - "reviews": the owners' reviews behind the score, and "trustpilot" from there.
   Opened with openPopup() (lib.js); a link to another page inside closes it, even one pointing at the page underneath. */
function Popup({ path }) {
  const [p, setP] = useState(null);
  useEffect(() => {
    const onPopup = (e) => setP(e.detail);
    const onFinder = () => setP({ kind: "finder" });
    window.addEventListener("onelaser:popup", onPopup);
    window.addEventListener("onelaser:finder-open", onFinder);
    return () => { window.removeEventListener("onelaser:popup", onPopup); window.removeEventListener("onelaser:finder-open", onFinder); };
  }, []);
  useEffect(() => setP(null), [path]);
  if (!p) return null;
  const close = () => setP(null);
  if (p.kind === "trustpilot") return <ReviewsDialog onClose={close} />;
  return (
    <div onClickCapture={(e) => e.target.closest?.('a[href^="#/"]:not([data-popup])') && setTimeout(close)}>
      <TrustDialog key={p.kind} kind={p.kind} start={p} onClose={close} onTrustpilot={() => setP({ kind: "trustpilot" })} onBook={() => setP({ kind: "book" })}>{p.kind === "book" ? <BookPopup /> : p.kind === "policy" ? <PolicyBody page={p.page} /> : null}</TrustDialog>
    </div>
  );
}
function BookPopup() {
  return <div className="tdlg-book"><Booking /></div>;
}

export default function App() {
  const { path, query } = useRoute();
  const lang = useLang(); // every t() call re-reads the language on re-render
  return (
    <CartProvider>
      <SaleEnded />
      {path === "/checkout" ? (
        <>
          <Checkout key={lang} />
          <Popup path={path} />
        </>
      ) : (
        <>
          <Header path={path} lang={lang} />
          <main key={`main-${lang}`}><Page path={path} query={query} /></main>
          <Footer key={`footer-${lang}`} />
          <Popup path={path} />
          {path !== "/cart" && <CartDrawer />}
          {/* Shopping assistant while people are choosing (home, product, collection, search, compare).
              Left out of the single-goal pages: booking, financing, cart and checkout. */}
          {/^\/($|products\/|collections\/|search|compare)/.test(path) && <Assistant key={path.split("/")[2] || "site"} words={/^\/($|collections\/)/.test(path)} product={path.startsWith("/products/") ? byHandle[path.split("/")[2]] : null} />}
        </>
      )}
    </CartProvider>
  );
}
