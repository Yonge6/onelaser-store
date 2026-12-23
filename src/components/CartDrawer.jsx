import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { t, tf } from "../i18n.js";
import { go, img, isTopDialog, lockScroll, useFocusTrap } from "../lib.js";
import { dialogOpen } from "../dialogs.js";
import { useCart } from "../cart.jsx";
import { Icon, usd } from "./ui.jsx";

/* The demo cart sliding in after "Add to Cart" on the preview site only (App.jsx, "os26:cart-added" from cart.jsx). In the
   store every page has the theme's own cart drawer instead (snippets/os26-cart-drawer.liquid, src/shopify/oldtheme.js), so the
   cart is one and the same everywhere (the user, 12-23). */
export default function CartDrawer() {
  const cart = useCart();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const on = () => { if (!dialogOpen() || box.current) setOpen(true); };
    document.addEventListener("os26:cart-added", on);
    return () => document.removeEventListener("os26:cart-added", on);
  }, []);
  useFocusTrap(box, open);
  useEffect(() => {
    if (!open) return undefined;
    const unlock = lockScroll();
    const esc = (e) => e.key === "Escape" && isTopDialog(box.current) && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => { unlock(); window.removeEventListener("keydown", esc); };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="cd-wrap" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <aside ref={box} className="cd" role="dialog" aria-modal="true" aria-label={t("Your cart")}>
        <div className="cd-head">
          <p><Icon name="check" size={20} />{t("Added to your cart.")}</p>
          <button type="button" className="cd-x" aria-label={t("Close")} onClick={() => setOpen(false)}><Icon name="close" size={22} /></button>
        </div>
        <ul className="cd-list">
          {[...cart.items].reverse().map((i) => {
            const pic = i.variant.image || i.product.images[0];
            return (
              <li key={i.variantId}>
                {pic ? <img src={img(pic, 160)} alt="" /> : <span />}
                <div><b>{i.product.name}</b>{i.variant.title && i.variant.title !== "Default Title" && <small>{i.variant.title}</small>}<small>{tf("Qty {n}", { n: i.qty })}</small></div>
                <em>{usd(i.total)}</em>
              </li>
            );
          })}
        </ul>
        <div className="cd-foot">
          <p className="cd-sum"><span>{cart.count === 1 ? t("Subtotal (1 item)") : tf("Subtotal ({n} items)", { n: cart.count })}</span><b>{usd(cart.subtotal)}</b></p>
          <p className="cd-tax">{t("Taxes and shipping are calculated at checkout.")}</p>
          <div className="cd-btns">
            <button type="button" className="buy" onClick={() => go("/cart")}>{t("View cart")}</button>
            <button type="button" className="buy-now" onClick={() => go("/checkout")}>{t("Checkout")}</button>
          </div>
          <button type="button" className="cd-more" onClick={() => setOpen(false)}>{t("Keep shopping")}</button>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
