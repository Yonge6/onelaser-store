import { useEffect, useState } from "react";
import { figure, t, tf } from "../i18n.js";
import { asset, byHandle, money } from "../lib.js";
import { VERSIONS, versionIn } from "../data/compare.js";
import { useCardClip } from "./cardClip.jsx";
import TalkBand from "./TalkBand.jsx";

/* A machine in two versions (Cobra Galvo F30 / M60) at the end of its page, in the cards of "Which size fits your shop?"
   (CompareEntry, CompareMachines.jsx). The table is the page's own: the buttons open it as "F30 or M60? See the difference"
   under the choice of the laser does (data-os26-anchor, src/shopify/pdp.js). They are links to it: in the theme editor and in a browser
   without <dialog> there are no popups, and the table stands in the page. */
/* Read in the page's own buy box alone (the one pdp.js works in), and among all its ticked options: a picker of another product
   earlier in the page, or a package asked for before the version, named the wrong one (gpt-review 12-24, blocked). */
const picked = () => versionIn([...(document.querySelector(".os26-pdp .product__info-container")?.querySelectorAll("variant-selects input:checked, variant-selects option:checked") || [])].map((x) => x.value)) || document.querySelector("media-gallery")?.dataset.os26Version;
/** The version ticked in the buy box. spin.js marks it on the gallery too, but not in a browser without <dialog> (gpt-review 12-24, blocked), so the choice itself is heard. */
function usePicked(first) {
  const [key, setKey] = useState(() => picked() || first);
  useEffect(() => {
    const see = () => setKey(picked() || first), g = document.querySelector("media-gallery"), mo = new MutationObserver(see);
    see(); document.addEventListener("change", see);
    if (g) mo.observe(g, { attributes: true, attributeFilter: ["data-os26-version"] });
    return () => { document.removeEventListener("change", see); mo.disconnect(); };
  }, [first]);
  return key;
}
/** The option's price; x while there is none, in the draft alone (snippets/os26-pdp.liquid draws the same there). */
function priceOf(handle, key) {
  const v = byHandle[handle]?.variants?.find((x) => x.title?.toLowerCase().includes(key));
  return v?.price > 0 ? money(v.price) : document.getElementById("price-os26-draft") ? "$x,xxx" : "";
}
function Version({ handle, v, here, other, table }) {
  const turn = useCardClip({ src: v.clip });
  const card = (
    <>
      <span className="cm-entry-pic"><span className={`cm-turn tall${turn.cls}`}><img src={asset(`spin-cobra-galvo-${v.key}-c33.webp`)} alt="" loading="lazy" />{turn.clip}</span></span>
      <span className="cm-entry-name"><b>{v.name}</b>{here && <em>{t("Now Viewing")}</em>}</span>
      <span className="cm-entry-facts">{v.facts.map(([k, x]) => <span key={k}><small>{t(k)}</small><b>{/^[\d.]+ ×/.test(x) ? figure(x) : t(x)}</b></span>)}</span>
      <span className="cm-entry-for">{t(v.bestFor)}</span>
      <span className="cm-entry-foot"><strong>{priceOf(handle, v.key)}</strong>{!here && <i>{t("Compare")} ›</i>}</span>
    </>
  );
  return <li {...turn.card}>{here ? <div className="cm-entry-m here">{card}</div> : <a className="cm-entry-m" aria-label={tf("Compare {a} with {b}", { a: other.name, b: v.name })} {...table}>{card}</a>}</li>;
}
export default function CompareVersions({ handle, talk }) {
  const { list, popup } = VERSIONS[handle];
  const now = usePicked(list[0].key);
  const table = { href: "#Compare", "aria-haspopup": "dialog", "data-os26-anchor": "Compare", "data-os26-title": popup };
  return (
    <section className="cm-entry">
      <div className="cm-entry-head">
        <div>
          <h2>{t("Which laser fits your work?")}</h2>
          <p>{t("Same tower, same marking area, same controls. The laser is what changes.")}</p>
        </div>
        <a className="cm-entry-go" {...table}>{t("Compare all specs")}</a>
      </div>
      <ul className="cm-entry-row n2">
        {list.map((v) => <Version key={v.key} handle={handle} v={v} here={v.key === now} other={list.find((x) => x !== v)} table={table} />)}
      </ul>
      {talk && <TalkBand handle={handle} />}
    </section>
  );
}
