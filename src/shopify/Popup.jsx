import { useEffect, useState } from "react";
import { ReviewsDialog, TrustDialog } from "../pages/Home.jsx";
import { Booking } from "../pages/Consult.jsx";
import Quote from "../components/Quote.jsx";

/* Popups over the page: "finder" (Find my machine), "financing" (payment estimate), "book" (the store's own booking
   calendar, as on the booking page), "quote" (a written quote for a machine or the cart), "reviews" (behind the owners' score) and "trustpilot" (from there). */
export default function Popup({ first = null }) {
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
  useEffect(() => { if (first) setP(first); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- asked for before this code was here (src/shopify/entry.jsx, Popups)
  if (!p) return null;
  if (p.kind === "trustpilot") return <ReviewsDialog onClose={() => setP(null)} />;
  return <TrustDialog key={p.kind} kind={p.kind} start={p} onClose={() => setP(null)} onTrustpilot={() => setP({ kind: "trustpilot" })} onBook={() => setP({ kind: "book" })}>{p.kind === "book" ? <div className="tdlg-book"><Booking /></div> : p.kind === "quote" ? <Quote start={p} /> : null}</TrustDialog>;
}
