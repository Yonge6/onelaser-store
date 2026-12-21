import { useState } from "react";
import { t, tf } from "../i18n.js";
import { homeReviews, reviewSets, trustpilot } from "../data/site.js";
import { reviewTime } from "../data/listPages.js";
import { MAKER_PLAYLIST, STORIES } from "../data/supportPages.js";
import { Icon, Link } from "../components/ui.jsx";
import { Crumb, External, VideoCard } from "./supportParts.jsx";
import "../list.css";

/* Owner reviews: pages/reviews in the store (template page.os26-reviews), #/pages/reviews here. Every review the site
   already shows (src/data/site.js), word for word, sorted by machine; the scores are the machine pages' own. */
const once = (list) => { const seen = new Set(); return list.filter((r) => { const k = `${r.name}|${r.product}`; return !seen.has(k) && seen.add(k); }); };
const family = (r) => (/^Hydra/.test(r.product) ? "Hydra" : /^XRF/.test(r.product) ? "XRF" : r.product === "XT" ? "XT" : "Trustpilot");
const ALL = once([...reviewSets.xrf.items, ...reviewSets.hydra.items, ...homeReviews.items, ...trustpilot.items.map((r) => ({ ...r, product: "Trustpilot" }))]);
const LIST = [...ALL].sort((a, b) => reviewTime(b.date) - reviewTime(a.date));
const TABS = ["All", "XRF", "Hydra", "XT", "Trustpilot"].map((k) => [k, k === "All" ? LIST : LIST.filter((r) => family(r) === k)]).filter(([, l]) => l.length);
const STEP = 12;

export default function Reviews() {
  const [tab, setTab] = useState("All");
  const [n, setN] = useState(STEP);
  const list = TABS.find(([k]) => k === tab)[1];
  return (
    <div className="sup rv">
      <section className="sup-hero">
        <div className="container sup-hero-split rv-hero">
          <div>
            <Crumb here={t("Reviews")} />
            <h1>{t("What owners say")}</h1>
            <p className="sup-lead">{t("Real reviews from people who run a OneLaser in their shop, garage or classroom, word for word.")}</p>
            <p className="rv-score"><b>{homeReviews.average}</b><span><i aria-hidden="true">★★★★★</i>{tf("Average of {n} reviews on our product pages", { n: homeReviews.count })}</span></p>
          </div>
          <ul className="rv-machines">
            {homeReviews.machines.map((m) => <li key={m.handle}><Link to={`/products/${m.handle}`}><b>{m.name}</b><span><i aria-hidden="true">★</i> {m.avg}</span><em>{tf("{n} reviews", { n: m.count })}</em></Link></li>)}
            <li><a href={trustpilot.url} target="_blank" rel="noreferrer"><b>Trustpilot <External /></b><span><i aria-hidden="true">★</i> {trustpilot.score}</span><em>{tf("{n} reviews", { n: trustpilot.count })}</em></a></li>
          </ul>
        </div>
      </section>
      <section className="container sup-sec" aria-label={t("Reviews")}>
        <div className="rv-tabs" role="group" aria-label={t("Show reviews of")}>
          {TABS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === tab} className={k === tab ? "on" : undefined} onClick={() => { setTab(k); setN(STEP); }}>{k === "All" ? t("All") : k}<small>{l.length}</small></button>)}
        </div>
        <div className="rv-list">
          {list.slice(0, n).map((r) => (
            <figure key={`${r.name}|${r.product}`}>
              <span className="rv-stars" role="img" aria-label={`${r.rating || 5} / 5`}>{"★".repeat(r.rating || 5)}<i>{"★".repeat(5 - (r.rating || 5))}</i></span>
              <blockquote>{r.text}</blockquote>
              <figcaption>
                <span className="rv-face" aria-hidden="true">{r.name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("")}</span>
                <span><b>{r.name}</b><small>{r.product} · {r.date}</small></span>
              </figcaption>
            </figure>
          ))}
        </div>
        {n < list.length && <p className="rv-more"><button type="button" className="ih-btn line" onClick={() => setN(n + STEP)}>{t("Show more reviews")}</button></p>}
        {(tab === "All" || tab === "Trustpilot") && <p className="rv-note">{`Trustpilot · ${trustpilot.asOf}: `}{t("Showing a selection of our 4 and 5-star reviews.")}</p>}
        <p className="rv-note">{t("The scores count every review on our product pages. Reviews written before the machine arrived are not listed here.")}</p>
      </section>
      <section className="container sup-sec" aria-labelledby="rv-films">
        <div className="ct-head">
          <h2 id="rv-films" className="sup-h2">{t("Hear it from the shop floor")}</h2>
          <a className="sup-go" href={MAKER_PLAYLIST} target="_blank" rel="noreferrer">{t("Watch the series on YouTube")}<External /></a>
        </div>
        <div className="sup-videos sup-videos-4">{STORIES.map((v) => <VideoCard key={v.id} video={v} />)}</div>
      </section>
      <section className="container sup-sec">
        <div className="sup-band">
          <div><h2>{t("Own a OneLaser?")}</h2><p>{t("Tell us what you make with it. Share your story for a chance to be featured.")}</p></div>
          <div className="sup-cta"><Link to="/pages/testimonials" className="btn-primary">{t("Share your story")} <Icon name="arrow" size={16} /></Link></div>
        </div>
      </section>
    </div>
  );
}
