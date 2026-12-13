import { t, tf } from "../i18n.js";
import { Icon, Link } from "../components/ui.jsx";
import { FACEBOOK_GROUP, FACEBOOK_PAGE, MADE, VOICES, storePic } from "../data/supportPages.js";
import { Crumb, External, VideoCard } from "./supportParts.jsx";

/* OneLaser Community: #/pages/laser-engraving-community here, the same address in the store (template
   page.os26-community). The live page's parts in a tighter order: join the Facebook group, what owners made, what
   makers say on YouTube, the partner program, three questions. Only real material: the makers' own projects (their
   names are on the pictures) and the published videos; the live page's drawn people are left out. */

const FAQ = [
  [() => t("What is the OneLaser Community?"), () => t("A place where OneLaser owners share their work, help each other and find ways to earn with their laser.")],
  [() => t("Is there a space for beginners?"), () => t("Yes. New owners are welcome in the OneLaser Official Group on Facebook. Ask anything, from first setup to your first job.")],
  [() => t("How can I get started as a OneLaser creator?"), () => t("Browse community projects for ideas, share your own work in the group and join the Partner Program.")],
];

const madeAlt = (maker) => (maker === "OneLaser" ? t("Project made on a OneLaser machine") : tf("Project made on a OneLaser machine by {maker}", { maker }));

export default function Community() {
  return (
    <div className="sup sup-community">
      <section className="sup-hero">
        <div className="container sup-hero-split">
          <div>
            <Crumb here={t("Community")} />
            <h1>{t("OneLaser Community")}</h1>
            <p className="sup-lead">{t("Share your work, ask questions and learn from other OneLaser owners.")}</p>
            <div className="sup-cta">
              <a className="btn-primary" href={FACEBOOK_GROUP} target="_blank" rel="noreferrer">{t("Join the Facebook group")}<External /></a>
              <a className="sup-go" href={FACEBOOK_PAGE} target="_blank" rel="noreferrer">{t("Follow our Facebook page")}<External /></a>
            </div>
          </div>
          <div className="sup-collage" aria-hidden="true">
            {MADE.slice(0, 5).map(([file], i) => <img key={file} src={storePic(file, i ? 480 : 900)} alt="" width="1" height="1" />)}
          </div>
        </div>
      </section>

      <section className="container sup-sec" aria-labelledby="sup-made">
        <h2 id="sup-made" className="sup-h2">{t("Made with OneLaser")}</h2>
        <p className="sup-sub">{t("Projects made on OneLaser machines.")}</p>
        <ul className="sup-gallery">
          {MADE.map(([file, maker]) => <li key={file}><img src={storePic(file, 480)} alt={madeAlt(maker)} width="1" height="1" loading="lazy" /></li>)}
        </ul>
      </section>

      <section className="container sup-sec" aria-labelledby="sup-voices">
        <h2 id="sup-voices" className="sup-h2">{t("Voices from our community")}</h2>
        <p className="sup-sub">{t("Reviews and how-to videos from makers on YouTube.")}</p>
        <div className="sup-videos sup-videos-4">{VOICES.map((v) => <VideoCard key={v.id} video={v} />)}</div>
      </section>

      <section className="container sup-sec sup-duo">
        <article>
          <span className="sup-duo-ico"><Icon name="gift" size={22} /></span>
          <h2>{t("Become a OneLaser partner")}</h2>
          <p>{t("Share OneLaser with your audience and earn rewards.")}</p>
          <Link to="/pages/partners" className="sup-go">{t("See the Partner Program")}<Icon name="chevron" size={14} /></Link>
        </article>
        <article>
          <span className="sup-duo-ico"><Icon name="tv" size={22} /></span>
          <h2>{t("Share your story")}</h2>
          <p>{t("Tell us what you make for a chance to be featured in our Behind The Maker series.")}</p>
          <Link to="/pages/testimonials" className="sup-go">{t("Share your story")}<Icon name="chevron" size={14} /></Link>
        </article>
      </section>

      <section className="container sup-sec sup-faq" aria-labelledby="sup-faq">
        <h2 id="sup-faq" className="sup-h2">{t("Questions")}</h2>
        {FAQ.map(([q, a], i) => (
          <details key={i}>
            <summary>{q()}<Icon name="plus" size={18} /></summary>
            <p>{a()}</p>
          </details>
        ))}
        <a className="sup-go" href={FACEBOOK_GROUP} target="_blank" rel="noreferrer">{t("Join the Facebook group")}<External /></a>
      </section>
    </div>
  );
}
