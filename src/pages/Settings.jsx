import { useEffect, useRef, useState } from "react";
import { t, tf } from "../i18n.js";
import { asset } from "../lib.js";
import { Icon, Link } from "../components/ui.jsx";
import { GROUP_OF, GROUPS, NO_TABLE, NONE, SHOP_FOR, TABS, airName, dpiOrLens, jobName, materialName } from "../data/laserSettings.js";
import "../settings.css";

/* Laser settings for different materials: #/laser-settings here, /pages/laser-cutter-engraving-settings-for-different-materials
   in the store (template page.os26-settings). Pick the laser power, then find the material by name or group; each material
   is a small table that fits a phone. The values are the live page's, word for word (src/data/laserSettings.js).
   All six powers are drawn, the ones not picked are hidden, so the page drawn ahead of time holds every value. */

const TICKET = "https://zohodesk.1laser.com/portal/en/newticket";
const KEY = "onelaser-laser-power";
const savedPower = () => { try { return TABS.findIndex((x) => x.id === localStorage.getItem(KEY)); } catch { return -1; } };

const fitsText = (fits) => fits.map(([name, tube]) => (tube === "RF tube" ? tf("{machine} (RF tube)", { machine: name }) : tube === "glass tube" ? tf("{machine} (glass tube)", { machine: name }) : name)).join(" · ");
const cell = (v) => (v === NONE ? <span className="lset-x" title={t("No setting at this power")}>×</span> : v);

/* Pictures on top of the numbers (the numbers stay, people type them into their laser software). All drawn with plain
   elements that hold no text, so the table reads the same to a screen reader and to scripts/check-laser-settings.mjs.
   Speed: a bar on a log scale within the picked laser power (1000 mm/s engraving next to 2 mm/s cutting).
   Power: 0-100 %, the part below the minimum lighter. Air: one or two of two steps. Thickness: a plank per cut row,
   taller for thicker material, filled when there is a setting and only outlined (×) when there is none. */
const num = (v) => (v === NONE ? null : Number(v));
const speedWidth = (v, top) => `${Math.max(6, Math.round((Math.log10(v + 1) / Math.log10(top + 1)) * 100))}%`;
const SpeedBar = ({ v, top }) => (num(v) == null ? null : <span className="lset-bar-track" aria-hidden="true"><span className="lset-bar-fill" style={{ width: speedWidth(num(v), top) }} /></span>);
function PowerBar({ min, max }) {
  const lo = num(min), hi = num(max);
  if (hi == null) return null;
  return <span className="lset-bar-track" aria-hidden="true">
    {lo != null && lo < hi && <span className="lset-bar-low" style={{ width: `${lo}%` }} />}
    <span className="lset-bar-fill" style={lo != null && lo < hi ? { left: `${lo}%`, width: `${hi - lo}%` } : { width: `${hi}%` }} />
  </span>;
}
const AirSteps = ({ air }) => (air === NONE ? null : <span className={`lset-air lset-air-${air}`} aria-hidden="true"><i /><i /></span>);
/** Thickness in mm of a cut row ("3mm" → 3), null for an engraving row ("/"). */
const mm = (thick) => (thick === "/" ? null : parseFloat(thick));

function MaterialCard({ material, tabId, index, top }) {
  const id = `lset-${tabId}-${index}`;
  const shop = SHOP_FOR[material.name];
  const cuts = material.rows.filter(([thick]) => mm(thick) != null);
  const thickest = Math.max(0, ...cuts.map(([thick]) => mm(thick)));
  const canCut = cuts.filter(([, , speed]) => speed !== NONE);
  const most = canCut.reduce((m, row) => (mm(row[0]) > mm(m[0]) ? row : m), canCut[0]);
  return (
    <article className="lset-card" aria-labelledby={id}>
      <header>
        <div>
          <h3 id={id}>{materialName(material.name)}</h3>
          {cuts.length ? <p className="lset-reach">{most ? tf("Cuts up to {thickness}", { thickness: most[0] }) : t("No cut setting at this power")}</p> : <p className="lset-reach">{t("Engraving only")}</p>}
        </div>
        {shop && <Link to={shop[0]} className="lset-shop">{shop[1]()}<Icon name="chevron" size={14} /></Link>}
      </header>
      <table>
        <thead><tr>
          <th scope="col">{t("Process")}</th>
          <th scope="col">{t("Speed (mm/s)")}</th>
          <th scope="col">{t("Power (%)")}<small>{t("min / max")}</small></th>
          <th scope="col">{t("Air")}</th>
          <th scope="col">{t("DPI / lens")}</th>
        </tr></thead>
        <tbody>{material.rows.map(([thick, job, speed, min, max, air, dpi], r) => (
          <tr key={r} className={speed === NONE ? "lset-off" : ""}>
            <th scope="row">{jobName(job)}{thick !== "/" && <small><span className="lset-plank" aria-hidden="true" style={{ height: `${Math.round(4 + (12 * mm(thick)) / thickest)}px` }} />{thick}</small>}</th>
            <td>{cell(speed)}<SpeedBar v={speed} top={top} /></td>
            <td>{min === NONE && max === NONE ? cell(NONE) : <>{cell(min)}<i> / </i>{cell(max)}</>}<PowerBar min={min} max={max} /></td>
            <td>{air === NONE ? cell(air) : airName(air)}<AirSteps air={air} /></td>
            <td>{cell(dpiOrLens(dpi))}</td>
          </tr>
        ))}</tbody>
      </table>
    </article>
  );
}

export default function Settings() {
  const [at, setAt] = useState(0);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  useEffect(() => { const i = savedPower(); if (i > 0) setAt(i); }, []);
  /* On a phone the power buttons are one row that scrolls sideways: keep the picked one in sight (the row only, not the page). */
  const row = useRef(null);
  useEffect(() => {
    const box = row.current, on = box?.querySelector('[aria-pressed="true"]');
    if (box && on && box.scrollWidth > box.clientWidth) box.scrollTo({ left: on.offsetLeft - box.offsetLeft - 16, behavior: "smooth" });
  }, [at]);
  const pick = (i) => { setAt(i); try { localStorage.setItem(KEY, TABS[i].id); } catch { /* private mode: this visit only */ } };

  const words = query.trim().toLowerCase();
  const shows = (m) => (!group || GROUP_OF[m.name] === group) && (!words || m.name.toLowerCase().includes(words) || materialName(m.name).toLowerCase().includes(words));
  const tab = TABS[at];
  const count = tab.materials.filter(shows).length;
  const inGroup = (g) => tab.materials.filter((m) => GROUP_OF[m.name] === g).length;

  return (
    <div className="lset">
      <section className="lset-hero">
        <div className="container lset-hero-in">
          <div className="lset-hero-copy">
            <p className="lset-crumb"><Link to="/wiki">{t("Knowledge Center")}</Link><span aria-hidden="true">/</span>{t("Laser settings")}</p>
            <h1>{t("Laser settings by material")}</h1>
            <p>{t("Starting speed, power, air assist and DPI or lens for your OneLaser.")}</p>
          </div>
          <img className="lset-hero-pic" src={asset("hero-still-xrf-maker.webp")} alt={t("A OneLaser XRF owner setting up a job in a home workshop")} width="2048" height="882" fetchPriority="high" />
        </div>
      </section>

      <div className="container lset-step-1">
        <h2 className="lset-step">{t("1. Pick your laser power")}</h2>
        <button type="button" className="lset-missing" onClick={() => document.getElementById("lset-missing")?.scrollIntoView({ behavior: "smooth", block: "center" })}>{t("Don’t see your laser?")}</button>
      </div>
      <div className="lset-bar">
        <div className="container">
          <div className="lset-powers" ref={row} role="group" aria-label={t("Laser power")}>
            {TABS.map((x, i) => (
              <button key={x.id} type="button" aria-pressed={i === at} onClick={() => pick(i)}>
                <b>{x.watts}<span>{x.kind}</span></b>
                <small>{x.fits.length ? fitsText(x.fits) : "—"}</small>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container lset-body">
        <p className="lset-fit"><b>{tab.watts} {tab.kind}</b>{tab.fits.length ? <>: {fitsText(tab.fits)}</> : null}</p>
        <h2 className="lset-step">{t("2. Find your material")}</h2>
        <div className="lset-find">
          <label className="lset-search">
            <Icon name="search" size={18} />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search, e.g. acrylic")} aria-label={t("Search materials")} />
          </label>
          <div className="lset-groups" role="group" aria-label={t("Material groups")}>
            <button type="button" aria-pressed={!group} onClick={() => setGroup("")}>{tf("All {n}", { n: tab.materials.length })}</button>
            {GROUPS.filter(([g]) => inGroup(g)).map(([g, name]) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(group === g ? "" : g)}>{name()}<span>{inGroup(g)}</span></button>)}
          </div>
        </div>
        <div className="lset-legend">
          <p>{t("Thickness in mm · × = no setting at this power")}</p>
          <ul aria-hidden="true">
            <li><span className="lset-bar-track"><span className="lset-bar-fill" style={{ width: "70%" }} /></span>{t("Speed, fastest at this power = full bar")}</li>
            <li><span className="lset-bar-track"><span className="lset-bar-low" style={{ width: "30%" }} /><span className="lset-bar-fill" style={{ left: "30%", width: "40%" }} /></span>{t("Power, 0–100 %, light part below the minimum")}</li>
            <li><span className="lset-air lset-air-high"><i /><i /></span>{t("Air: one step low, two steps high")}</li>
            <li><span className="lset-plank" style={{ height: "10px" }} />{t("Taller plank = thicker material")}</li>
          </ul>
        </div>

        {TABS.map((x, i) => (
          <div key={x.id} className="lset-list" hidden={i !== at} aria-label={`${x.watts} ${x.kind}`}>
            {x.materials.map((m, n) => <div key={n} className="lset-item" hidden={!shows(m)}><MaterialCard material={m} tabId={x.id} index={n} top={x.top} /></div>)}
          </div>
        ))}
        {count === 0 && <div className="lset-empty">
          <p>{tf("No material matches “{q}” at {power}.", { q: query.trim() || "…", power: `${tab.watts} ${tab.kind}` })}</p>
          <button type="button" className="btn-soft" onClick={() => { setQuery(""); setGroup(""); }}>{t("Show all materials")}</button>
        </div>}

        <section className="lset-help">
          <h2>{t("Before your first job")}</h2>
          <ul>
            <li><Icon name="target" size={24} tone /><h3>{t("Test on scrap first")}</h3><p>{t("Every machine, lens and batch of material is a little different. Run a small test, then adjust speed and power.")}</p></li>
            <li id="lset-missing"><Icon name="help" size={24} tone /><h3>{t("Don’t see your laser?")}</h3><p>{tf("No settings yet for {machines}.", { machines: NO_TABLE.join(", ") })}</p><Link href={TICKET}>{t("Ask support")}</Link></li>
            <li><Icon name="headset" size={24} tone /><h3>{t("1-on-1 live video help")}</h3><p>{t("One hour of live video with a OneLaser technician for your machine and materials.")}</p><Link to="/products/engineer-1-on-1-training-support">{t("Book a 1-on-1 session")}</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}
