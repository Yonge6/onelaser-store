import { t } from "../i18n.js";
import { asset } from "../lib.js";
import { Icon, Link } from "../components/ui.jsx";
import { SearchField } from "./Search.jsx";
import "../list.css";

/* An address that does not exist: templates/404.json in the store. */
const WAYS = [
  ["factory", () => t("Laser machines"), "/collections/machines"],
  ["box", () => t("Accessories"), "/collections/accessories"],
  ["layers", () => t("Materials"), "/collections/materials"],
  ["headset", () => t("Contact us"), "/pages/contact-us"],
];
export default function NotFound() {
  return (
    <div className="sup nf">
      <section className="sup-hero">
        <div className="container sup-hero-split">
          <div>
            <h1>{t("We can't find that page")}</h1>
            <p className="sup-lead">{t("The link may be old, or the page has moved. Try a search, or pick up from one of these.")}</p>
            <SearchField />
            <ul className="nf-ways">{WAYS.map(([icon, label, to]) => <li key={to}><Link to={to}><Icon name={icon} size={20} />{label()}</Link></li>)}</ul>
          </div>
          <img className="ls-pic" src={asset("list/404.webp")} alt={t("The number 404 cut out of plywood with a laser")} width="1200" height="800" />
        </div>
      </section>
    </div>
  );
}
