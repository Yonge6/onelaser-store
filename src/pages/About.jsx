import { t } from "../i18n.js";
import { Link } from "../components/ui.jsx";
import { storePic } from "../data/supportPages.js";
import { Kicker, VideoCard } from "./supportParts.jsx";
import "../info.css";

/* About us: #/pages/about-us here, the same address in the store (template page.os26-about). The live page's parts in its
   order, with its words, pictures, video and buttons (template page.about-us-v2, read 2026-12-20). The blog posts at the
   end are the store's own latest ones, printed by the theme under the page (sections/os26-info.liquid). */

const VIDEO = { id: "tSroh4OUkX4", cover: "tSroh4OUkX4-HD.jpg", title: "Inside ONELASER’s Expanded Production Facility", by: "OneLaser" };
const MISSION = [() => t("Cutting-edge innovation that sets new standards."), () => t("Accessible design that puts pro-grade tools within reach."), () => t("Reliable U.S. support for long-term success.")];
const VALUES = [
  ["OneLaser_Product_272601fb-1c21-4b18-b831-9555951441c8.png", () => t("Product - Relentless Innovation"), () => t("Our commitment to product excellence is uncompromising. Every launch is designed to push industry boundaries, setting new benchmarks or introducing meaningful innovations. By integrating advanced design, engineering, and technology, we deliver solutions that exceed expectations. Our mission is simple: build today’s innovations to define tomorrow’s standards.")],
  ["OneLaser_Support.png", () => t("Users Empowered & Supported"), () => t("We see our products as long-term commitments, not transactions. Success is built on trust, reliability, and continuous support. Beyond selling machines, we build lasting relationships with our users, ensuring they feel supported, valued, and confident. With U.S.-based service, proactive technical support, and ongoing engagement, we don’t just serve users; we champion them.")],
  ["OneLaser_Community.png", () => t("Community - Stronger Together"), () => t("We support a vibrant ecosystem of creators, businesses, and innovators where shared knowledge drives progress. Our community is the industry’s backbone, fostering collaboration, learning, and growth. By actively nurturing these connections, OneLaser becomes more than a brand; it becomes a platform for collective innovation and shared success.")],
];
const BUILT = [() => t("Unmatched reliability for daily use."), () => t("Modular upgrades so your machine grows with your business."), () => t("Precision technology trusted by professionals and loved by creators.")];
const PEOPLE = ["OneLaser_Community_1.png", "OneLaser_Community_event.png", "OneLaser_Community_user.png", "OneLaser_Community_and_team.png"];

/** A picture that fills its band: the wide one, and the team's own upright one on phones. */
const Back = ({ wide, tall, eager }) => (
  <picture><source media="(max-width: 767px)" srcSet={storePic(tall, 900)} /><img src={storePic(wide, 2400)} alt="" width="1920" height="900" loading={eager ? "eager" : "lazy"} /></picture>
);

export default function About() {
  return (
    <div className="sup inf ab">
      <section className="ab-band ab-top">
        <Back wide="onelaser_company.png" tall="onelaser_company_m.png" eager />
        <div className="container">
          <h1>{t("OneLaser: American Laser Innovation")}</h1>
          <p>{t("All laser systems engineered in the U.S. and manufactured in our own facilities, delivering production-grade precision and long-term reliability.")}</p>
        </div>
      </section>

      <section className="container sup-sec ab-split">
        <div>
          <h2 className="sup-h2">{t("Born from a Vision, Built for Makers")}</h2>
          <p>{t("Three years ago, we asked a simple but powerful question: What if laser technology truly put creators first?")}</p>
          <p>{t("At the time, too many users were frustrated by machines that broke down, innovation moving overseas, and corporate shortcuts that put profit over people. Instead of following that path, we forged a new one.")}</p>
          <p>{t("That vision became OneLaser, an American laser brand dedicated to product excellence, relentless innovation, and an unshakable commitment to our users.")}</p>
          <p>{t("To bring it to life, we built an elite U.S. team of engineers, service professionals, and trusted manufacturing partners who share one ambition: to lead, not follow.")}</p>
        </div>
        <img src={storePic("Onelaser_Vision.png", 1200)} alt={t("OneLaser machines on the production floor")} width="600" height="300" loading="lazy" />
      </section>

      <section className="container sup-sec ab-video"><VideoCard video={VIDEO} lead level={2} /></section>

      <section className="ab-band ab-mission">
        <Back wide="OneLaser_Machines.png" tall="OneLaser_Machines_m.png" />
        <div className="container">
          <h2>{t("Empowering Creators, Redefining Technology")}</h2>
          <p>{t("At OneLaser, we’re not just building machines—we’re building opportunity.")}</p>
          <p>{t("Our mission is to empower makers, entrepreneurs, and businesses with:")}</p>
          <ul>{MISSION.map((m, i) => <li key={i}>{m()}</li>)}</ul>
          <p>{t("Through our Direct-to-Consumer model, value goes straight to you, not middlemen.")}</p>
          <p>{t("Whether you’re starting out or scaling up, OneLaser gives you the tools to innovate, compete, and lead the future.")}</p>
        </div>
      </section>

      <section className="container sup-sec" aria-labelledby="ab-values">
        <h2 id="ab-values" className="sup-h2">{t("What Drives Us Forward")}</h2>
        <p className="sup-lead ab-lead">{t("At OneLaser, we are more than just a laser company; we are a movement fueled by innovation, user-centricity, and community-driven growth. Our core values guide every decision we make, shaping the foundation of our company and the future of the industry.")}</p>
        <ul className="ab-values">{VALUES.map(([pic, title, text]) => (
          <li key={pic}><span><img src={storePic(pic, 100)} alt="" width="32" height="32" loading="lazy" /></span><h3>{title()}</h3><p>{text()}</p></li>
        ))}</ul>
      </section>

      <section className="ab-band ab-built">
        <Back wide="OneLaser_Machines_2.png" tall="OneLaser_Machines_2_m.png" />
        <div className="container">
          <h2>{t("OneLaser Machines: Designed to Perform, Built to Last")}</h2>
          <p>{t("Our flagship lines embody our philosophy:")}</p>
          <ul>{BUILT.map((m, i) => <li key={i}>{m()}</li>)}</ul>
          <Link to="/collections/laser-engraving-cutting-marking-machines" className="ih-btn dark inf-red">{t("Explore Our Machines")}</Link>
        </div>
      </section>

      <section className="container sup-sec" aria-labelledby="ab-people">
        <Kicker>{t("OneLaser Community")}</Kicker>
        <h2 id="ab-people" className="sup-h2">{t("Together, We Make More Possible")}</h2>
        <p className="sup-lead ab-lead">{t("From local creators to established workshops, our users inspire us every day. Through shared projects, real-world feedback, and open collaboration, the OneLaser Community is shaping the future of laser technology—one project at a time.")}</p>
        <ul className="ab-people">{PEOPLE.map((p) => <li key={p}><img src={storePic(p, 560)} alt="" width="280" height="220" loading="lazy" /></li>)}</ul>
        <Link to="/pages/laser-engraving-community" className="ih-btn dark">{t("Join the OneLaser Community")}</Link>
      </section>

      <section className="container sup-sec ab-split ab-next">
        <div>
          <h2 className="sup-h2">{t("We’re Just Getting Started")}</h2>
          <p>{t("At OneLaser, we don’t chase trends—we set them. With every breakthrough, every partnership, and every machine, we’re building more than products. We’re building a movement.")}</p>
          <p><b>{t("And we invite you to be part of it.")}</b></p>
          <Link to="/pages/sales-consultation" className="ih-btn dark">{t("Talk to Our Team")}</Link>
        </div>
        <img src={storePic("Contact_OneLaser.png", 1200)} alt="" width="900" height="435" loading="lazy" />
      </section>
    </div>
  );
}
