import { useState } from "react";
import { t, tf } from "../i18n.js";
import { byHandle, go, img } from "../lib.js";
import { shopData, SHOP } from "../shopify/shop.js";
import { Icon, Link } from "../components/ui.jsx";
import { matchedOption } from "../data/listPages.js";
import { Card } from "./Collection.jsx";
import "../list.css";

/* The store's search results: /search?q=… (templates/search.json, sections/os26-search.liquid lists what the store found:
   shopData().search = { q, page, pages, prev, next, products: [[handle, address]], articles: [{ t, u, i }], infos: [{ t, u }] }). */
export function SearchField({ q = "" }) {
  return (
    <form className="sr-field" action="/search" role="search" onSubmit={SHOP ? undefined : (e) => { e.preventDefault(); go(`/search?q=${encodeURIComponent(e.currentTarget.elements.q.value)}`); }}>
      <Icon name="search" size={20} />
      <input type="search" name="q" defaultValue={q} placeholder={t("Search machines, accessories and guides")} aria-label={t("Search")} enterKeyHint="search" />
      {SHOP && <input type="hidden" name="options[prefix]" value="last" />}
      <button type="submit" className="ih-btn dark sm">{t("Search")}</button>
    </form>
  );
}

const TRY = [["Tumblers", "tumbler"], ["Rotary", "rotary"], ["Acrylic", "acrylic"], ["Filters", "filter"], ["Lens", "lens"]];

export default function Search() {
  const s = shopData().search || { q: "", products: [], articles: [], infos: [] };
  const found = s.products.map((x) => [].concat(x)).map(([h, url]) => [byHandle[h], url]).filter(([p]) => p);
  // products whose color or version is what was searched for come first ("fluorescent red" listed six lasers before the red sheet); the rest stay in the store's order
  const items = [...found.filter(([p, url]) => matchedOption(p, url)), ...found.filter(([p, url]) => !matchedOption(p, url))];
  const mixed = new Set(items.map(([p]) => p.kind === "machine")).size > 1;
  const tabs = [["products", t("Products"), items.length], ["articles", t("Guides"), s.articles.length], ["infos", t("Pages"), s.infos.length]].filter(([, , n]) => n);
  const [tab, setTab] = useState("");
  const on = tab || tabs[0]?.[0];
  return (
    <div className="sup sr">
      <section className="sup-hero">
        <div className="container">
          <h1 data-os26-typed="">{s.q ? tf("Results for “{q}”", { q: s.q }) : t("Search the store")}</h1>
          <SearchField q={s.q} />
          {tabs.length > 0 && <div className="rv-tabs" role="group" aria-label={t("Show")}>{tabs.map(([k, label, n]) => <button key={k} type="button" aria-pressed={k === on} className={k === on ? "on" : undefined} onClick={() => setTab(k)}>{label}<small>{n}</small></button>)}</div>}
        </div>
      </section>
      <section className="container sup-sec">
        {on === "products" && <div className="il-grid sr-grid">{items.map(([p, url]) => <Card key={p.handle} product={p} to={url} option={matchedOption(p, url)} brief={mixed} />)}</div>}
        {on === "articles" && <ul className="sr-guides">{s.articles.map((a) => <li key={a.u}><a href={a.u}>{a.i && <img src={img(a.i, 600)} alt="" width="600" height="400" loading="lazy" />}<b>{a.t}</b></a></li>)}</ul>}
        {on === "infos" && <ul className="sr-pages">{s.infos.map((a) => <li key={a.u}><a href={a.u}>{a.t}<Icon name="arrow" size={18} /></a></li>)}</ul>}
        {s.pages > 1 && (
          <nav className="sr-turn" aria-label={t("Pages")}>
            {s.prev && <a className="ih-btn line" href={s.prev}>{t("Previous")}</a>}
            <span>{s.page} / {s.pages}</span>
            {s.next && <a className="ih-btn line" href={s.next}>{t("Next")}</a>}
          </nav>
        )}
        {!tabs.length && (
          <div className="sr-none">
            {s.q && <h2 className="sup-h2">{t("No results found")}</h2>}
            <p>{s.q ? t("Check your spelling or try fewer words. Popular searches:") : t("Popular searches:")}</p>
            <ul>{TRY.map(([label, q]) => <li key={q}><Link to={`/search?q=${q}`}>{t(label)}</Link></li>)}</ul>
          </div>
        )}
      </section>
    </div>
  );
}
