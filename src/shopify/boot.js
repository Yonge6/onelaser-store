/* The first file of the page script (assets/os26-app.js). On a slow phone line the whole script in one file (276 KB packed) took
   over 12 s, and nothing on the page answered until then (measured 12-23). So it comes in parts:
   - os26-core.js: menu, footer, cart and everything else each page needs (src/shopify/entry.jsx and what it imports);
   - the code of the page that is open, asked for at the same moment;
   - popups, the assistant, the comparison and the owners' reviews: once the page works, or at once when somebody asks.
   Only this file knows the parts; entry.jsx gets them handed over. Nothing may import this file: the store adds a version to its
   address, so a second address of it would start the page twice (scripts/shopify-theme.mjs checks that). */

/* A part is fetched once. When it fails (a weak signal), it is asked for twice more before giving up; the next request starts afresh. */
export const part = (get, wait = (ms) => new Promise((r) => setTimeout(r, ms))) => {
  let on = null;
  return () => {
    on ||= get().catch(() => wait(800).then(get)).catch(() => wait(2500).then(get)).catch((e) => { on = null; throw e; });
    return on;
  };
};

export const PAGES = {
  home: () => import("../pages/Home.jsx"),
  consult: () => import("../pages/Consult.jsx"),
  settings: () => import("../pages/Settings.jsx"),
  financing: () => import("../pages/Finance.jsx"),
  payment: () => import("../pages/Payment.jsx"),
  about: () => import("../pages/About.jsx"),
  loan: () => import("../pages/LoanForm.jsx"),
  contact: () => import("../pages/Contact.jsx"),
  ticket: () => import("../pages/Ticket.jsx"),
  community: () => import("../pages/Community.jsx"),
  stories: () => import("../pages/Stories.jsx"),
  rewards: () => import("../pages/Rewards.jsx"),
  partners: () => import("../pages/Partners.jsx"),
  choose: () => import("../pages/HelpChoose.jsx"),
  reviews: () => import("../pages/Reviews.jsx"),
  catalog: () => import("../pages/Catalog.jsx"),
  notfound: () => import("../pages/NotFound.jsx"),
  search: () => import("../pages/Search.jsx"),
  collection: () => import("../pages/Collection.jsx"),
  product: () => import("../pages/Supply.jsx"),
};
/** Which of them this page is, from what the theme printed (window.__OS26__); "" on a page of the old theme. */
export const pageKey = (d, place) => (!place ? "" : PAGES[d.page] ? d.page : d.collection ? "collection" : d.product ? "product" : "");

if (typeof window !== "undefined" && typeof document !== "undefined" && document.head) {
  const key = pageKey(window.__OS26__ || {}, document.getElementById("os26-page"));
  const parts = {
    page: key ? part(PAGES[key]) : null,
    popup: part(() => import("./Popup.jsx")),
    assistant: part(() => import("../components/Assistant.jsx")),
    compare: part(() => import("../components/CompareMachines.jsx")),
    reviews: part(() => import("../components/PdpReviews.jsx")),
  };
  parts.page?.().catch(() => {}); // now, side by side with the core
  part(() => import("./entry.jsx"))().then((m) => m.run(parts, key));
}
