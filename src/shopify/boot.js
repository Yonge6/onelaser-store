/* The first file of the page script (assets/os26-app.js). On a slow phone line the whole script in one file (276 KB packed) took
   over 12 s, and nothing on the page answered until then (measured 12-23). So it comes in parts:
   - os26-core.js: menu, footer, cart and everything else each page needs (src/shopify/entry.jsx and what it imports);
   - the code of the page that is open, asked for at the same moment;
   - popups, the assistant, the comparison and the owners' reviews: once the page works, or at once when somebody asks.
   Only this file knows the parts; entry.jsx gets them handed over. Nothing may import this file: the store adds a version to its
   address, so a second address of it would start the page twice (scripts/shopify-theme.mjs checks that). */

const rest = (ms) => new Promise((r) => setTimeout(r, ms));

/* Which files each part needs, itself included: { "os26-part-popup.js": ["os26-part-popup.js", "os26-core.js", …] }. The theme build
   writes it here (scripts/shopify-theme.mjs). */
const FILES = "@@27@@";
const filesOf = (get) => { // the part's own file, as the build wrote it into its import()
  const own = /os26-[\w-]+\.js/.exec(String(get))?.[0];
  return (own && FILES[0] !== "@" && JSON.parse(FILES)[own]) || [];
};

/* One file into the browser's store. A line that hangs is given up after a while and asked again. */
export const store = async (file, base = import.meta.url, ask = fetch) => {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 45000);
  try {
    const r = await ask(new URL(`./${file}`, base), { signal: stop.signal });
    if (!r.ok) throw new Error(`${file}: ${r.status}`);
    await r.arrayBuffer(); // to its end, or it is not kept
  } finally { clearTimeout(timer); }
};

/* Several parts need the same files (all of them the core): each is fetched once. */
const got = new Map();
const kept = (file) => {
  if (!got.has(file)) got.set(file, store(file).catch((e) => { got.delete(file); throw e; }));
  return got.get(file);
};

/* A part is fetched once; when that fails (a weak signal), twice more before giving up, or for as long as it takes (keepOn: what the page
   cannot work without). The next request starts afresh. Its files are fetched first and only then run: some browsers remember a
   failed import() for the whole visit, so asking for the same part again never worked, even with the signal back (gpt-review 12-23). */
export const part = (get, { wait = rest, keepOn = false, files = filesOf(get), load = kept } = {}) => {
  let on = null;
  const once = () => Promise.all(files.map(load)).then(get);
  const run = async () => {
    for (let n = 1; ; n += 1) {
      try { return await once(); } catch (e) { if (n >= 3 && !keepOn) throw e; }
      await wait(n === 1 ? 800 : n === 2 ? 2500 : 8000);
    }
  };
  return () => {
    on ||= run().catch((e) => { on = null; throw e; });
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
export const pageKey = (d, place) => (!place ? "" : Object.prototype.hasOwnProperty.call(PAGES, d.page) ? d.page : d.collection ? "collection" : d.product ? "product" : "");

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
  part(() => import("./entry.jsx"), { keepOn: true })().then((m) => m.run(parts, key));
}
