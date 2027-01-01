/* Pictures: each machine turns by itself, with the clip its home card plays (cardVideo), wherever machines are compared;
   the pointer on it stops it. Until the clip runs, and for the models without one (XT, first-generation Hydras), the same
   front view the listing cards show (frontImg), framed alike and centred. */
/* "Compare models", as apple.com compares iPhones: two or three machines side by side (three on a wide screen, two on a
   phone), each column with its own picker on top. The pickers stay under the menu while the table scrolls, so any
   column can be switched without going back up. Picking a machine another column already shows swaps the two.
   The specs come in groups (src/data/compare.js). A row where every machine shown has the same value is folded into one
   line marked "Same" and drawn quieter; a row where they differ keeps one value per column, in full strength, with a
   mark at its name. "Show differences only" hides the folded rows.
   Prices and which machines are on sale come from the store (mergeLive): a machine the store does not sell right now is
   not offered.
   Where it is: on a machine's page (handle = that machine, first column) and under the machines listing (picks and
   onPicks from Collection.jsx, which ties the cards' "Compare" boxes to the columns).
   dark: on the preview's black product page; the store's pages are white. In the store a machine page has it above the
   footer (snippets/os26-chrome.liquid). */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { figure, t, tf } from "../i18n.js";
import { byHandle, frontImg, img, isTopDialog, lockScroll, money, useFocusTrap } from "../lib.js";
import { layer } from "../shopify/shop.js";
import { cardVideo, COMPARE_EXTRA, COMPARE_LINES, COMPARE_NOT_BESIDE } from "../data/site.js";
import { mayMove, useCardClip } from "./cardClip.jsx";
import { ROW_GROUPS, SPECS, SPEC_WORDS, VERSIONS } from "../data/compare.js";
import CompareVersions from "./CompareVersions.jsx";
import TalkBand from "./TalkBand.jsx";
import { Icon, Link } from "./ui.jsx";

const WORDS = new Set(SPEC_WORDS);
const value = (v) => (v ? (WORDS.has(v) ? t(v) : figure(v)) : "—");
/* The metric figure after the inches or pounds, on the next line when both do not fit, never broken in the middle on a wide screen; two versions (Pro · Hybrid) one under the other. */
const METRIC = /([(（][^()（）]*(?:mm|kg)[)）])/;
const figureLines = (v) => {
  const s = value(v).replace(/(\d) (?=(?:in|lb|mm|kg)(?![A-Za-z]))/g, "$1\u00a0"); // the unit stays with its figure
  if (!METRIC.test(s)) return s;
  return s.split(/ · (?=\p{L}[^·]*[(（])/u).map((line, i) => <span key={i} className="cm-line">{line.split(METRIC).map((x, k) => (k % 2 ? <span key={k} className="cm-metric">{x}</span> : x))}</span>);
};

/* Every machine that can be compared, by product line (COMPARE_LINES), with its spec rows. A machine of COMPARE_EXTRA
   (not in the bundled catalog yet) takes its short name from there, its price and picture from the store; the GitHub
   preview has no store, so there it is not offered. handle: the machine whose page this is; the machines of
   COMPARE_NOT_BESIDE are left out there, except on their own page. */
export function comparable(handle = null) {
  return COMPARE_LINES.flatMap(([line, handles]) => handles.map((h) => {
    if (handle && h !== handle && COMPARE_NOT_BESIDE.includes(h)) return null;
    const p = byHandle[h];
    const x = COMPARE_EXTRA[h];
    return p && SPECS[h] ? { ...p, ...x, line, spec: SPECS[h] } : null;
  })).filter(Boolean);
}

/* The page's machine first, then its own line, then one flagship of each other line. */
export function startSet(list, handle) {
  const here = list.find((m) => m.handle === handle);
  const rest = list.filter((m) => m !== here);
  const same = here ? rest.filter((m) => m.line === here.line) : [];
  const flagship = ["xrf-gen2-desktop-laser-38w-70w-rf-metal-tube", "onelaser-xrf-desktop-laser-machine", "hydra-9-gen-2-70w-rf-co2-dual-laser-machine", "cobra-10-100w-co2-laser-engraver-cutter"].map((h) => rest.find((m) => m.handle === h)).filter(Boolean);
  return [here, ...same, ...flagship, ...rest].filter((m, i, a) => m && a.indexOf(m) === i).map((m) => m.handle);
}

const PHONE = "(max-width: 860px)";
/** How many columns the table shows: 3 on a wide screen, 2 on a phone. */
export function useCompareColumns() {
  const [n, setN] = useState(() => (typeof window !== "undefined" && window.matchMedia(PHONE).matches ? 2 : 3));
  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    const on = () => setN(mq.matches ? 2 : 3);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return n;
}

/* Photos with a wide empty margin: where the machine sits in the photo, [left, top, right, bottom] as fractions, then the
   photo's width ÷ height. Framed on the machine itself, so it is centred and as large as its neighbours (the other
   pictures are cut to the machine already). Kept by photo: a new photo in the store is simply shown whole and centred. */
const MARGINS = [
  ["home-product-xrf.png", [0.083, 0.405, 0.917, 0.611, 1]],
  ["home-product-vertigo.png", [0.191, 0.152, 0.806, 0.855, 1]],
  ["d4f70b20ae08baa91175811c4f952f6f", [0.109, 0.207, 0.889, 0.857, 1.126]], // Hydra 9, previous generation
  ["b208d4aba7990af021c0b2224580ee1c", [0.091, 0.334, 0.911, 0.794, 1.124]], // Hydra 16, previous generation
];
function HeadPicture({ src }) {
  const c = MARGINS.find(([name]) => src?.includes(name))?.[1];
  if (!c) return <img src={img(src, 500)} alt="" loading="lazy" />;
  const [l, t0, r, b, a] = c;
  const pct = (v) => `${(-v * 100).toFixed(2)}%`;
  return <img className="framed" src={img(src, 1000)} alt="" loading="lazy" style={{ width: `min(${(82 / (r - l)).toFixed(1)}cqw, ${((78 * a) / (b - t0)).toFixed(1)}cqh)`, translate: `${pct((l + r) / 2)} ${pct((t0 + b) / 2)}` }} />;
}
/* One machine in a comparison: a <Tag> whose picture turns (children gets the picture). Give it key={m.handle}: another
   machine is another clip. dark: the clips are on white, so a black page keeps the still picture. */
function Turning({ tag: Tag, m, dark, className, children }) {
  const turn = useCardClip(dark ? null : cardVideo[m.handle]);
  return <Tag className={className} {...turn.card}>{children(<span className={`cm-turn${turn.cls}`}><HeadPicture src={frontImg(m)} />{turn.clip}</span>)}</Tag>;
}
export default function CompareMachines({ handle = null, picks: given, onPicks, dark = false, id = "compare" }) {
  const list = useMemo(() => comparable(handle), [handle]);
  const [own, setOwn] = useState(() => startSet(list, handle));
  const [diffOnly, setDiffOnly] = useState(false);
  const n = useCompareColumns();
  const picks = given || own;
  const setPicks = onPicks || setOwn;
  if (list.length < 2 || (handle && !list.some((m) => m.handle === handle))) return null; // a machine page: only for a machine it can compare
  const shown = picks.map((h) => list.find((m) => m.handle === h)).filter(Boolean).slice(0, n);
  if (shown.length < 2) return null;
  const pick = (col, h) => {
    const next = shown.map((m) => m.handle);
    const other = next.indexOf(h);
    if (other !== -1) next[other] = next[col]; // already in another column: the two change places
    next[col] = h;
    setPicks([...next, ...picks.filter((x) => !next.includes(x))]);
  };
  const lines = [...new Set(list.map((m) => m.line))];
  const rowsOf = (rows) => rows.map((r) => {
    const vals = shown.map((m) => m.spec[r]);
    return { r, vals, same: vals.every((v) => v === vals[0]) };
  }).filter((x) => x.vals.some(Boolean));
  const all = ROW_GROUPS.map(([g, rows]) => [g, rowsOf(rows)]);
  const differ = all.reduce((k, [, rows]) => k + rows.filter((x) => !x.same).length, 0);
  const groups = all.map(([g, rows]) => [g, rows.filter((x) => !(diffOnly && x.same))]).filter(([, rows]) => rows.length);
  return (
    <section id={id} className={`cm${dark ? " dark" : ""}`}>
      <h2>{t("Compare models")}</h2>
      <p className="cm-sub">{t(n === 3 ? "Pick any three machines to see them side by side." : "Pick any two machines to see them side by side.")}</p>
      <div className={`cm-table n${shown.length}`}>
        <div className="cm-bar">
          {shown.map((m, col) => (
            <label key={col} className="cm-pick">
              <span className="cm-sr">{t("Choose a machine")}</span>
              <select value={m.handle} onChange={(e) => pick(col, e.target.value)}>
                {lines.map((g) => (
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
            <Turning key={m.handle} tag="div" m={m} dark={dark} className="cm-head">{(picture) => <>
              <Link to={`/products/${m.handle}`} className="cm-img" tabIndex={-1} aria-hidden="true">{picture}</Link>
              <b>{m.name}</b>
              <p className="cm-price">{m.priceVaries && <span>{t("From")}</span>}<strong>{money(m.price)}</strong>{m.compareAt > m.price && <s>{money(m.compareAt)}</s>}</p>
              {m.handle === handle ? <span className="cm-here">{t("Now Viewing")}</span> : <Link to={`/products/${m.handle}`} className="cm-more">{t("Learn more")}</Link>}
              {m.bestFor && <p className="cm-best">{t(m.bestFor)}</p>}
            </>}</Turning>
          ))}
        </div>
        <div className="cm-tools">
          <span><i className="cm-dot" aria-hidden="true" />{differ ? tf("{n} specs differ", { n: differ }) : t("Every spec is the same")}</span>
          <label className="cm-switch">
            <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} />
            <i aria-hidden="true" />
            {t("Show differences only")}
          </label>
        </div>
        {groups.map(([g, rows]) => (
          <div key={g} className="cm-group">
            <h3>{t(g)}</h3>
            {rows.map(({ r, vals, same }) => (
              <div key={r} className={`cm-row${same ? " same" : " differs"}`}>
                <h4>{!same && <i className="cm-dot" aria-hidden="true" />}{t(r)}{same && <em>{t("Same")}</em>}</h4>
                {same ? <p className="cm-one">{figureLines(vals[0])}</p> : vals.map((v, i) => <p key={shown[i].handle}>{figureLines(v)}</p>)}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/* The comparison on a full-screen sheet with its own scroll; the pickers stay at the top of the sheet. Opened from the
   machines listing ("Compare models" above the list) and from a machine's page (CompareEntry). Put in the popup layer
   (#os26-layer: on an old-design page the only part our styles reach). Esc or the close button shuts it. */
export function CompareSheet({ handle = null, picks, onPicks, onClose }) {
  const box = useRef(null);
  useFocusTrap(box);
  useEffect(() => {
    const unlock = lockScroll();
    const esc = (e) => e.key === "Escape" && isTopDialog(box.current) && onClose();
    window.addEventListener("keydown", esc);
    return () => { unlock(); window.removeEventListener("keydown", esc); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <div ref={box} className="cm-sheet" role="dialog" aria-modal="true" aria-label={t("Compare models")}>
      <div className="cm-sheet-head"><button type="button" className="cm-sheet-x" aria-label={t("Close")} onClick={onClose}><Icon name="close" size={22} /></button></div>
      <div className="cm-sheet-body"><CompareMachines handle={handle} picks={picks} onPicks={onPicks} /></div>
    </div>,
    layer(),
  );
}

/* The machines the band on a machine's page shows: its own line in the line's order (Hydra 7, 9, 13, 16), this one among
   them; a line of one or two is filled up with the other lines' flagships. */
export function bandSet(list, handle) {
  const here = list.find((m) => m.handle === handle);
  if (!here) return [];
  const own = list.filter((m) => m.line === here.line);
  const more = startSet(list, handle).map((h) => list.find((m) => m.handle === h)).filter((m) => !own.includes(m));
  return [...own, ...more.slice(0, Math.max(0, 3 - own.length))];
}
/** A flat bed's size from its spec, "35.4 × 23.6 in (900 × 600 mm)" → { w: 900, d: 600, text: "35.4 × 23.6 in" }; null for a rotary machine. */
export const bedOf = (m) => {
  const x = /^([\d.]+ × [\d.]+ in) \(([\d,]+) × ([\d,]+) mm\)$/.exec(m.spec["Work area"] || "");
  return x && { text: x[1], w: Number(x[2].replace(/,/g, "")), d: Number(x[3].replace(/,/g, "")) };
};
/** What the band says: when speed and resolution are the same in the whole line, the size and the laser are left to choose. */
export function bandWords(show) {
  const one = (k) => show.every((m) => m.spec[k] && m.spec[k] === show[0].spec[k]);
  const sizes = new Set(show.map((m) => bedOf(m)?.text));
  return show.every((m) => m.line === show[0].line) && !sizes.has(undefined) && sizes.size === show.length && one("Max engraving speed") && one("Max resolution") ? "size" : "any";
}

/* The bed, drawn to one scale inside the largest bed of the row. It grows out of its corner when it comes on screen, then
   a laser point works over it once, and again for as long as the pointer is on the card (the user, 12-23: "可以给一点交互动效").
   Less motion asked for: the plain drawing (styles.css, .cm-bed). */
function Bed({ bed, big }) {
  const box = useRef(null);
  const [step, setStep] = useState(""); // "" drawn plainly, " wait" not seen yet, " on" in view: over and over (the user, 12-23), " on rest" scrolled away
  useEffect(() => {
    if (!mayMove()) return undefined;
    setStep(" wait");
    const io = new IntersectionObserver((es) => { const e = es[es.length - 1], seen = e.isIntersecting && e.intersectionRatio >= 0.6; setStep((was) => (seen ? " on" : was === " wait" ? was : " on rest")); }, { threshold: 0.6 });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  const r = big.w * 0.035;
  return (
    <svg ref={box} className={`cm-bed${step}`} viewBox={`0 0 ${big.w} ${big.d}`} width="72" height={Math.round((72 * big.d) / big.w)} style={{ "--bw": `${bed.w - 2 * r}px`, "--bd": `${bed.d - 2 * r}px` }} aria-hidden="true">
      <rect className="all" width={big.w} height={big.d} rx="40" />
      <svg y={big.d - bed.d} width={bed.w} height={bed.d}>
        <g className="grow">
          <rect className="own" width={bed.w} height={bed.d} rx="40" />
          <rect className="done" width={bed.w} height={bed.d} rx="40" />
        </g>
        <g className="down"><circle className="ray" cx={r} cy={r} r={r} /></g>
      </svg>
    </svg>
  );
}

/* On a machine's page: the machine among its own line, so the visitor sees what sets them apart without opening anything
   (the user, 12-20: "需要优化，你看下怎么设计更好"; before: three small pictures and a button). Each card: the picture,
   the bed drawn to one scale inside the largest bed of the row, who it is for, the price. A tap on another machine opens
   the comparison with this one and that one in the first two columns; the button opens it as it is. */
/** talk: the "Not ready to order yet?" band under it; off where the page has a block of its own for that (XRF, VertiGo). */
export function CompareEntry({ handle, dark = false, talk = !dark }) {
  const list = useMemo(() => comparable(handle), [handle]);
  const [picks, setPicks] = useState(null);
  const here = list.find((m) => m.handle === handle);
  // a machine that is in no line of the comparison (Cobra Galvo, a fiber laser among CO₂ ones): its versions beside each other, or the call alone
  if (VERSIONS[handle] && !dark) return <CompareVersions handle={handle} talk={talk} />;
  if (talk && !COMPARE_LINES.some(([, l]) => l.includes(handle))) return <section className="cm-entry"><TalkBand handle={handle} /></section>;
  if (!here || list.length < 2) return null;
  const start = startSet(list, handle);
  const show = bandSet(list, handle);
  const beds = show.map(bedOf);
  const big = { w: Math.max(...beds.map((b) => b?.w || 0)), d: Math.max(...beds.map((b) => b?.d || 0)) };
  const plain = (m) => m.name.replace(/™/g, "");
  const size = bandWords(show) === "size";
  const go = (h) => setPicks(h ? [handle, h, ...start.filter((x) => x !== handle && x !== h)] : start);
  return (
    <section className={`cm-entry${dark ? " dark" : ""}`}>
      <div className="cm-entry-head">
        <div>
          <h2>{size ? t("Which size fits your shop?") : t("Compare models")}</h2>
          <p>{size ? tf("Every {line} engraves at the same speed and resolution. What changes is the bed size and the laser.", { line: here.line.replace(/ Series$/, "") }) : tf("Put {name} side by side with any other OneLaser machine.", { name: here.name })}</p>
        </div>
        <button type="button" className="cm-entry-go" onClick={() => go()}>{t("Compare all specs")}</button>
      </div>
      <ul className={`cm-entry-row n${show.length}`}>
        {show.map((m, i) => {
          const at = m === here;
          const bed = beds[i];
          const card = (picture) => (
            <>
              <span className="cm-entry-pic">{picture}</span>
              <span className="cm-entry-name"><b>{plain(m)}</b>{at && <em>{t("Now Viewing")}</em>}</span>
              <span className="cm-entry-bed">
                {bed && <Bed bed={bed} big={big} />}
                <span><small>{t("Work area")}</small><b>{bed?.text || value(m.spec["Work area"])}</b></span>
              </span>
              {m.bestFor && <span className="cm-entry-for">{t(m.bestFor)}</span>}
              <span className="cm-entry-foot"><span>{m.priceVaries && t("From")} <strong>{money(m.price)}</strong></span>{!at && <i>{t("Compare")} ›</i>}</span>
            </>
          );
          return <Turning key={m.handle} tag="li" m={m} dark={dark}>{(picture) => at ? <div className="cm-entry-m here">{card(picture)}</div> : <button type="button" className="cm-entry-m" aria-haspopup="dialog" aria-label={tf("Compare {a} with {b}", { a: plain(here), b: plain(m) })} onClick={() => go(m.handle)}>{card(picture)}</button>}</Turning>;
        })}
      </ul>
      {talk && <TalkBand handle={handle} />}
      {picks && <CompareSheet handle={handle} picks={picks} onPicks={setPicks} onClose={() => setPicks(null)} />}
    </section>
  );
}
