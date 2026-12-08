/* The pages drawn ahead of time for the theme (scripts/shopify-theme.mjs), so a visitor sees the page before the
   page script has loaded. No prices and no clock in here: see PRERENDER in shop.js. */
import { renderToStaticMarkup } from "react-dom/server";
import { Footer, Header } from "../components/Chrome.jsx";
import Home from "../pages/Home.jsx";
import { FIN_APR, FIN_MONTHS, perMonth } from "../lib.js";
import { promo, saleOn } from "../data/site.js";

export const draw = () => ({
  saleOn,
  endsAt: promo.endsAt,
  monthly: { factor: perMonth(1), apr: FIN_APR, months: FIN_MONTHS },
  headerHome: renderToStaticMarkup(<Header path="/" />),
  header: renderToStaticMarkup(<Header path="/collections" />),
  home: renderToStaticMarkup(<Home />),
  footer: renderToStaticMarkup(<Footer />),
});
