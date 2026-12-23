import { useEffect, useMemo, useRef, useState } from "react";
import { t, tf } from "../i18n.js";
import { asset, frontImg, img, money, products } from "../lib.js";
import { MACHINE_FITS, collections, fits, saleOn, soon } from "../data/site.js";
import { AddButton, Icon, Link } from "../components/ui.jsx";
import { glanceRows } from "../components/Glance.jsx";
import { goToFinder } from "../components/goToFinder.js";
import CompareMachines, { comparable } from "../components/CompareMachines.jsx";
import { jobFit } from "../data/compare.js";
import { PRERENDER, SHOP, hasOwnCollection } from "../shopify/shop.js";
import { LIST_LEAD, LIST_PICS, LIST_SERIES, LIST_TILES, TILE_OF } from "../data/listPages.js";
import { SERIES_COPY } from "../data/site.js";
import { Crumb } from "./supportParts.jsx";
import Clearance from "./Clearance.jsx";
import { findProducts, kindWords } from "../components/findProducts.js";
import "../list.css";

/* Categories shown as links: inside the theme only those that are a real store collection. */
const real = ([, h]) => !SHOP || hasOwnCollection(h);

/* Machine filters in buyers' terms (what you'll make, how big, how much), worked out from the catalog specs. */
const area = (p) => { const n = (p.specs?.["Work area"] || "").match(/[\d.]+/g); return p.series === "vertigo" || !n ? null : [parseFloat(n[0]), parseFloat(n[1])]; };
const src = (p) => p.specs?.["Laser source"] || "";
const JOBS = [
  ["cut", "Cutting wood & acrylic", (p) => /Glass|70W RF/.test(src(p))],
  ["detail", "Fine engraving & photos", (p) => parseInt((p.specs?.["Max resolution"] || "").replace(/,/g, ""), 10) >= 2000],
  ["round", "Tumblers (built-in rotary)", (p) => p.series === "vertigo"],
  ["metal", "Coated & anodized metal", (p) => /RF/.test(src(p))],
];
// "Largest piece": machines whose bed holds a piece that size, either way round (same 0.6 in allowance as the finder)
const holds = ([w, h]) => (p) => { const a = area(p); return !!a && ((a[0] >= w - 0.6 && a[1] >= h - 0.6) || (a[0] >= h - 0.6 && a[1] >= w - 0.6)); };
const SIZES = [
  ["s", "Up to 12 × 12 in", holds([12, 12])],
  ["m", "Up to 24 × 12 in", holds([24, 12])],
  ["l", "Up to 36 × 24 in", holds([36, 24])],
  ["xl", "Up to 51 × 35 in", holds([51, 35])],
  ["xxl", "Up to 63 × 39 in", holds([63, 39])],
];
const BUDGETS = [
  ["low", "Under $5,000", (p) => p.price < 5000],
  ["mid", "$5,000 – $8,000", (p) => p.price >= 5000 && p.price <= 8000],
  ["high", "Over $8,000", (p) => p.price > 8000],
];
/* Price ranges for accessories and materials, set where their prices actually fall (catalog, 2026-12-10: accessories
   $35 – $9,250, materials $30 – $65). A range with nothing in the collection being viewed is not offered. */
const range = (id, label, from, to = Infinity) => Object.assign([id, label, (p) => p.price >= from && p.price <= to], { from, to });
const PRICES = {
  accessories: [range("a1", "Under $100", 0, 99.99), range("a2", "$100 – $500", 100, 500), range("a3", "$500 – $2,000", 500.01, 2000), range("a4", "Over $2,000", 2000.01)],
  materials: [range("m1", "Under $40", 0, 39.99), range("m2", "$40 – $60", 40, 60), range("m3", "Over $60", 60.01)],
};
/* Leatherette thickness, as the product's own name states it (the store's records give none for the carbon fiber and
   metallic sheets, so those two are left out once a thickness is ticked rather than given a guessed one). */
const thick = (p) => (p.category === "leatherette" && parseFloat((p.name.match(/(\d(?:\.\d)?)\s?mm/) || [])[1])) || null;
/* Accessories: the machine an owner has; the list keeps what fits it (data/site.js, fits, from each accessory's store page). */
const FIT = MACHINE_FITS.map(([id, label]) => [id, label, (p) => !!fits[p.handle]?.includes(id)]);
const THICK = [
  ["t10", "1.0 mm, no foam layer", (p) => thick(p) === 1],
  ["t15", "1.5 mm", (p) => thick(p) === 1.5],
];

/** For the drawing made ahead (scripts/shopify-theme.mjs): which of these options a product answers to. Prices are the store's to compare. */
export const listOptions = (p) => [["fit", FIT], ["thick", THICK]].flatMap(([k, all]) => all.filter(([, , f]) => f(p)).map(([id]) => `${k}-${id}`));
export const priceRanges = Object.values(PRICES).flat().map(({ 0: id, from, to }) => ({ id, from, to: to === Infinity ? null : to }));

/* Layout, sizes and type follow the Insta360 Store listing page (store.insta360.com/accessory, measured 2026-11-17 at 1440):
   gray page #F8F9FC → sticky white category strip (124×148 tiles, 80px image) → 240px filter column (20/28 bold head, count badge,
   Reset, 16/22 bold groups with 16px checkboxes) + 3-column grid of white cards 316×395, radius 16, 191px image,
   18/24 title, 14px price and a 36px dark pill button. */

const SORTS = {
  Recommended: null,
  "Price: Low to High": (a, b) => a.price - b.price,
  "Price: High to Low": (a, b) => b.price - a.price,
  "Name: A–Z": (a, b) => a.name.localeCompare(b.name),
};
const TREE = [
  ["Laser Machines", "machines", [["XRF Series", "xrf-series"], ["Cobra Series", "cobra-series"], ["Hydra Gen2", "hydra-gen2"], ["VertiGo", "vertigo"], ["Previous Generation", "previous-generation"]]],
  ["Accessories", "accessories", [["Rotary Attachments", "rotary"], ["Fume Extractors", "fume"], ["Lens, Mirrors & Tubes", "optics"], ["Chillers", "cooling"], ["Expansion", "expansion"], ["Software & Training", "software"]]],
  ["Materials", "materials", [["Acrylic Sheets", "acrylic"], ["Leatherette", "leatherette"]]],
];
/* The picture of a category tile. "All" shows several products together (LIST_TILES), never the first one's own photo, which
   is also the picture of the category next to it; a machine series shows the front view its cards use. */
const thumb = (h) => (LIST_TILES[h] ? asset(LIST_TILES[h]) : img(frontImg(products.find((p) => p.handle === TILE_OF[h]) || products.find(collections[h]?.filter || (() => false))), 200));

/* While the pointer is on a card its photos take turns (up to 5, one a second); leaving shows the first again.
   The others are loaded only once someone points at the card. Not on touch screens (no pointer resting on a card),
   and not with reduced motion. */
const CARD_PICS = 5;
function usePicTurns(count) {
  const [at, setAt] = useState(0);
  const [armed, setArmed] = useState(false); // the other photos are in the page from the first hover on
  const timer = useRef(null);
  const stop = () => { clearInterval(timer.current); timer.current = null; setAt(0); };
  const start = () => {
    if (count < 2 || timer.current || !window.matchMedia?.("(hover: hover)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setArmed(true);
    timer.current = setInterval(() => setAt((n) => (n + 1) % count), 1000);
  };
  useEffect(() => () => clearInterval(timer.current), []);
  return { at, armed, on: { onMouseEnter: start, onMouseLeave: stop } };
}

/* Engraving or cutting at a glance: two 5-step meters and the lean (src/data/compare.js, jobFit). */
function FitMeter({ handle }) {
  const fit = jobFit(handle);
  if (!fit) return null;
  const bar = (n) => <i className="il-fit-bar" aria-hidden="true">{[1, 2, 3, 4, 5].map((k) => <b key={k} className={k <= n ? "on" : undefined} />)}</i>;
  return (
    <div className="il-fit" role="img" aria-label={tf("Engraving {a} of 5, cutting {b} of 5", { a: fit.engrave, b: fit.cut })} title={t("Worked out from the published specs: resolution and laser type for engraving, laser power for cutting.")}>
      <span className="il-fit-row"><span>{t("Engraving")}</span>{bar(fit.engrave)}</span>
      <span className="il-fit-row"><span>{t("Cutting")}</span>{bar(fit.cut)}</span>
      <em>{t(fit.lean)}</em>
    </div>
  );
}

/* option: the one color or version this card is about (a search that matched it): its picture, price and stock, and "Add to
   cart" adds that one. `to` is then the store's address of it. */
/* brief: without the machine's facts and meters (search results mix machines with accessories: beside a machine's card a
   rotary's stood half empty). */
export function Card({ product, option = null, to = `/products/${product.handle}`, brief = false, pop = false }) {
  const machine = product.kind === "machine";
  const sale = option || product;
  const pics = useMemo(() => [...new Set([option?.image || (machine ? frontImg(product) : product.images[0]), ...(product.images || [])])].filter(Boolean).slice(0, CARD_PICS), [product, machine, option]);
  const { at, armed, on } = usePicTurns(pics.length);
  return (
    <article className={`il-card${machine ? "" : " part"}`} {...on}>
      <Link to={to} className={`il-card-media${machine ? " front" : ""}`} tabIndex={-1} aria-hidden="true">
        {pics.map((u, n) => (n === 0 || armed) && <img key={u} src={img(u, 500)} alt="" loading={n ? undefined : "lazy"} className={n === at ? "on" : undefined} />)}
        {armed && <span className="il-card-dots">{pics.map((u, n) => <i key={u} className={n === at ? "on" : undefined} />)}</span>}
      </Link>
      <h3><Link to={to}>{product.name}</Link></h3>
      {(option?.title || product.note) && <p className="il-match">{option?.title || product.note}</p>}
      {machine && !brief && (
        <ul className="il-specs">
          {glanceRows(product, { full: false }).slice(0, 2).map(([icon, value, label]) => <li key={label}><Icon name={icon} size={15} /><span><b>{t(value)}</b> {t(label)}</span></li>)}
          {product.bestFor && <li><Icon name="target" size={15} /><span><b>{t("Best for")}:</b> {t(product.bestFor)}</span></li>}
        </ul>
      )}
      {machine && !brief && <FitMeter handle={product.handle} />}
      {/* every card: the home page's pair of buttons (Home.jsx, product cards), same look and order:
          "Add to cart" (a product with versions opens its list first) and "Learn more" */}
      <div className="il-card-foot">
        {/* the price as the home page's cards show it (.ih-card-price): "From" small, the price red, the old price struck */}
        {PRERENDER ? <span className="il-price" data-os26-listprice="" /> : <span className="il-price">{!option && product.priceVaries && <span>{t("From")}</span>}<b>{money(sale.price)}</b>{sale.compareAt > sale.price && <s>{money(sale.compareAt)}</s>}
          {/* the saving stands with the price (the user, 12-20: "和价钱放一起"), as on the home page's cards */}
          {(!sale.available || sale.compareAt > sale.price) && <i className="ih-card-break" aria-hidden="true" />}
          {!sale.available ? <em className="out">{t(soon(product.handle) ? "Coming soon" : "Out of stock")}</em> : sale.compareAt > sale.price && <em>{t("Save")} {money(sale.compareAt - sale.price)}</em>}</span>}
        <div className="ih-card-btns">
          <AddButton product={product} option={option} className="ih-btn line sm" drop="up" pop={pop} />
          <Link to={to} className="ih-btn dark sm">{t("Learn more")}</Link>
        </div>
      </div>
    </article>
  );
}

/* The page's first screen: the store's title, the series' official slogan, a plain sentence or two, and the picture. A
   collection the redesign has no entry for (New Arrivals, Limited Offers) shows its kind's picture. Emoji the store has
   in a title are left out here. */
function Hero({ title, handle, kind }) {
  const key = LIST_PICS[handle] ? handle : kind;
  const name = title.replace(/\p{Extended_Pictographic}\uFE0F?/gu, "").trim();
  return (
    <header className="ls-hero"><div>
      <div>
        <Crumb here={t(name)} />
        <h1>{t(name)}</h1>
        {LIST_SERIES[handle] && <p className="ls-slogan">{t(SERIES_COPY[LIST_SERIES[handle]].slogan)}</p>}
        <p className="ls-text">{t(LIST_LEAD[key])}</p>
      </div>
      <img className="ls-pic" src={asset(LIST_PICS[key])} alt="" width="1200" height="800" fetchPriority="high" />
    </div></header>
  );
}

function Group({ title, children }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="il-group">
      <button type="button" className="il-group-head" aria-expanded={open} onClick={() => setOpen(!open)}><span>{t(title)}</span><i aria-hidden="true">{open ? "–" : "+"}</i></button>
      {open && <div className="il-group-body">{children}</div>}
    </div>
  );
}

/* Clearance has a page of its own: a few machines need no filters. */
export default function Collection(props) {
  return props.handle === "clearance" ? <Clearance shop={props.shop} /> : <Listing {...props} />;
}

function Listing({ handle, search, shop }) {
  /* Inside the theme (shop = { title, handles }) the store decides which products are in the collection and their order;
     on the preview site's result page the search does, in the order of the header's dropdown. */
  const handles = useMemo(() => (shop ? shop.handles : search != null ? findProducts(products, search, kindWords(collections, t), Infinity).map((p) => p.handle) : null), [shop, search]);
  const order = handles && new Map(handles.map((h, n) => [h, n]));
  const col = shop ? { title: shop.title, intro: "", filter: (p) => order.has(p.handle) } : search != null ? { title: `Results for “${search}”`, intro: "", filter: (p) => order.has(p.handle) } : collections[handle];
  const [sort, setSort] = useState("Recommended");
  const [pick, setPick] = useState({ job: [], size: [], budget: [], price: [], thick: [], fit: [] });
  // "Largest piece" and "Fits my machine" are one answer each (tap again to clear); the other groups allow several
  const flip = (k, id) => setPick((s) => ({ ...s, [k]: s[k].includes(id) ? s[k].filter((x) => x !== id) : k === "size" || k === "fit" ? [id] : [...s[k], id] }));
  const [filterOpen, setFilterOpen] = useState(false);
  // once the picture strip has scrolled under the menu, a slim text-only copy of it stays at the top instead
  const stripRef = useRef(null);
  const [slim, setSlim] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => { raf = 0; const el = stripRef.current; if (el) setSlim(el.getBoundingClientRect().bottom <= parseFloat(getComputedStyle(el).getPropertyValue("--il-top")) + 1); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);
  // phones: the slim bar scrolls sideways, so start it at the current category
  const slimRef = useRef(null);
  useEffect(() => {
    const nav = slimRef.current, on = nav?.querySelector(".on");
    if (on) nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
  }, [handle]);
  const kinds = { machine: 0, accessory: 1, material: 2 };
  // a collection the redesign has no category for: the theme says what it holds (sections/os26-collection.liquid), so the drawing made ahead and this page agree
  const group = TREE.find(([, h, kids]) => h === handle || kids.some(([, k]) => k === handle)) || TREE[(shop && kinds[shop.kind || products.find(col.filter)?.kind]) || 0];
  const prices = PRICES[group[1]] || [];
  const base = useMemo(() => (col ? products.filter(col.filter) : []), [col]);
  const list = useMemo(() => {
    if (!col) return [];
    let l = [...base];
    if (order) l.sort((a, b) => order.get(a.handle) - order.get(b.handle));
    // within a group: any of the ticked options; across groups: all of them
    const any = (opts, ids) => (p) => !ids.length || opts.some(([id, , f]) => ids.includes(id) && f(p));
    l = l.filter(any(JOBS, pick.job)).filter(any(SIZES, pick.size)).filter(any(BUDGETS, pick.budget)).filter(any(prices, pick.price)).filter(any(THICK, pick.thick)).filter(any(FIT, pick.fit));
    return SORTS[sort] ? [...l].sort(SORTS[sort]) : l;
  }, [base, sort, pick]);
  /* Compare (machines only): the spec table under the list (CompareMachines). Until a picker is used, its columns are the
     first machines the list shows now (filters and sort included); after that they are the visitor's own picks. The
     "Compare models" button in the choose-a-machine box above the list goes down to it. */
  const [cmp, setCmp] = useState(null);
  const picks = useMemo(() => {
    const order = list.map((p) => p.handle);
    const at = (h) => (order.includes(h) ? order.indexOf(h) : order.length);
    return comparable().map((m) => m.handle).sort((a, b) => at(a) - at(b));
  }, [list]);
  const goCompare = () => document.getElementById("compare")?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (!col) return <div className="container section-pad"><h1>{t("Collection not found")}</h1><Link to="/">{t("Back to store")}</Link></div>;
  const reset = () => { setPick({ job: [], size: [], budget: [], price: [], thick: [], fit: [] }); };
  const count = Object.values(pick).reduce((n, ids) => n + ids.length, 0);
  const machinesHere = group[1] === "machines";
  const opts = (k, list) => list.map(([id, label]) => <label key={id}><input type="checkbox" name={`os26-${k}`} value={id} checked={pick[k].includes(id)} onChange={() => flip(k, id)} /><span>{t(label)}</span></label>);
  // price and thickness: only the options that have products here, each with how many (in the collection, before other filters).
  // Drawn ahead (PRERENDER) all of them, without numbers: the theme prints those its products answer to (listOptions above). The names let a tick made before the page
  // script is there be carried over (src/shopify/carry.js).
  const counted = (k, list) => list.map(([id, label, f]) => [id, label, base.filter(f).length]).filter(([, , n]) => n || PRERENDER).map(([id, label, n]) => <label key={id}><input type="checkbox" name={`os26-${k}`} value={id} checked={pick[k].includes(id)} onChange={() => flip(k, id)} /><span>{t(label)}</span>{!PRERENDER && <small className="il-n">{n}</small>}</label>);
  const priceOpts = counted("price", prices); // shown even with one range, so every accessory and material page has the same groups
  const thickOpts = counted("thick", THICK);
  const fitOpts = group[1] === "accessories" ? counted("fit", FIT) : [];
  const strip = [["All", group[1]], ...group[2]].filter(real);
  return (
    <section className="il">
      {search != null ? <h1 className="il-sr" data-os26-typed="">{tf("Results for “{q}”", { q: search })}</h1> : <Hero title={col.title} handle={handle} kind={group[1]} />}
      {handle === "deals" && !saleOn && <p className="il-ended" role="status">{t(col.intro)}</p>}
      <nav className="il-strip" aria-label={t("Categories")} ref={stripRef}>
        <div>
          {strip.map(([label, h]) => (
            <Link key={h} to={`/collections/${h}`} className={h === handle ? "on" : ""}>
              <span><img src={thumb(h)} alt="" loading="lazy" /></span>
              <b>{t(label)}</b>
            </Link>
          ))}
        </div>
      </nav>
      <div className={`il-slim${slim ? " show" : ""}`} aria-hidden={!slim} inert={!slim}>
        <nav aria-label={t("Categories")} ref={slimRef}>
          {strip.map(([label, h]) => <Link key={h} to={`/collections/${h}`} className={h === handle ? "on" : ""}>{t(label)}</Link>)}
        </nav>
      </div>
      <div className="il-body">
        <aside className={`il-filter${filterOpen ? " open" : ""}`}>
          <div className="il-filter-head">
            <h2>{t("Filter")}</h2><em>{count}</em>
            <button type="button" data-os26-reset="" onClick={reset}>{t("Reset")}</button>
            <button type="button" className="icon-btn only-mobile" aria-label={t("Close filter")} onClick={() => setFilterOpen(false)}><Icon name="close" /></button>
          </div>
          {machinesHere && (
            <>
              <Group title={t("What you'll make")}>{opts("job", JOBS)}</Group>
              <Group title={t("Largest piece")}>{opts("size", SIZES)}</Group>
              <Group title={t("Budget")}>{opts("budget", BUDGETS)}</Group>
            </>
          )}
          {fitOpts.length > 0 && <Group title={t("Fits my machine")}>{fitOpts}</Group>}
          {priceOpts.length > 0 && <Group title={t("Price")}>{priceOpts}</Group>}
          {thickOpts.length > 0 && <Group title={t("Leather thickness")}>{thickOpts}</Group>}
          {/* no "Offers" (sale, in stock) or "Category" (machines / accessories / materials) groups: the team took them out */}
          <Group title={group[0]}>
            {group[2].filter(real).map(([label, h]) => <Link key={h} to={`/collections/${h}`} className={h === handle ? "on" : ""}>{t(label)}</Link>)}
          </Group>
          <button type="button" className="il-pill only-mobile" onClick={() => setFilterOpen(false)}>{t("Show")} {!PRERENDER && list.length} {t("items")}</button>
        </aside>
        <div className="il-main">
          {machinesHere && (
            /* the two ways to choose, side by side: the finder's 4 questions, or the spec table under the list */
            <div className="ih-finder il-finder">
              <span className="ih-finder-ico"><Icon name="sparkle" size={22} /></span>
              <span className="ih-finder-text"><b>{t("Not sure which laser fits?")}</b><em>{t("Answer a few quick questions about what you make, how big it is and how much you run. We'll match you to a machine.")}</em></span>
              <span className="il-finder-btns">
                <button type="button" className="ih-btn line sm" onClick={goCompare}>{t("Compare models")} ↓</button>
                <button type="button" className="ih-btn dark sm" onClick={goToFinder}>{t("Find my machine")}</button>
              </span>
            </div>
          )}
          <div className="il-toolbar">
            <p>{list.length} {t("items found")}{search != null && ` for “${search}”`}</p>
            <button type="button" className="il-filter-open only-mobile" onClick={() => setFilterOpen(true)}><Icon name="filter" size={16} /> {t("Filter")}</button>
            <label><span>{t("Sort by:")}</span><select name="os26-sort" value={sort} onChange={(e) => setSort(e.target.value)}>{Object.keys(SORTS).map((s) => <option key={s} value={s}>{t(s)}</option>)}</select></label>
          </div>
          {list.length ? <div className="il-grid">{list.map((p) => <Card key={p.handle} product={p} />)}</div> : <p className="il-empty">{t("No products match.")}</p>}
        </div>
      </div>
      {machinesHere && !PRERENDER && (
        <div className="il-cmp-wrap">
          <CompareMachines picks={cmp || picks} onPicks={setCmp} />
        </div>
      )}
    </section>
  );
}

