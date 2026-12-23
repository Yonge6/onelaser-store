import { useState } from "react";
import { t, tf } from "../i18n.js";
import { Icon, Link } from "../components/ui.jsx";
import { storePic } from "../data/supportPages.js";
import "../support.css";

/* Parts the Support pages share (Contact.jsx, Community.jsx, Stories.jsx). */

export const Crumb = ({ here }) => (
  <p className="sup-crumb"><Link to="/">{t("Home")}</Link><span aria-hidden="true">/</span><span className="sup-crumb-here">{here}</span></p>
);

export const External = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></svg>
);

/** The small red line over a heading, as on the home page. */
export const Kicker = ({ children }) => <p className="ist-kicker">{children}</p>;

/** Questions that open one by one. items: [question(), answer()] */
export const Faq = ({ id, kicker, title, items }) => (
  <section className="container sup-sec sup-faq inf-faq" aria-labelledby={id}>
    <Kicker>{kicker}</Kicker>
    <h2 id={id} className="sup-h2">{title}</h2>
    {items.map(([q, a], i) => (
      <details key={i}>
        <summary>{q()}<Icon name="plus" size={18} /></summary>
        <p>{a()}</p>
      </details>
    ))}
  </section>
);

/* A video from YouTube: the store's own cover picture until it is played, so nothing loads from YouTube before that
   (privacy-enhanced player). The title is the published one, word for word. */
export function VideoCard({ video, lead = false, level = 3, late = false }) {
  const [on, setOn] = useState(false);
  const Title = `h${level}`;
  return (
    <article className={`sup-video${lead ? " sup-video-first" : ""}`}>
      <div className="sup-video-frame">
        {on ? (
          <iframe src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`} title={video.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        ) : (
          <button type="button" onClick={() => setOn(true)} aria-label={tf("Play video: {title}", { title: video.title })}>
            <img src={storePic(video.cover, lead ? 1200 : 640)} alt="" width="16" height="9" loading={lead && !late ? "eager" : "lazy"} />
            <span className="sup-play" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
          </button>
        )}
      </div>
      <Title>{video.title}</Title>
      <p className="sup-video-by">{video.avatar && <img src={storePic(video.avatar, 80)} alt="" width="28" height="28" loading="lazy" />}{video.by}</p>
    </article>
  );
}
