import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { t, tf } from "../i18n.js";
import { go, img, isTopDialog, lockScroll, useFocusTrap } from "../lib.js";
import { dialogOpen } from "../dialogs.js";
import { useCart } from "../cart.jsx";
import { SHOP, layer } from "../shopify/shop.js";
import { costLines, shippingOf } from "../shopify/costs.js";
import { shipWords, shipsOf } from "../shopify/cartux.js";
import { settleNotes } from "../shopify/preorder.js";
import { Icon, usd } from "./ui.jsx";

/* The cart sliding in from the right after "Add to Cart" on the redesign's own pages, as the old theme's drawer does on
   machine pages. It opens on "os26:cart-added" (shopify/cart.js once the store has the item; cart.jsx in the preview),
   unless another popup of ours is open: then the small "Added" message answers instead (shopify/cart.js). In the store
   it lists what /cart.js holds; in the preview the demo cart. Buying itself happens on the store's cart and checkout. */
const fromStore = (cart) => ({
  count: cart.item_count,
  subtotal: cart.items_subtotal_price / 100,
  items: (cart.items || []).map((i) => ({ key: i.key, name: i.product_title, option: i.variant_title, qty: i.quantity, total: i.final_line_price / 100, pic: i.image, ships: shipsOf(i) })),
});

export default function CartDrawer() {
  const local = useCart();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [cart, setCart] = useState(null);
  const [ship, setShip] = useState(null); // { of: the store's cart, cents }
  const box = useRef(null);
  const turn = useRef(0); // each reading of the cart has its number: a slower, older one changes nothing
  const [stale, setStale] = useState(false); // the cart could not be read again: what is listed may be old
  useEffect(() => {
    window.__os26Drawer = true; // shopify/cart.js: the drawer answers an add, no message needed
    const on = async (e) => {
      if (dialogOpen() && !box.current) return;
      if (SHOP) {
        const mine = (turn.current += 1); // newer than any reading still on its way
        const c = e.detail?.cart?.items ? e.detail.cart : await fetch("/cart.js", { headers: { Accept: "application/json" }, cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        if (mine !== turn.current) { setOpen(true); return; } // a newer reading fills the list
        setReading(false);
        setStale(!c); // could not be read: the list may be old, the drawer says so
        if (!c) return;
        setCart({ ...fromStore(c), raw: c });
        setShip({ of: c });
        settleNotes(c).then((n) => n.changed && setCart((now) => (now?.raw === c ? { ...fromStore(n.cart), raw: c } : now))); // more than in stock: the line says how many wait
        shippingOf(c).then((cents) => setShip((s) => (s?.of === c ? { of: c, cents } : s)));
      }
      setOpen(true);
    };
    document.addEventListener("os26:cart-added", on);
    return () => { window.__os26Drawer = false; document.removeEventListener("os26:cart-added", on); };
  }, []);
  /* The cart may have changed in another tab: coming back to this one, the open list is read again, and Check out waits for it. */
  const [reading, setReading] = useState(false);
  useEffect(() => {
    if (!open || !SHOP) return undefined;
    const back = async () => {
      if (document.visibilityState !== "visible") return;
      const mine = (turn.current += 1);
      setReading(true);
      const c = await Promise.race([fetch("/cart.js", { headers: { Accept: "application/json" }, cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null), new Promise((r) => { setTimeout(r, 8000); })]);
      if (mine !== turn.current) return; // a newer reading is under way and unlocks Checkout itself
      setStale(!c);
      if (c && !c.item_count) setOpen(false); // emptied there
      else if (c) { setCart({ ...fromStore(c), raw: c }); setShip({ of: c }); shippingOf(c).then((cents) => setShip((s) => (s?.of === c ? { of: c, cents } : s))); }
      setReading(false);
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [open]);
  useFocusTrap(box, open);
  useEffect(() => {
    if (!open) return undefined;
    const unlock = lockScroll();
    const esc = (e) => e.key === "Escape" && isTopDialog(box.current) && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => { unlock(); window.removeEventListener("keydown", esc); };
  }, [open]);
  if (!open) return null;
  const shown = SHOP ? cart : { count: local.count, subtotal: local.subtotal, items: local.items.map((i) => ({ key: i.variantId, name: i.product.name, option: i.variant.title, qty: i.qty, total: i.total, pic: i.variant.image || i.product.images[0] })).reverse() };
  if (!shown) return null;
  const cost = SHOP && ship ? costLines(ship.of, ship.cents) : null;
  return createPortal(
    <div className="cd-wrap" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <aside ref={box} className="cd" role="dialog" aria-modal="true" aria-label={t("Your cart")}>
        <div className="cd-head">
          <p><Icon name="check" size={20} />{t("Added to your cart.")}</p>
          <button type="button" className="cd-x" aria-label={t("Close")} onClick={() => setOpen(false)}><Icon name="close" size={22} /></button>
        </div>
        <ul className="cd-list">
          {shown.items.map((i) => (
            <li key={i.key}>
              {i.pic ? <img src={img(i.pic, 160)} alt="" /> : <span />}
              <div><b>{i.name}</b>{i.option && i.option !== "Default Title" && <small>{i.option}</small>}<small>{tf("Qty {n}", { n: i.qty })}</small>{i.ships != null && <small className="cd-pre"><b>{t("Pre-order")}</b> {i.ships && shipWords(i.ships, tf)}</small>}</div>
              <em>{usd(i.total)}</em>
            </li>
          ))}
        </ul>
        <div className="cd-foot">
          <p className="cd-sum"><span>{shown.count === 1 ? t("Subtotal (1 item)") : tf("Subtotal ({n} items)", { n: shown.count })}</span><b>{usd(shown.subtotal)}</b></p>
          {cost ? (
            <>
              {ship.of.items_subtotal_price > ship.of.total_price && <p className="cd-cost"><span>{t("Discount")}</span><b>−{usd((ship.of.items_subtotal_price - ship.of.total_price) / 100)}</b></p>}
              <p className="cd-cost"><span>{t("Shipping")}{cost.where && <small>{cost.where}</small>}</span><b className={cost.free ? "os26-free" : undefined}>{cost.shipping}</b></p>
              <p className="cd-cost"><span>{t("Sales tax")}</span><b>{cost.tax}</b></p>
              {cost.total && <p className="cd-sum cd-all"><span>{t("Total before tax")}</span><b>{cost.total}</b></p>}
              {cost.note && <p className="cd-tax">{cost.note}</p>}
            </>
          ) : <p className="cd-tax">{t("Taxes and shipping are calculated at checkout.")}</p>}
          <div className="cd-btns">
            <button type="button" className="buy" onClick={() => go("/cart")}>{t("View cart")}</button>
            {!stale && <button type="button" className="buy-now" disabled={leaving || reading} onClick={() => { setLeaving(true); setTimeout(() => setLeaving(false), 10000); go("/checkout"); }}>{leaving ? t("Opening checkout…") : t("Checkout")}</button>} {/* not over an old list: the cart page reads it anew */}
          </div>
          <button type="button" className="cd-more" onClick={() => setOpen(false)}>{t("Keep shopping")}</button>
        </div>
      </aside>
    </div>,
    layer(),
  );
}
