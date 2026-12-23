import { useState } from "react";
import { SHOP } from "../shopify/shop.js";
import { t, tf } from "../i18n.js";
import { Icon, Link } from "../components/ui.jsx";
import { PARTNER_SIGNUP, PARTNER_VIDEOS, storePic } from "../data/supportPages.js";
import { Crumb, External } from "./supportParts.jsx";

/* OneLaser Partners: #/pages/partners here, the same address in the store (template page.os26-partners). The live
   page's parts in a tighter order: what the programme is and who it is for, the creators' own videos (the store's
   video files, vertical, played on the page), the three benefits, the three steps, and the sign-up (UpPromote, the
   team's affiliate app). The live page's stock photos (handshake, people at a desk) are left out: icons instead. */

const BENEFITS = [
  ["wallet", () => t("Earn commission"), () => t("Earn a commission on every successful referral you bring to OneLaser.")],
  ["user", () => t("A supportive community"), () => t("Join a community of partners who share your love of making. Swap ideas and grow together."), true],
  ["gift", () => t("Partner-only rewards"), () => t("Get perks and recognition that are only for partners.")],
];
const STEPS = [
  [() => t("Sign up"), () => t("Fill in a short, simple application.")],
  [() => t("Get approved"), () => t("Our team reviews your application. Once approved, you get an email with everything you need.")],
  [() => t("Create, share and earn"), () => t("Make content, share your referral link and earn a commission on every successful referral.")],
];

/* A creator's video: its cover until played, then the store's own file with the player's controls (nothing loads before). */
function PartnerVideo({ video }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="pt-video">
      <div className="pt-video-frame">
        {on ? (
          <video src={video.src} poster={storePic(video.cover, 640)} controls autoPlay playsInline preload="metadata" aria-label={tf("Video by {name}", { name: video.by })} />
        ) : (
          /* a link to the store's video file: it opens the video even before the page script runs; with it, it plays here */
          <a href={video.src} onClick={(e) => { e.preventDefault(); setOn(true); }} aria-label={tf("Play the video by {name}", { name: video.by })}>
            <img src={storePic(video.cover, 640)} alt="" width="9" height="16" loading="lazy" />
            <span className="sup-play" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
          </a>
        )}
      </div>
      <figcaption>{video.by}</figcaption>
    </figure>
  );
}

/* In the store the link is an ordinary jump to the steps. The design preview's addresses are #/… routes, where
   "#steps" would leave the page: there it scrolls instead and moves the focus to the steps' heading. */
const toSteps = (e) => {
  e.preventDefault();
  const h = document.querySelector("#steps h2");
  h?.setAttribute("tabindex", "-1");
  document.getElementById("steps")?.scrollIntoView({ behavior: "smooth", block: "start" });
  h?.focus({ preventScroll: true });
};

export default function Partners() {
  return (
    <div className="sup sup-partners">
      <section className="sup-hero">
        <div className="container sup-hero-split">
          <div>
            <Crumb here={t("Partner Program")} />
            <h1>{t("OneLaser Partners")}</h1>
            <p className="sup-lead">{t("Share OneLaser with your audience and earn a commission on every successful referral. Made for creators, makers and small business owners.")}</p>
            <div className="sup-cta">
              <a className="btn-primary" href={PARTNER_SIGNUP} target="_blank" rel="noreferrer">{t("Apply to join")}<External /></a>
              <a className="sup-go" href="#steps" onClick={SHOP ? undefined : toSteps}>{t("See the 3 steps")}<Icon name="chevron" size={14} /></a>
            </div>
          </div>
          <div className="pt-videos">{PARTNER_VIDEOS.map((v) => <PartnerVideo key={v.by} video={v} />)}</div>
        </div>
      </section>

      <section className="container sup-sec sup-duo pt-about">
        <article>
          <h2>{t("What is OneLaser Partners?")}</h2>
          <p>{t("OneLaser Partners is how we back creators, small business owners and makers. As a partner, you get exclusive perks and join a community that is moving creative technology forward with our lasers.")}</p>
        </article>
        <article>
          <h2>{t("Who can join?")}</h2>
          <p>{t("Anyone who loves making content and connecting with an audience. Show new tech, share ideas and inspire others with a brand that celebrates creativity and running your own business.")}</p>
        </article>
      </section>

      <section className="container sup-sec" aria-labelledby="pt-benefits">
        <h2 id="pt-benefits" className="sup-h2">{t("Why become a partner")}</h2>
        <ul className="sup-why">{BENEFITS.map(([icon, title, text, community]) => (
          <li key={icon}>
            <span className="sup-duo-ico"><Icon name={icon} size={22} /></span>
            <h3>{title()}</h3>
            <p>{text()}</p>
            {community && <Link to="/pages/laser-engraving-community" className="sup-go">{t("Visit the community")}<Icon name="chevron" size={14} /></Link>}
          </li>
        ))}</ul>
      </section>

      <section className="container sup-sec pt-steps-sec" id="steps" aria-labelledby="pt-steps">
        <h2 id="pt-steps" className="sup-h2">{t("Get started in 3 steps")}</h2>
        <ol className="sup-steps">{STEPS.map(([title, text], i) => (
          <li key={i}><span className="sup-step-no" aria-hidden="true">{i + 1}</span><h3>{title()}</h3><p>{text()}</p></li>
        ))}</ol>
      </section>

      <section className="container sup-sec">
        <div className="sup-band">
          <div>
            <h2>{t("Ready to start earning?")}</h2>
            <p>{t("The application is short. Our team reviews every one.")}</p>
          </div>
          <div className="sup-cta">
            <a className="btn-primary" href={PARTNER_SIGNUP} target="_blank" rel="noreferrer">{t("Apply to join")}<External /></a>
          </div>
        </div>
      </section>
    </div>
  );
}
