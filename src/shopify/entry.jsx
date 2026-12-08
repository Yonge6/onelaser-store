/* Entry of the redesign inside the 1laser.com theme (layout "os26"). One React tree for menu, page and footer, as in
   App.jsx, minus what the theme does not carry yet (product, cart, comparison, booking, knowledge base, assistant). */
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-800.css";
import "@fontsource/poppins/latin-900.css";
import "../styles.css";
import "./shop.css";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Footer, Header } from "../components/Chrome.jsx";
import Home, { TrustDialog } from "../pages/Home.jsx";
import Collection from "../pages/Collection.jsx";
import { CONSULT_URL, collectionKey, shopData } from "./shop.js";

/* Popups over the page: "finder" (Find my machine) and "financing" (payment estimate). Booking is the store's own page. */
function Popup() {
  const [p, setP] = useState(null);
  useEffect(() => {
    const onPopup = (e) => setP(e.detail);
    const onFinder = () => setP({ kind: "finder" });
    window.addEventListener("onelaser:popup", onPopup);
    window.addEventListener("onelaser:finder-open", onFinder);
    return () => { window.removeEventListener("onelaser:popup", onPopup); window.removeEventListener("onelaser:finder-open", onFinder); };
  }, []);
  if (!p) return null;
  return <TrustDialog key={p.kind} kind={p.kind} start={p} onClose={() => setP(null)} onBook={() => window.location.assign(CONSULT_URL)} />;
}

function ShopApp() {
  const d = shopData();
  const home = d.page === "home";
  return (
    <>
      <Header path={home ? "/" : window.location.pathname} />
      <main>{home ? <Home /> : d.collection ? <Collection handle={collectionKey(d.collection.handle)} shop={d.collection} /> : null}</main>
      <Footer />
      <Popup />
    </>
  );
}

/* While the new pages are alternate templates ("?view=os26"), links between them keep that view, so the whole new
   flow can be clicked through in a theme preview. Once they are the store's default templates this does nothing. */
const view = shopData().view;
if (view) {
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || a.target === "_blank") return;
    const u = new URL(a.href, window.location.href);
    if (u.origin !== window.location.origin || !(u.pathname === "/" || u.pathname.startsWith("/collections/")) || u.searchParams.has("view")) return;
    u.searchParams.set("view", view);
    a.href = u.pathname + u.search + u.hash;
  }, true);
}

const el = document.getElementById("os26-root");
if (el) {
  /* The page was drawn ahead of time and is usable before this script arrives. Whatever the visitor already typed there
     (the newsletter e-mail) and where the cursor was is carried over to the live page. */
  const typed = [...el.querySelectorAll("input[name]:not([type=hidden]), textarea[name], select[name]")].filter((f) => f.value).map((f) => [f.name, f.value]);
  const active = document.activeElement;
  const focus = active && el.contains(active) && active.name ? [active.name, active.selectionStart, active.selectionEnd] : null;
  const root = createRoot(el);
  flushSync(() => root.render(<ShopApp />)); // in one go, so the pre-rendered page is swapped without a blank frame
  for (const [name, value] of typed) { const f = el.querySelector(`[name="${CSS.escape(name)}"]`); if (f && !f.value) f.value = value; }
  if (focus) { const f = el.querySelector(`[name="${CSS.escape(focus[0])}"]`); if (f) { f.focus({ preventScroll: true }); try { f.setSelectionRange(focus[1], focus[2]); } catch { /* not a text field */ } } }
  document.documentElement.classList.add("os26-on");
}
