/* The pages drawn ahead of time for the theme (scripts/shopify-theme.mjs), so a visitor sees the page before the
   page script has loaded. No prices and no clock in here: see PRERENDER in shop.js. */
import { renderToStaticMarkup } from "react-dom/server";
import { Footer, Header } from "../components/Chrome.jsx";
import Home from "../pages/Home.jsx";
import { FIN_APR, FIN_MONTHS, perMonth } from "../lib.js";
import { nav, promo, saleOn } from "../data/site.js";
import { ownPath, shopUrl } from "./shop.js";

/* Where the Support menu leads inside the store (for the build's "nothing of the live menu is missing" check). */
const support = nav.find((n) => n.groups);
const menuLinks = [...support.groups.flatMap((g) => g.tiles.map((x) => x.to)), ...support.contact.map((c) => c[1])].map((u) => ownPath(u) || (/^https?:/.test(u) ? u : shopUrl(u)));

export const draw = () => ({
  saleOn,
  menuLinks,
  endsAt: promo.endsAt,
  monthly: { factor: perMonth(1), apr: FIN_APR, months: FIN_MONTHS },
  headerHome: renderToStaticMarkup(<Header path="/" />),
  header: renderToStaticMarkup(<Header path="/collections" />),
  home: renderToStaticMarkup(<Home />),
  footer: renderToStaticMarkup(<Footer />),
});
