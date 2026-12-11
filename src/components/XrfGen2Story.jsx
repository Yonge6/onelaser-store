import { useState } from "react";
import { t } from "../i18n.js";
import { asset } from "../lib.js";
import RealPower from "./RealPower.jsx";

/* The XRF Gen2 story under the buy box (src/pages/Product.jsx): the sections of the team's listing design, in the
   store's type scale and colours. Words and pictures: src/data/xrfGen2.js. */

function Head({ eyebrow, title, intro, dark = false }) {
  return (
    <header className={`xg-head${dark ? " dark" : ""}`}>
      {eyebrow && <span className="xg-eyebrow">{t(eyebrow)}</span>}
      <h2>{t(title)}</h2>
      {intro && <p>{t(intro)}</p>}
    </header>
  );
}

/** A row of tabs over one picture and its words (RF reasons, power options, speed proofs, materials). */
function Tabs({ block, id, dark = false, children = null }) {
  const [on, setOn] = useState(0);
  const tab = block.tabs[on] || block.tabs[0];
  return (
    <section className={`xg-sec${dark ? " dark" : ""}`} id={id}>
      <div className="xg-wrap">
        <Head eyebrow={block.eyebrow} title={block.title} intro={block.intro} dark={dark} />
        <div className="xg-tabs" role="tablist" aria-label={t(block.title)}>
          {block.tabs.map((x, i) => <button key={x.tab} type="button" role="tab" aria-selected={i === on} className={i === on ? "on" : ""} onClick={() => setOn(i)}>{t(x.tab)}</button>)}
        </div>
        <div className="xg-tab" role="tabpanel">
          <div className="xg-tab-media"><img src={asset(tab.img)} alt={t(tab.title)} loading="lazy" /></div>
          <div className="xg-tab-text">
            <h3>{t(tab.title)}</h3>
            <p>{t(tab.text)}</p>
            {tab.proof && <span className="xg-proof">{t(tab.proof)}</span>}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}

function Chapter({ c }) {
  return (
    <section className="xg-sec" id={`xg-${c.id}`}>
      <div className="xg-wrap">
        <Head eyebrow={c.eyebrow} title={c.title} intro={c.intro} />
        <figure className="xg-main">
          <img src={asset(c.main.img)} alt={t(c.main.title || c.title)} loading="lazy" />
          {(c.main.title || c.main.chips) && (
            <figcaption>
              {c.main.title && <h3>{t(c.main.title)}</h3>}
              {c.main.text && <p>{t(c.main.text)}</p>}
              {c.main.chips && <ul className="xg-chips">{c.main.chips.map((x) => <li key={x}>{t(x)}</li>)}</ul>}
            </figcaption>
          )}
        </figure>
        {c.cards.length > 0 && (
          <div className={`xg-cards n${c.cards.length}`}>
            {c.cards.map((x) => (
              <article key={x.title}>
                <img src={asset(x.img)} alt="" loading="lazy" />
                <h3>{t(x.title)}</h3>
                <p>{t(x.text)}</p>
              </article>
            ))}
          </div>
        )}
        <ul className="xg-proofs">{c.proofs.map(([v, l]) => <li key={v}><b>{t(v)}</b><span>{t(l)}</span></li>)}</ul>
        {c.more.length > 0 && <p className="xg-more"><b>{t("More built in")}</b>{c.more.map((x) => <span key={x}>{t(x)}</span>)}</p>}
      </div>
    </section>
  );
}

function Table({ block, id }) {
  return (
    <section className="xg-sec" id={id}>
      <div className="xg-wrap">
        <Head eyebrow={block.eyebrow} title={block.title} intro={block.intro} />
        <div className="xg-table-scroll">
          <table className="xg-table">
            <thead><tr>{block.head.map((h, i) => <th key={h} scope="col" className={i === 1 ? "ours" : ""}>{t(h)}</th>)}</tr></thead>
            <tbody>{block.rows.map(([k, a, b]) => <tr key={k}><th scope="row">{t(k)}</th><td className="ours">{t(a)}</td><td>{t(b)}</td></tr>)}</tbody>
          </table>
        </div>
        {block.note && <p className="xg-note">{t(block.note)}</p>}
      </div>
    </section>
  );
}

export default function XrfGen2Story({ page }) {
  return (
    <div className="xg">
      <section className="xg-stats" aria-label={t("Key numbers")}>
        <ul>{page.stats.map(([v, l]) => <li key={v}><b>{v}</b><span>{t(l)}</span></li>)}</ul>
      </section>
      <Tabs block={page.rf} id="xg-rf" dark />
      <Tabs block={page.power} id="xg-power">
        <RealPower copy={page.calc} note={page.rfNote} />
      </Tabs>
      <Tabs block={page.speed} id="xg-speed" dark>
        <ul className="xg-points">{page.speed.points.map(([h, p]) => <li key={h}><b>{t(h)}</b><span>{t(p)}</span></li>)}</ul>
      </Tabs>
      {page.chapters.map((c) => <Chapter key={c.id} c={c} />)}
      <section className="xg-sec dark" id="xg-software">
        <div className="xg-wrap xg-soft">
          {page.software.map((s) => (
            <article key={s.title}>
              <Head eyebrow={s.eyebrow} title={s.title} intro={s.text} dark />
              <img src={asset(s.img)} alt="" loading="lazy" />
            </article>
          ))}
        </div>
      </section>
      <Tabs block={page.materials} id="xg-materials" />
      <Table block={page.generations} id="xg-generations" />
      <Table block={page.rival} id="xg-rival" />
      <section className="xg-sec" id="xg-owners">
        <div className="xg-wrap">
          <Head title={page.owners.title} intro={page.owners.intro} />
          <ul className="xg-quotes">
            {page.owners.quotes.map(([q, name, role]) => <li key={name}><blockquote>“{q}”</blockquote><b>{name}</b><span>{t(role)}</span></li>)}
          </ul>
        </div>
      </section>
    </div>
  );
}
