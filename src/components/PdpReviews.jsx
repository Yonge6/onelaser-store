import { homeReviews } from "../data/site.js";
import { t, tf } from "../i18n.js";

/* Store reviews on a machine page that has none of its own yet (the user, 12-17, from marketing's page: "三点都加").
   Said as it is: this machine has no owner reviews on its page yet; the reviews shown are real reviews of other OneLaser
   machines (homeReviews in src/data/site.js, copied word for word from Judge.me), each naming the machine it is about.
   The score and count are the home page's, so the two never disagree. Initials, never faces (real reviewers). */
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export default function PdpReviews({ name }) {
  const family = (name || "").split(" ")[0];
  // the same family first (Hydra owners on a Hydra page), then the others
  const items = [...homeReviews.items].sort((a, b) => Number(b.product.startsWith(family)) - Number(a.product.startsWith(family))).slice(0, 4);
  return (
    <section className="os26-revs" aria-labelledby="os26-revs-h">
      <div className="os26-revs-in">
        <p className="os26-revs-kicker">{t("Real owner reviews")}</p>
        <div className="os26-revs-head">
          <h2 id="os26-revs-h">{t("What OneLaser owners say.")}</h2>
          <p className="os26-revs-score">
            <span className="os26-revs-stars" aria-hidden="true">★★★★★</span>
            <b>{homeReviews.average}</b>
            <span>{t("out of 5")} · {homeReviews.count} {t("machine reviews")}</span>
          </p>
        </div>
        <p className="os26-revs-note">{tf("The {name} doesn't have owner reviews yet. Here's what owners of other OneLaser machines say, each about the machine they bought.", { name })}</p>
        <div className="os26-revs-row">
          {items.map((r) => (
            <figure key={r.name}>
              <span className="os26-revs-stars" aria-label="5 / 5">★★★★★</span>
              <blockquote>“{r.text}”</blockquote>
              <figcaption>
                <span className="os26-revs-av" aria-hidden="true">{initials(r.name)}</span>
                <b>{r.name}</b>
                <small>{r.product} · {r.date}{r.verified ? ` · ${t("Verified buyer")}` : ""}</small>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
