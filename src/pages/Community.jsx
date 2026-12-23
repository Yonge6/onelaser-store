import { t, tf } from "../i18n.js";
import { Icon, Link } from "../components/ui.jsx";
import { COMMUNITY_HERO, FACEBOOK_GROUP, FACEBOOK_PAGE, OWNERS_MADE, VOICES, WORKSHOP, storePic } from "../data/supportPages.js";
import { Crumb, External, VideoCard } from "./supportParts.jsx";

/* OneLaser Community: #/pages/laser-engraving-community here, the same address in the store (template
   page.os26-community). Every part and button of the live page is here: the Facebook group and page, the makers'
   projects, the four YouTube videos, the partner program, the three questions; its welcome line is the lead. Only
   real material: the owners' own projects (their names on the pictures and under them), the OneLaser team's own
   shoots (machine named where known) and the published videos. The live page's banner and partner pictures
   (made-up people) are left out. */

const FAQ = [
  [() => t("What is the OneLaser Community?"), () => t("A place where OneLaser owners share their work, help each other and find ways to earn with their laser.")],
  [() => t("Is there a space for beginners?"), () => t("Yes. New owners are welcome in the OneLaser Official Group on Facebook. Ask anything, from first setup to your first job.")],
  [() => t("How can I get started as a OneLaser creator?"), () => t("Browse community projects for ideas, share your own work in the group and join the Partner Program.")],
];

const GROUP = [
  ["image", () => t("Show your work"), () => t("Post what you made and get feedback from people who use the same machine.")],
  ["help", () => t("Get answers"), () => t("Settings, materials, software: ask fellow makers in the group.")],
  ["wallet", () => t("Turn it into income"), () => t("See what sells, find ideas for gifts and orders, and earn as a OneLaser partner.")],
];

const JoinGroup = () => (
  <a className="btn-primary" href={FACEBOOK_GROUP} target="_blank" rel="noreferrer">{t("Join the Facebook group")}<External /></a>
);

export default function Community() {
  return (
    <div className="sup sup-community">
      <section className="sup-hero cm-hero">
        <div className="container sup-hero-split">
          <div>
            <Crumb here={t("Community")} />
            <h1>{t("OneLaser Community")}</h1>
            <p className="sup-lead">{t("Join our free Facebook group to share your work, learn from other makers and turn what you love making into income.")}</p>
            <div className="sup-cta">
              <JoinGroup />
              <a className="sup-go" href={FACEBOOK_PAGE} target="_blank" rel="noreferrer">{t("Follow our Facebook page")}<External /></a>
            </div>
          </div>
          <div className="cm-wall" aria-hidden="true">
            {[0, 1, 2].map((col) => (
              <div key={col} className="cm-wall-col">
                {COMMUNITY_HERO.filter((_, i) => i % 3 === col).map((file) => <img key={file} src={storePic(file, 600)} alt="" width="2" height="3" loading="lazy" />)}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container sup-sec" aria-labelledby="cm-group">
        <h2 id="cm-group" className="sup-h2">{t("Why join the group")}</h2>
        <ul className="sup-why">
          {GROUP.map(([icon, title, text]) => (
            <li key={icon}>
              <span className="sup-duo-ico"><Icon name={icon} size={22} /></span>
              <h3>{title()}</h3>
              <p>{text()}</p>
            </li>
          ))}
        </ul>
        <div className="sup-cta"><JoinGroup /></div>
      </section>

      <section className="container sup-sec" aria-labelledby="sup-made">
        <h2 id="sup-made" className="sup-h2">{t("Made by OneLaser owners")}</h2>
        <p className="sup-sub">{t("Real projects from people in our community.")}</p>
        <ul className="cm-owners">
          {OWNERS_MADE.map(([file, maker, what]) => (
            <li key={file}>
              <figure>
                <img src={storePic(file, 600)} alt={tf("{project} by {maker}, made on a OneLaser machine", { project: t(what), maker })} width="1" height="1" loading="lazy" />
                <figcaption><b>{t(what)}</b><span>{tf("by {maker}", { maker })}</span></figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>

      <section className="container sup-sec" aria-labelledby="cm-workshop">
        <h2 id="cm-workshop" className="sup-h2">{t("Made in the OneLaser workshop")}</h2>
        <p className="sup-sub">{t("Gifts and pieces our team made and photographed.")}</p>
        <ul className="cm-wall-grid">
          {WORKSHOP.map(([file, what, machine, shape]) => (
            <li key={file} className={shape === "square" ? "cm-sq" : undefined}>
              <figure>
                <img src={storePic(file, 600)} alt={machine ? tf("{project}, made on a OneLaser {machine}", { project: t(what), machine }) : t(what)} width={shape === "square" ? 1 : 2} height={shape === "square" ? 1 : 3} loading="lazy" />
                <figcaption><b>{t(what)}</b>{machine && <span className="cm-machine">OneLaser {machine}</span>}</figcaption>
              </figure>
            </li>
          ))}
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
          <Link to="/pages/testimonials" className="sup-go">{t("Tell us your story")}<Icon name="chevron" size={14} /></Link>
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
      </section>

      <section className="container sup-sec">
        <div className="sup-band">
          <div>
            <h2>{t("Come make something with us")}</h2>
            <p>{t("Free to join. Ask fellow makers a question or share your latest project.")}</p>
          </div>
          <div className="sup-cta"><JoinGroup /></div>
        </div>
      </section>
    </div>
  );
}
