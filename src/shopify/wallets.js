/* Shop Pay, Amazon Pay, PayPal, Google Pay under Check out in the drawer. A page that was opened with an empty cart does not have their
   script, and nobody loads it later: the first thing somebody added from a list showed "Or pay faster with" and nothing under it.
   (Their places come with the drawer itself, as long as it is asked for without "Accept: application/json": askSections in oldtheme.js.) */
const SRC = "/cdn/shopifycloud/portable-wallets/latest/portable-wallets.en.js";

/** The script that draws the buttons: once, and never when the page has it. */
export function walletScript(doc = document, win = window) {
  if (!doc.head || win.customElements?.get("shopify-accelerated-checkout-cart") || doc.querySelector('script[src*="/portable-wallets/"]')) return false;
  const s = doc.createElement("script");
  s.type = "module"; s.crossOrigin = "anonymous"; s.src = SRC;
  s.onerror = () => s.remove(); // no signal: the next thing added tries again
  doc.head.append(s);
  return true;
}
