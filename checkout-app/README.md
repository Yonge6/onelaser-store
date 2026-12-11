# OneLaser checkout blocks

A small Shopify app with one checkout UI extension: OneLaser's blocks on the **thank-you page** after a machine order
(what happens next, the crate checklist, getting ready, help from an engineer). Accessory-only orders keep Shopify's page.

- Words and rules: `extensions/after-order/src/content.js` (sources listed at the top; shipping days must match
  `SHIP_DAYS` in `src/data/shipping.js`, checked by `scripts/check-ship-days.mjs`).
- Layout: `extensions/after-order/src/ThankYou.jsx` (Polaris web components; checkout branding sets the colours).
- Tests: `npm test` (content for each machine family, and that every icon is one checkout allows).
- Day ranges are shown only when both are known: the shipping state (lower 48) and that every machine was in stock
  (what is left of it after the order, read with `unauthenticated_read_product_inventory`). Otherwise the page points to
  the order confirmation email and the Shipping or Pre-order & Backorder Policy. The address needs protected customer
  data access (shipping address), requested in the Dev Dashboard.

Going live (each step needs the store owner's OK):
1. `shopify app config link` creates the app in the Dev Dashboard and fills `client_id` (sign-in in the browser).
2. `shopify app dev` previews the block on a dev store's checkout. Place test orders: XRF default option, training
   already in the order, a Hawaii address, a backordered machine, accessories only.
3. `shopify app deploy` uploads a version; install the app on 1laser.com.
4. Settings → Checkout → Customize → Thank you page: add "OneLaser after-order guide" under the order confirmation,
   then Save. Saving makes it live for every order.
