import { t, tf } from "../i18n.js";
import { byHandle, img, frontImg, money, popupLink, products } from "../lib.js";
import { CONSULT_URL } from "../shopify/shop.js";
import { RATES } from "../data/shipping.js";
import { AddButton, Icon, Link } from "../components/ui.jsx";
import { glanceRows } from "../components/Glance.jsx";
import { goToFinder } from "../components/goToFinder.js";
import { Crumb } from "./supportParts.jsx";
import "../list.css";

/* Clearance: the store's collection "limited-offers" (every product with the tag "clear"). A handful of machines, so no
   filters, no category strip and no comparison table: large cards with everything needed to decide.
   Only what can be bought is shown: a machine that has sold out leaves the page, and nothing here ever reads "Sold out"
   (scripts/check-clearance.mjs). Prices and stock come from the store. */
const NEWER = {
  "onelaser-hydra-9-laser-engraving-machine": "hydra-9-gen-2-70w-rf-co2-dual-laser-machine",
  "onelaser-hydra-16-cabinet-dual-laser-system-with150w-glass-tube-and-38w-rf-metal-tube": "hydra-16-gen-2-70w-rf-co2-dual-laser-machine",
};
const FEW = 3; // "Only n left" from this many down

function ClearanceCard({ product, left }) {
  const to = `/products/${product.handle}`;
  const newer = byHandle[NEWER[product.handle]];
  const free = RATES[product.handle]?.lower48 === 0;
  return (
    <article className="cl-card">
      <Link to={to} className="cl-pic" tabIndex={-1} aria-hidden="true">
        <img src={img(frontImg(product), 900)} alt="" width="900" height="800" />
        {left > 0 && left <= FEW && <em>{tf("Only {n} left", { n: left })}</em>}
      </Link>
      <h2><Link to={to}>{product.name}</Link></h2>
      {product.bestFor && <p className="cl-for">{t(product.bestFor)}</p>}
      <ul className="cl-specs">
        {glanceRows(product, { full: false }).map(([icon, value, label]) => <li key={label}><Icon name={icon} size={16} /><span><b>{t(value)}</b><small>{t(label)}</small></span></li>)}
      </ul>
      <div className="cl-buy">
        <p className="cl-price">{product.priceVaries && <span>{t("From")}</span>}<b>{money(product.price)}</b>{product.compareAt > product.price && <><s>{money(product.compareAt)}</s><em>{t("Save")} {money(product.compareAt - product.price)}</em></>}</p>
        <p className="cl-ship"><Icon name="truck" size={16} />{free ? t("Free shipping in the lower 48 states") : t("Shipping is added at checkout")}</p>
        <div className="cl-btns">
          <AddButton product={product} className="ih-btn line cl-add" drop="up" />
          <Link to={to} className="ih-btn line">{t("Learn more")}</Link>
        </div>
        {/* the line is kept without a newer model too, so the prices of all cards stand level */}
        <p className="cl-newer">{newer?.available && <Link to={`/products/${newer.handle}`}>{tf("See newer model: {name} (from {price})", { name: newer.name, price: money(newer.price) })}</Link>}</p>
      </div>
    </article>
  );
}

export default function Clearance({ shop }) {
  const at = shop ? new Map(shop.handles.map((h, n) => [h, n])) : null; // the store decides what is in it and the order
  const list = products.filter((p) => p.available && (at ? at.has(p.handle) : p.series === "legacy")).sort((a, b) => (at ? at.get(a.handle) - at.get(b.handle) : 0));
  return (
    <section className="cl">
      <header className="cl-head">
        <Crumb here={t("Clearance")} />
        <h1>{t("Clearance")}</h1>
        {list.length > 0
          ? <><p className="ls-slogan">{t("High performance, better price.")}</p><p className="ls-text">{t("Limited stock. Once a machine sells out, it's gone.")}</p></>
          : <p className="ls-text">{t("Nothing on clearance right now. Take a look at our current lasers.")}</p>}
      </header>
      {list.length > 0
        ? <div className={`cl-grid n${Math.min(list.length, 3)}`}>{list.map((p) => <ClearanceCard key={p.handle} product={p} left={shop?.left?.[p.handle] || 0} />)}</div>
        : <p className="cl-none"><Link to="/collections/machines" className="ih-btn dark">{t("All laser machines")}</Link></p>}
      <div className="cl-help ih-finder">
        <span className="ih-finder-ico"><Icon name="sparkle" size={22} /></span>
        <span className="ih-finder-text"><b>{t("Not sure which laser fits?")}</b><em>{t("Answer a few quick questions about what you make, how big it is and how much you run. We'll match you to a machine.")}</em></span>
        <span className="il-finder-btns">
          <a {...popupLink("book", {}, CONSULT_URL)} className="ih-btn line sm">{t("Book a free call")}</a>
          <button type="button" className="ih-btn dark sm" onClick={goToFinder}>{t("Find my machine")}</button>
        </span>
      </div>
    </section>
  );
}
