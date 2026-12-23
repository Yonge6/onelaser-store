import { t } from "../i18n.js";
import { asset, money, popupLink, products } from "../lib.js";
import { collections } from "../data/site.js";
import { LIST_LEAD, LIST_PICS, startPrice } from "../data/listPages.js";
import { COLLECTION_URL, CONSULT_URL, PRERENDER, shopData } from "../shopify/shop.js";
import { Icon, Link } from "../components/ui.jsx";
import { goToFinder } from "../components/goToFinder.js";
import { Crumb } from "./supportParts.jsx";
import "../list.css";

/* Every collection on one page: /collections in the store (templates/list-collections.json), #/collections here. Three
   groups, as in the menu; a card shows the collection's picture, one line and its lowest price (from the store, so it
   is not in the page drawn ahead of time). */
const GROUPS = [
  { id: "lasers", title: () => t("Laser machines"), all: "machines", wide: true, cards: [["xrf-series", "X Series"], ["hydra-gen2", "Hydra Gen2"], ["cobra-series", "Cobra Series"], ["vertigo", "VertiGo"]] },
  { id: "accessories", title: () => t("Accessories"), all: "accessories", cards: [["rotary", "Rotary Attachments"], ["fume", "Fume Extractors"], ["cooling", "Chillers"], ["optics", "Lens, Mirrors & Tubes"]] },
  { id: "materials", title: () => t("Materials"), all: "materials", wide: true, cards: [["acrylic", "Acrylic Sheets"], ["leatherette", "Leatherette"]] },
];

function PicCard({ k, title }) {
  const from = PRERENDER ? 0 : startPrice(products, collections[k].filter, shopData().from?.[(COLLECTION_URL[k] || "").replace("/collections/", "")]);
  return (
    <Link to={k === "vertigo" ? "/products/vertigo-vertical-laser-engraver" : `/collections/${k}`} className="ct-card">
      <img src={asset(LIST_PICS[k])} alt="" width="1200" height="800" loading="lazy" />
      <span className="ct-card-text">
        <b>{t(title)}</b>
        <em>{t(LIST_LEAD[k])}</em>
        <small>{from > 0 && <>{t("From")} <strong>{money(from)}</strong></>}<i aria-hidden="true"><Icon name="arrow" size={18} /></i></small>
      </span>
    </Link>
  );
}

export default function Catalog() {
  return (
    <div className="sup ct">
      <section className="sup-hero">
        <div className="container sup-hero-split">
          <div>
            <Crumb here={t("All collections")} />
            <h1>{t("Shop OneLaser")}</h1>
            <p className="sup-lead">{t("CO₂ lasers for desktops, workshops and production floors, plus the accessories and materials that go with them.")}</p>
            <div className="sup-cta">
              <button type="button" className="ih-btn dark" onClick={goToFinder}>{t("Find my machine")}</button>
              <a {...popupLink("book", {}, CONSULT_URL)} className="ih-btn line">{t("Book a free call")}</a>
            </div>
          </div>
          <img className="ls-pic" src={asset(LIST_PICS.machines)} alt={t("OneLaser machines side by side")} width="1200" height="800" />
        </div>
      </section>
      {GROUPS.map((g) => (
        <section className="container sup-sec" key={g.id} aria-labelledby={`ct-${g.id}`}>
          <div className="ct-head">
            <h2 id={`ct-${g.id}`} className="sup-h2">{g.title()}</h2>
            <Link to={`/collections/${g.all}`} className="sup-go">{t("View all")} <Icon name="arrow" size={16} /></Link>
          </div>
          <div className={`ct-grid${g.wide ? " two" : ""}`}>{g.cards.map(([k, title]) => <PicCard key={k} k={k} title={title} />)}</div>
        </section>
      ))}
    </div>
  );
}
