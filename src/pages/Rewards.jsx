import { figure, t, tf } from "../i18n.js";
import { Icon } from "../components/ui.jsx";
import { SHOP } from "../shopify/shop.js";
import { EARN, REDEEM, REWARDS_FAQ } from "../data/supportPages.js";
import { Crumb } from "./supportParts.jsx";

/* OneLaser Rewards: #/pages/onelaser-rewards here, the same address in the store (template page.os26-rewards). The
   programme is the store's loyalty app (BON Loyalty). This page explains it to visitors who are not signed in: how it
   works, every way to earn, every reward and the app's own questions, with the app's numbers (src/data/supportPages.js,
   compared with the app by scripts/check-support-pages.mjs --live). A signed-in customer gets the app's own member page
   instead (balance, rewards, check-in): sections/os26-info.liquid and the app block in templates/page.os26-rewards.json. */

const own = (path) => (SHOP ? path : `https://www.1laser.com${path}`);
const BACK = "?return_url=%2Fpages%2Fonelaser-rewards";
const n = (x) => x.toLocaleString("en-US");

const RULE = {
  "Create an account": ["user", () => t("Create an account")],
  "Complete profile": ["check", () => t("Complete your profile")],
  "Subscribe to newsletter": ["mail", () => t("Subscribe to our newsletter")],
  "Happy birthday": ["gift", () => t("Add your birthday")],
  "Complete an order": ["cart", () => t("Place an order")],
  "Follow on Instagram": ["image", () => t("Follow us on Instagram")],
  "Like on Facebook": ["star", () => t("Like us on Facebook")],
  "Join a Facebook group": ["user", () => t("Join our Facebook group")],
  "Subscribe on Youtube": ["tv", () => t("Subscribe on YouTube")],
  "Follow on X": ["globe", () => t("Follow us on X")],
  "Follow on Tiktok": ["tv", () => t("Follow us on TikTok")],
  "Follow on LinkedIn": ["globe", () => t("Follow us on LinkedIn")],
  "Follow on Pinterest": ["image", () => t("Follow us on Pinterest")],
  "Share on Facebook": ["sign", () => t("Share us on Facebook")],
};
const GROUPS = [["account", () => t("Set up your account")], ["order", () => t("Shop")], ["social", () => t("Follow along")]];

const STEPS = [
  [() => t("Create an account"), () => t("Sign up for free and get 1,000 points right away.")],
  [() => t("Earn points"), () => t("Shop, finish your profile and follow us to collect more.")],
  [() => t("Redeem points"), () => t("Use points for a discount on your next order. Minimum order amounts apply.")],
];

const pts = (x) => tf("{n} points", { n: n(x) });

export default function Rewards() {
  const join = own(`/account/register${BACK}`), signIn = own(`/account/login${BACK}`);
  return (
    <div className="sup sup-rewards">
      <section className="sup-hero">
        <div className="container sup-hero-split">
          <div>
            <Crumb here={t("Rewards")} />
            <h1>{t("OneLaser Rewards")}</h1>
            <p className="sup-lead">{t("Earn points when you shop and follow along, then use them for discounts on future orders. Joining is free.")}</p>
            <div className="sup-cta">
              <a className="btn-primary" href={join}>{t("Create a free account")}</a>
              <a className="sup-go" href={signIn}>{t("Already have an account? Sign in")}<Icon name="chevron" size={14} /></a>
            </div>
          </div>
          <div className="rw-card" aria-hidden="true">
            <span className="rw-card-tag">{t("OneLaser Rewards")}</span>
            <p className="rw-card-big">{figure(n(5000))}<small>{t("points")}</small></p>
            <p className="rw-card-eq">= {tf("${off} off orders of ${min}+", { off: n(100), min: n(1000) })}</p>
            <p className="rw-card-note">{tf("{n} points for joining", { n: n(1000) })}</p>
          </div>
        </div>
      </section>

      <section className="container sup-sec" aria-labelledby="rw-how">
        <h2 id="rw-how" className="sup-h2">{t("How Rewards works")}</h2>
        <ol className="sup-steps">{STEPS.map(([title, text], i) => (
          <li key={i}><span className="sup-step-no" aria-hidden="true">{i + 1}</span><h3>{title()}</h3><p>{text()}</p></li>
        ))}</ol>
      </section>

      <section className="container sup-sec" aria-labelledby="rw-earn">
        <h2 id="rw-earn" className="sup-h2">{t("Ways to earn")}</h2>
        <div className="rw-groups">{GROUPS.map(([key, name]) => (
          <div key={key} className={`rw-group rw-${key}`}>
            <h3>{name()}</h3>
            <ul>{EARN.filter((r) => r[2] === key).map(([rule, points]) => (
              <li key={rule}>
                <span className="rw-ico"><Icon name={RULE[rule][0]} size={18} /></span>
                <span className="rw-what">{RULE[rule][1]()}</span>
                <b>{rule === "Complete an order" ? t("1 point per $1") : `+${pts(points)}`}</b>
              </li>
            ))}</ul>
          </div>
        ))}</div>
      </section>

      <section className="container sup-sec" aria-labelledby="rw-redeem">
        <h2 id="rw-redeem" className="sup-h2">{t("Use your points")}</h2>
        <p className="sup-sub">{t("Use points for discounts on your order. Minimum order amounts apply, and points can't be combined with major sale discounts.")}</p>
        <ul className="rw-ladder">{REDEEM.map(([points, off, min]) => (
          <li key={points}>
            <span className="rw-off">${n(off)}<small>{t("off")}</small></span>
            <span className="rw-min">{tf("on orders of ${min}+", { min: n(min) })}</span>
            <b>{pts(points)}</b>
          </li>
        ))}</ul>
      </section>

      <section className="container sup-sec sup-faq" aria-labelledby="rw-faq">
        <h2 id="rw-faq" className="sup-h2">{t("Questions")}</h2>
        {REWARDS_FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{t(q)}<Icon name="plus" size={18} /></summary>
            <p>{t(a)}</p>
          </details>
        ))}
      </section>

      <section className="container sup-sec">
        <div className="sup-band">
          <div>
            <h2>{t("Start with 1,000 points")}</h2>
            <p>{t("Sign up for free and the points are yours.")}</p>
          </div>
          <div className="sup-cta">
            <a className="btn-primary" href={join}>{t("Create a free account")}</a>
            <a className="sup-go" href={signIn}>{t("Sign in")}<Icon name="chevron" size={14} /></a>
          </div>
        </div>
      </section>
    </div>
  );
}
