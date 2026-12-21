import { t } from "../i18n.js";
import { asset } from "../lib.js";
import FinderCard, { FinderHelp } from "../components/Finder.jsx";
import CompareMachines from "../components/CompareMachines.jsx";
import { Icon, Link } from "../components/ui.jsx";
import { PRERENDER } from "../shopify/shop.js";
import { Crumb } from "./supportParts.jsx";
import "../list.css";

/* "Help me choose": pages/help-me-choose in the store (template page.os26-finder), #/pages/help-me-choose here. The same
   finder as the popup behind "Find my machine" (Finder.jsx), here on the page; then the four series by the work people
   buy them for, and the comparison table. */
const WORK = [
  { pic: "home-product-xrf-scene.webp", title: () => t("Gifts, photos and small signs"), text: () => t("A desktop laser with very fine detail. Fits on a sturdy bench."), name: "X Series", to: "/collections/xrf-series" },
  { pic: "home-product-vertigo-scene.webp", title: () => t("Tumblers, mugs and bottles"), text: () => t("Drinkware stands upright and turns on a built-in rotary."), name: "VertiGo", to: "/products/vertigo-vertical-laser-engraver" },
  { pic: "home-product-cobra-scene.webp", title: () => t("Cutting wood, acrylic and leather"), text: () => t("A glass-tube cabinet laser with a big bed. Our lowest-priced floor machine."), name: "Cobra Series", to: "/collections/cobra-series" },
  { pic: "home-product-hydra-gen2-scene.webp", title: () => t("Daily production, all of the above"), text: () => t("Fine engraving and strong cutting in one machine for busy shops."), name: "Hydra Gen2", to: "/collections/hydra-gen2" },
];

export default function HelpChoose() {
  return (
    <div className="sup hc">
      <section className="sup-hero">
        <div className="container hc-hero ih-products">
          <div className="hc-text">
            <Crumb here={t("Help me choose")} />
            <h1>{t("Find the laser that fits your work")}</h1>
            <p className="sup-lead">{t("Answer a few quick questions about what you make, how big it is and how much you run. We'll match you to a machine.")}</p>
            <ul className="hc-points">
              {[["clock", t("Takes about 30 seconds")], ["check", t("No email needed")], ["headset", t("Our engineers can double-check your pick")]].map(([icon, text]) => <li key={icon}><Icon name={icon} size={20} />{text}</li>)}
            </ul>
          </div>
          <FinderCard />
        </div>
        <div className="container ih-products"><div id="fc-result" /></div>
      </section>
      <section className="container sup-sec" aria-labelledby="hc-work">
        <h2 id="hc-work" className="sup-h2">{t("Or start from what you make")}</h2>
        <ul className="hc-work">{WORK.map((w) => (
          <li key={w.name}><Link to={w.to}>
            <img src={asset(w.pic)} alt="" width="1320" height="1356" loading="lazy" />
            <b>{w.title()}</b><span>{w.text()}</span><em>{t(w.name)} <Icon name="arrow" size={16} /></em>
          </Link></li>
        ))}</ul>
      </section>
      {!PRERENDER && <div className="hc-cmp"><CompareMachines /></div>}
      <section className="container hc-help"><FinderHelp /></section>
    </div>
  );
}
