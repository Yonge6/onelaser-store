/* "Compare models" on a machine's page, as apple.com compares iPhones: two or three machines side by side (three on a
   wide screen, two on a phone), each column with its own picker on top. The pickers stay under the menu while the table
   scrolls, so any column can be switched without going back up. Picking a machine another column already shows swaps
   the two. The machine of the page starts in the first column.
   Specs come from the bundled catalog (the store's own spec tables); prices and which machines are on sale come from
   the store (mergeLive): a machine the store does not sell right now is not offered.
   dark: on the preview's black product page; the store's machine pages are white. In the store it sits above the footer
   of every machine page (snippets/os26-chrome.liquid). */
import { useEffect, useMemo, useState } from "react";
import { t } from "../i18n.js";
import { byHandle, img, money } from "../lib.js";
import { COMPARE_EXTRA, COMPARE_LINES } from "../data/site.js";
import { Link } from "./ui.jsx";

export const COMPARE_ROWS = ["Laser source", "Work area", "Max engraving speed", "Acceleration", "Positioning accuracy", "Max resolution", "Key capability"];

/* Every machine that can be compared, by product line (COMPARE_LINES). A machine of COMPARE_EXTRA (not in the bundled
   catalog yet) takes its short name and specs from there, its price and picture from the store; the GitHub preview has
   no store, so there it is not offered. */
export function comparable() {
  return COMPARE_LINES.flatMap(([line, handles]) => handles.map((h) => {
    const p = byHandle[h];
    const x = COMPARE_EXTRA[h];
    const m = x ? p && { ...p, ...x } : p?.specs ? p : null;
    return m && { ...m, line };
  })).filter(Boolean);
}

/* The page's machine first, then its own series, then one flagship of each other line. */
function startSet(list, handle) {
  const here = list.find((m) => m.handle === handle);
  const rest = list.filter((m) => m !== here);
  const same = here ? rest.filter((m) => m.line === here.line) : [];
  const flagship = ["xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", "onelaser-xrf-desktop-laser-machine", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "cobra-10-100w-co2-laser-engraver-cutter"].map((h) => rest.find((m) => m.handle === h)).filter(Boolean);
  return [here, ...same, ...flagship, ...rest].filter((m, i, a) => m && a.indexOf(m) === i).slice(0, 3).map((m) => m.handle);
}

const wide = () => typeof window === "undefined" || !window.matchMedia("(max-width: 860px)").matches;

export default function CompareMachines({ handle, dark = false }) {
  const list = useMemo(comparable, []);
  const [picks, setPicks] = useState(() => startSet(list, handle));
  const [three, setThree] = useState(wide);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const on = () => setThree(!mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  if (list.length < 2 || !list.some((m) => m.handle === handle)) return null; // only on the page of a machine it can compare
  const n = three ? 3 : 2;
  const shown = picks.slice(0, n).map((h) => list.find((m) => m.handle === h)).filter(Boolean);
  const pick = (col, h) => setPicks((was) => {
    const next = [...was];
    const other = next.indexOf(h);
    if (other !== -1) next[other] = next[col]; // already in another column: the two change places
    next[col] = h;
    return next;
  });
  const groups = [...new Set(list.map((m) => m.line))];
  return (
    <section id="pdp-compare" className={`cm${dark ? " dark" : ""}`}>
      <h2>{t("Compare models")}</h2>
      <p className="cm-sub">{t(n === 3 ? "Pick any three machines to see them side by side." : "Pick any two machines to see them side by side.")}</p>
      <div className={`cm-table n${shown.length}`}>
        <div className="cm-bar">
          {shown.map((m, col) => (
            <label key={col} className="cm-pick">
              <span className="cm-sr">{t("Choose a machine")}</span>
              <select value={m.handle} onChange={(e) => pick(col, e.target.value)}>
                {groups.map((g) => (
                  <optgroup key={g} label={g}>
                    {list.filter((x) => x.line === g).map((x) => <option key={x.handle} value={x.handle}>{x.name.replace(/™/g, "")}</option>)}
                  </optgroup>
                ))}
              </select>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </label>
          ))}
        </div>
        <div className="cm-row cm-heads">
          {shown.map((m) => (
            <div key={m.handle} className="cm-head">
              <Link to={`/products/${m.handle}`} className="cm-img" tabIndex={-1} aria-hidden="true"><img src={img(m.images[0], 500)} alt="" loading="lazy" /></Link>
              <b>{m.name}</b>
              <p className="cm-price">{m.priceVaries && <span>{t("From")}</span>}<strong>{money(m.price)}</strong>{m.compareAt > m.price && <s>{money(m.compareAt)}</s>}</p>
              {m.handle === handle ? <span className="cm-here">{t("Now Viewing")}</span> : <Link to={`/products/${m.handle}`} className="cm-more">{t("Learn more")}</Link>}
            </div>
          ))}
        </div>
        {COMPARE_ROWS.map((r) => (
          <div key={r} className="cm-row">
            <h3>{t(r)}</h3>
            {shown.map((m) => <p key={m.handle}>{m.specs[r] || "—"}</p>)}
          </div>
        ))}
        <div className="cm-row">
          <h3>{t("Best for")}</h3>
          {shown.map((m) => <p key={m.handle} className="cm-soft">{m.bestFor ? t(m.bestFor) : "—"}</p>)}
        </div>
      </div>
    </section>
  );
}
