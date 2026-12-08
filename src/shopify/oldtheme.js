/* Pages of the old theme that carry only the new menu and footer (layout/theme.liquid + snippets/os26-chrome.liquid).
   The old theme keeps its own cart there (the drawer, the cart page, the product page's "Add to cart"); this file keeps
   the old cart and the new menu telling the same story. Nothing here runs on the redesign's own pages. */
import { OLD_PAGE } from "./shop.js";

const drawer = () => (OLD_PAGE() ? document.querySelector("cart-drawer") : null);
/* The old theme rewrites its cart icon after every change of the cart. On these pages that icon is a hidden stand-in
   with the same id (snippets/os26-chrome.liquid), which also opens the drawer when it is clicked (assets/cart-drawer.js). */
const oldIcon = () => document.getElementById("cart-icon-bubble");

/** True when adding from the new menu is answered by the old theme's cart drawer sliding in (so no message of ours is needed). */
export const oldDrawerAnswers = () => typeof drawer()?.renderContents === "function";

/** The cart symbol of the new menu: on an old page with a cart drawer it opens that drawer, as the old symbol did. */
export function openOldCart(e) {
  const icon = drawer() && oldIcon();
  if (!icon) return; // no drawer on this page (the cart page itself, or one of the redesign's pages): the link goes to the cart
  e.preventDefault();
  icon.click();
}

/** Keeps both sides up to date. "refresh" reads the store's cart again for the new menu's count. */
export function bridgeOldTheme(refresh) {
  if (!OLD_PAGE()) return;
  // The old theme changed the cart (product page, drawer, cart page) → the count in the new menu.
  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = setTimeout(refresh, 150); };
  const icon = oldIcon();
  if (icon) new MutationObserver(soon).observe(icon, { childList: true, subtree: true, characterData: true });
  if (typeof window.subscribe === "function") window.subscribe("cart-update", soon); // assets/pubsub.js of the old theme
  // The new menu changed the cart (an "Add to cart" in the menu) → the old theme's drawer, or the cart page itself.
  document.addEventListener("os26:cart-added", async (e) => {
    if (document.querySelector("cart-items:not(cart-drawer-items)")) { window.location.reload(); return; } // the cart page lists the cart itself
    const d = drawer();
    if (typeof d?.renderContents !== "function") return;
    try {
      const r = await fetch(`${window.Shopify?.routes?.root || "/"}?sections=cart-drawer,cart-icon-bubble`, { headers: { Accept: "application/json" } });
      if (!r.ok) return;
      const sections = await r.json();
      if (typeof sections?.["cart-drawer"] !== "string") return;
      d.classList.remove("is-empty");
      d.renderContents({ id: e.detail?.variantId, sections }); // the theme's own way of showing what was added
    } catch { /* the drawer shows the cart the next time the page loads */ }
  });
}
