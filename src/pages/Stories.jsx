import { t } from "../i18n.js";
import { Icon } from "../components/ui.jsx";
import { SHOP } from "../shopify/shop.js";
import { MAKER_PLAYLIST, STORIES } from "../data/supportPages.js";
import { Crumb, External, VideoCard } from "./supportParts.jsx";

/* OneLaser Testimonials: #/pages/testimonials here, the same address in the store (template page.os26-stories). The
   live page's parts: the Behind The Maker videos, why to share a story, and the story form. The form is the store's own
   (the form app's block in the template, right under this page: templates/page.os26-stories.json), so entries keep
   arriving where the team reads them; "#share" is the last section here, directly above it. */

const WHY = [
  ["gift", () => t("5,000 OneLaser Points"), () => t("Get 5,000 OneLaser Points just for sharing, worth $100 off your next order of $1,000 or more.")],
  ["globe", () => t("Be featured across our platforms"), () => t("We show your work on our website, Instagram, YouTube, emails and more.")],
  ["tv", () => t("Win a free film of your shop"), () => t("You could be picked for a professional video shoot. We fly out to you and film your story.")],
  ["quote", () => t("Co-host a OneLaser livestream"), () => t("Show your setup, tips and projects live to our audience around the world.")],
  ["calendar", () => t("Get invited to OneLaser events"), () => t("Stand out and you may get VIP invites to our maker events, workshops and product launches.")],
  ["flag", () => t("Become a OneLaser Pioneer"), () => t("Be recognized as an early voice of the OneLaser community and inspire newer makers.")],
];

export default function Stories() {
  const [first, ...rest] = STORIES;
  return (
    <div className="sup sup-stories">
      <section className="sup-hero">
        <div className="container sup-hero-split">
          <div>
            <Crumb here={t("Testimonials")} />
            <h1>{t("OneLaser Testimonials")}</h1>
            <p className="sup-lead">{t("See how makers, from hobbyists to small business owners, put their OneLaser to work. Have a story of your own? Share it for a chance to be featured.")}</p>
            <div className="sup-cta">
              <a className="btn-primary" href="#share">{t("Share your story")}</a>
              <a className="btn-soft" href={MAKER_PLAYLIST} target="_blank" rel="noreferrer">{t("Watch the series on YouTube")}<External /></a>
            </div>
          </div>
          <VideoCard video={first} lead level={2} />
        </div>
      </section>

      <section className="container sup-sec" aria-labelledby="sup-more-stories">
        <h2 id="sup-more-stories" className="sup-h2">{t("Behind The Maker series")}</h2>
        <p className="sup-sub">{t("We visit OneLaser owners in their shops and film how they work.")}</p>
        <div className="sup-videos sup-videos-3">{rest.map((v) => <VideoCard key={v.id} video={v} />)}</div>
      </section>

      <section className="container sup-sec" aria-labelledby="sup-why">
        <h2 id="sup-why" className="sup-h2">{t("Why share your story?")}</h2>
        <ul className="sup-why">{WHY.map(([icon, title, text]) => (
          <li key={icon}>
            <span className="sup-duo-ico"><Icon name={icon} size={22} /></span>
            <h3>{title()}</h3>
            <p>{text()}</p>
          </li>
        ))}</ul>
      </section>

      <section className="container sup-sec sup-share" id="share" aria-labelledby="sup-share">
        <h2 id="sup-share" className="sup-h2">{t("Share your story")}</h2>
        <p className="sup-sub">{t("Tell us what you make with your OneLaser for a chance to be featured in Behind The Maker. If you are selected, our team flies out to film your shop.")}</p>
        {!SHOP && <p className="sup-form-slot">{t("The store's story form appears here.")}</p>}
      </section>
    </div>
  );
}
