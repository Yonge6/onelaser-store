import { useEffect, useRef, useState } from "react";
import { t, tf } from "../i18n.js";
import { asset, img, money, products } from "../lib.js";
import { AddButton, Icon, Link } from "../components/ui.jsx";
import { Card } from "./Collection.jsx";
import { GROUP_OF, GROUPS, MACHINES, NONE, TABS, blank, doubtful, airName, dpiOrLens, findMaterials, inches, jobName, laserName, materialName, materialPic, nameAt } from "../data/laserSettings.js";
import { SOLD, gearFor, jobShop, lensFor, lensesNotFor, sheetsFor } from "../data/settingsShop.js";
import { MATERIALS, ROTARIES } from "../data/supplies.js";
import { PRERENDER } from "../shopify/shop.js";
import "../settings.css";

/* Laser settings for different materials: #/pages/laser-cutter-engraving-settings-for-different-materials here, the same address
   in the store (template page.os26-settings). Tap your machine, tap your material, read the numbers beside it (the user,
   12-22: "这个页面很难用"). The values are the live page's, word for word (src/data/laserSettings.js).
   Every table is drawn, the ones not picked are hidden, so the page drawn ahead of time holds every value.
   A thickness without a speed has no usable setting: it is named in one line under the table instead of a row of ×. */

const TICKET = "https://zohodesk.1laser.com/portal/en/newticket";
const KEY = "onelaser-settings-pick";
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const cell = (v) => (v === NONE ? <span title={t("No setting listed")}>×</span> : v);

/** 350 DPI, 1.5" lens: a phone leaves the word out, the column's title says it (settings.css). */
const withUnit = (v) => { const text = dpiOrLens(v), at = text.indexOf(" "); return v === NONE || at < 0 ? cell(text) : <>{text.slice(0, at)}<span className="lset-unit">{text.slice(at)}</span></>; };

/** A lens size in the table leads to that lens in the store, when it has one for this machine. */
function Lens({ size, on }) {
  const lens = on && /"$/.test(size) && lensFor(products, on.machineId, on.laserId, size);
  return lens ? <Link to={lens.product.to} className="lset-lens">{withUnit(size)}</Link> : withUnit(size);
}

/** One thing to buy under the table. A lens is already the size the table names. Drawn ahead of time without its price: that always comes from the store. */
function Buy({ item: { product, option } }) {
  const name = /^\d.*" for /.test(option?.title || "") ? `Focal Lens, ${option.title.split(" ")[0]}` : MATERIALS[product.handle]?.name || ROTARIES[product.handle]?.name || product.name.split(" – ")[0];
  const only = option && product.kind === "material" ? `, ${option.title}` : ""; // one color left: the card names it
  return (
    <li>
      <Link to={product.to} className="lset-buy">
        <img src={img(option?.image || product.images[0], 400)} alt="" loading="lazy" />
        <b>{name}{only}</b>
        {!PRERENDER && <span>{!option && product.priceVaries ? tf("From {price}", { price: money(product.price) }) : money((option || product).price)}</span>}
      </Link>
      {!PRERENDER && <AddButton product={product} option={option} className="ih-btn line sm" />}
    </li>
  );
}

/** One row of the store's own product cards that slides sideways, with the way to all of them over it and at its end
    (the user, 12-22: "一行展示可以左右滚动，点击可以跳到全部配件和全部材料"). */
function Shelf({ title, list, to, all }) {
  const row = useRef(null);
  const [at, setAt] = useState({ start: true, end: false });
  const handles = list.map((p) => p.handle).join();
  useEffect(() => {
    const el = row.current; if (!el) return undefined;
    const read = () => setAt({ start: el.scrollLeft <= 2, end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2 });
    el.scrollLeft = 0; read(); // another machine: its row from the start
    el.addEventListener("scroll", read, { passive: true }); window.addEventListener("resize", read);
    return () => { el.removeEventListener("scroll", read); window.removeEventListener("resize", read); };
  }, [handles]);
  if (!list.length) return null;
  const turn = (dir) => row.current.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <section className="lset-shelf">
      <header>
        <h2>{title}</h2>
        <Link to={to}>{all}<Icon name="chevron" size={14} /></Link>
        {!(at.start && at.end) && <span className="ih-arrows">
          <button type="button" aria-label={t("Previous")} disabled={at.start} onClick={() => turn(-1)}><Icon name="chevron" size={18} /></button>
          <button type="button" aria-label={t("Next")} disabled={at.end} onClick={() => turn(1)}><Icon name="chevron" size={18} /></button>
        </span>}
      </header>
      <div className="lset-row" ref={row}>
        {list.map((p) => <Card key={p.handle} product={p} option={p.option} to={p.to} pop />)}
        <Link to={to} className="lset-all"><span><Icon name="arrow" size={22} /></span><b>{all}</b></Link>
      </div>
    </section>
  );
}

function MaterialCard({ material, id, laser, on, doubt }) {
  const rows = material.rows.filter(([, , speed]) => speed !== NONE);
  const without = material.rows.filter(([, , speed]) => speed === NONE).map(([thick]) => (thick === "/" ? t("engraving") : thick));
  const noLens = on ? lensesNotFor(on.machineId, on.laserId, rows) : [];
  return (
    <article className="lset-card" aria-labelledby={id}>
      <img className="lset-pic" src={asset(materialPic(material.name))} alt="" width="480" height="480" loading="lazy" />
      <header>
        <h2 id={id}>{materialName(material.name)}</h2>
        <p>{laser}</p>
      </header>
      <table>
        <thead>
          <tr>
            <th scope="col" rowSpan="2">{t("Job")}</th>
            <th scope="col" rowSpan="2">{t("Speed (mm/s)")}</th>
            <th scope="colgroup" colSpan="2">{t("Power (%)")}</th>
            <th scope="col" rowSpan="2">{t("Air")}</th>
            <th scope="col" rowSpan="2">{t("DPI / lens")}</th>
          </tr>
          <tr><th scope="col">{t("Min")}</th><th scope="col">{t("Max")}</th></tr>
        </thead>
        <tbody>{rows.map(([thick, job, speed, min, max, air, dpi], r) => (
          <tr key={r}>
            <th scope="row">{jobName(job)}{thick !== "/" && <> <span>{thick} <small>{inches(thick)}</small></span></>}</th>
            <td>{speed}</td>
            <td>{cell(min)}</td>
            <td>{cell(max)}</td>
            <td>{air === NONE ? cell(air) : airName(air)}</td>
            <td><Lens size={dpi} on={on} /></td>
          </tr>
        ))}</tbody>
      </table>
      {doubt && <p className="lset-doubt"><Icon name="headset" size={18} /><span>{t("We are double-checking these numbers.")} <Link href={TICKET}>{t("Ask support before you use them.")}</Link></span></p>}
      {noLens.length > 0 && <p className="lset-without lset-nolens">{tf("Our {size} lens is not made for {machine}.", { size: noLens.join(", "), machine: on.name })} <Link href={TICKET}>{t("Ask support which lens to use.")}</Link></p>}
      {without.length > 0 && <p className="lset-without">{tf("No settings for {list} with this laser.", { list: without.join(", ") })}</p>}
    </article>
  );
}

export default function Settings() {
  const [at, setAt] = useState({ machine: MACHINES[0].id, laser: 0, material: TABS[0].materials[0].name });
  const [query, setQuery] = useState("");
  const answer = useRef(null);
  useEffect(() => {
    const was = saved(), m = MACHINES.find((x) => x.id === was.machine);
    if (m) setAt((now) => ({ machine: m.id, laser: m.lasers[was.laser] ? was.laser : 0, material: typeof was.material === "string" ? was.material : now.material }));
  }, []);
  const pick = (next) => { const now = { ...at, ...next }; setAt(now); try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* private mode: this visit only */ } };

  const machine = MACHINES.find((x) => x.id === at.machine);
  const laser = machine.lasers[at.laser];
  const tab = TABS.find((x) => x.id === laser[0]);
  const named = tab && nameAt(tab, at.material); // the button that is pressed
  const material = named && !blank(tab, named) ? named : null; // the table that shows
  const names = tab ? [...new Set(tab.materials.map((m) => m.name))] : [];
  const buys = material ? jobShop(products, { machineId: machine.id, laserId: laser[0], material, rows: tab.materials.find((m) => m.name === material).rows }) : [];
  const { found, best } = findMaterials(names, query);
  /* On a phone the table stands under the list of materials: bring it into view, below the bar at the top. */
  const choose = (name) => {
    pick({ material: name });
    if (window.matchMedia("(max-width: 860px)").matches) requestAnimationFrame(() => answer.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  };

  return (
    <div className="lset">
      <div className="container">
        <header className="lset-top">
          <p className="lset-crumb"><Link to="/wiki">{t("Knowledge Center")}</Link><span aria-hidden="true">/</span>{t("Laser settings")}</p>
          <h1>{t("Laser settings by material")}</h1>
          <p>{t("Pick your machine and material to see the speed, power and air to start with.")}</p>
        </header>

        <section aria-labelledby="lset-1">
          <div className="lset-head">
            <h2 className="lset-step" id="lset-1">{t("1. Pick your machine")}</h2>
            <p>{t("Don’t see your machine?")} <Link href={TICKET}>{t("Ask support")}</Link></p>
          </div>
          <div className="lset-machines">
            {MACHINES.map((m) => (
              <button key={m.id} type="button" aria-pressed={m.id === machine.id} onClick={() => { if (m.id === machine.id) return; setQuery(""); pick({ machine: m.id, laser: 0 }); }}>
                <img src={asset(`settings/${m.id}.webp`)} alt="" width="224" height="128" />
                <b>{m.name}</b>
              </button>
            ))}
          </div>
          {machine.lasers.length > 1 && <div className="lset-lasers" role="group" aria-labelledby="lset-laser">
            <p id="lset-laser">{tf("Which laser on your {machine}?", { machine: machine.name })}</p>
            <div>{machine.lasers.map((l, i) => <button key={l[0]} type="button" aria-pressed={i === at.laser} onClick={() => { setQuery(""); pick({ laser: i }); }}>{laserName(l)}{l[3] && <small>{l[3]}</small>}</button>)}</div>
          </div>}
        </section>

        {!tab && <div className="lset-empty">
          <h2>{tf("No settings for {laser} yet", { laser: `${machine.name}\u00a0·\u00a0${laserName(laser)}` })}</h2>
          <p>{t("Tell our support team your material and thickness, and they will help you.")}</p>
          <Link href={TICKET} className="btn-soft">{t("Ask support")}</Link>
        </div>}

        <div className="lset-work" hidden={!tab}>
          <section className="lset-mats" aria-labelledby="lset-2">
            <h2 className="lset-step" id="lset-2">{t("2. Pick your material")}</h2>
            <label className="lset-search">
              <Icon name="search" size={18} />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && query.trim() && best) choose(best); }} placeholder={t("Search, e.g. acrylic")} aria-label={t("Search materials")} />
            </label>
            {GROUPS.map(([g, title]) => [g, title, found.filter((n) => GROUP_OF[n] === g)]).filter(([, , list]) => list.length).map(([g, title, list]) => (
              <div key={g} className="lset-group" role="group" aria-label={title()}>
                <h3>{title()}</h3>
                <div>{list.map((n) => <button key={n} type="button" aria-pressed={n === named} onClick={() => choose(n)}><img src={asset(materialPic(n, true))} alt="" width="96" height="96" />{materialName(n)}</button>)}</div>
              </div>
            ))}
            {found.length === 0 && <div className="lset-nohit">
              <p>{tf("No material matches “{q}”.", { q: query.trim() })}</p>
              <button type="button" onClick={() => setQuery("")}>{t("Show all materials")}</button>
            </div>}
          </section>

          <div className="lset-answer" ref={answer} aria-live="polite">
            {TABS.map((x) => (
              <div key={x.id} className="lset-list" hidden={x !== tab}>
                {x.materials.map((m, n) => <div key={n} className="lset-item" hidden={x !== tab || m.name !== material}><MaterialCard material={m} id={`lset-${x.id}-${n}`} laser={`${x === tab ? `${machine.name} · ` : ""}${laserName([x.id, x.watts, x.kind])}`} on={x === tab ? { machineId: machine.id, laserId: laser[0], name: machine.name } : null} doubt={doubtful(x, m.name)} /></div>)}
              </div>
            ))}
            {tab && !material && <div className="lset-empty">
              <h2>{tf("No settings for {material} with this laser", { material: materialName(at.material) })}</h2>
              <p>{t("Pick another material, or ask our support team.")}</p>
              <Link href={TICKET} className="btn-soft">{t("Ask support")}</Link>
            </div>}
            {buys.length > 0 && <section className="lset-job" aria-labelledby="lset-job">
              <h2 id="lset-job">{SOLD[material] ? t("Shop for this job") : tf("For your {machine}", { machine: machine.name })}</h2>
              <ul>{buys.map((x) => <Buy key={x.product.handle} item={x} />)}</ul>
            </section>}
            <p className="lset-tip" hidden={!material}><Icon name="target" size={20} tone /><span><b>{t("Test on scrap first")}</b>{t("Every machine, lens and batch of material is a little different. Run a small test, then adjust speed and power.")}</span></p>
          </div>
        </div>

        <Shelf title={tf("Accessories for your {machine}", { machine: machine.name })} list={PRERENDER ? [] : gearFor(products, machine.id, laser[0])} to="/collections/accessories" all={t("All accessories")} />
        <Shelf title={t("Laser-ready materials")} list={PRERENDER ? [] : sheetsFor(products, machine.id)} to="/collections/materials" all={t("All materials")} />

        <section className="lset-help">
          <Icon name="headset" size={24} tone />
          <div><h2>{t("1-on-1 live video help")}</h2><p>{t("Live video with a OneLaser technician for your machine and materials.")}</p></div>
          <Link to="/products/engineer-1-on-1-training-support" className="btn-soft">{t("Book a 1-on-1 session")}</Link>
        </section>
      </div>
    </div>
  );
}
