/* The pages drawn ahead of time for the theme (scripts/shopify-theme.mjs), so a visitor sees the page before the
   page script has loaded. No prices and no clock in here: see PRERENDER in shop.js. */
import { renderToStaticMarkup } from "react-dom/server";
import { Footer, Header } from "../components/Chrome.jsx";
import Home from "../pages/Home.jsx";
import Settings from "../pages/Settings.jsx";
import Contact from "../pages/Contact.jsx";
import Community from "../pages/Community.jsx";
import Stories from "../pages/Stories.jsx";
import Rewards from "../pages/Rewards.jsx";
import Partners from "../pages/Partners.jsx";
import Finance from "../pages/Finance.jsx";
import Payment from "../pages/Payment.jsx";
import About from "../pages/About.jsx";
import LoanForm from "../pages/LoanForm.jsx";
import Ticket from "../pages/Ticket.jsx";
import HelpChoose from "../pages/HelpChoose.jsx";
import Reviews from "../pages/Reviews.jsx";
import Catalog from "../pages/Catalog.jsx";
import NotFound from "../pages/NotFound.jsx";
import { FIN_APR, FIN_MONTHS, perMonth } from "../lib.js";
import { addOns, DRAWER_FINAL_SALE, DRAWER_MATERIALS, DRAWER_FIRST, DRAWER_MACHINES, nav, promo, saleOn } from "../data/site.js";
import { ownPath, SHOP_COPY, shopUrl } from "./shop.js";
import { SHIP_DAYS } from "../data/shipping.js";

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
  settings: renderToStaticMarkup(<Settings />), // the laser settings page (sections/os26-settings.liquid)
  // the Support pages (sections/os26-info.liquid): contact, community, testimonials, rewards, partners
  info: { financing: renderToStaticMarkup(<Finance />), payment: renderToStaticMarkup(<Payment />), about: renderToStaticMarkup(<About />), loan: renderToStaticMarkup(<LoanForm />), contact: renderToStaticMarkup(<Contact />), ticket: renderToStaticMarkup(<Ticket />), community: renderToStaticMarkup(<Community />), stories: renderToStaticMarkup(<Stories />), rewards: renderToStaticMarkup(<Rewards />), partners: renderToStaticMarkup(<Partners />), choose: renderToStaticMarkup(<HelpChoose />), reviews: renderToStaticMarkup(<Reviews />), catalog: renderToStaticMarkup(<Catalog />), notfound: renderToStaticMarkup(<NotFound />) },
  // the cart drawer's additions (scripts/shopify-theme.mjs writes snippets/os26-cart-*.liquid from these)
  drawer: { addOns, first: DRAWER_FIRST, machines: DRAWER_MACHINES, returns: SHOP_COPY.returnsPromise, process: SHIP_DAYS.process, finalSale: DRAWER_FINAL_SALE, materials: DRAWER_MATERIALS },
});
