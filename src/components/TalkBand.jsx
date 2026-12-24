import { t } from "../i18n.js";
import { popupLink } from "../lib.js";
import { contact, soon } from "../data/site.js";
import { CONSULT_URL, SHOP_COPY } from "../shopify/shop.js";
import { Icon } from "./ui.jsx";

/** "Not ready to order yet?": the free call (its popup) or the phone. After the machine finder's result (home page) and
    under "Which size fits your shop?" on the machine pages (the user, 12-21). A machine nobody can order yet asks something else. */
export default function TalkBand({ handle }) {
  return (
    <div className="fr-lead">
      <div>
        <h3>{soon(handle) ? t("Questions before it goes on sale?") : t("Not ready to order yet?")}</h3>
        <p>{t(SHOP_COPY.finderLead)}</p>
      </div>
      <div className="fr-lead-btns">
        <a {...popupLink("book", {}, CONSULT_URL)} className="fx-quote"><Icon name="calendar" size={16} />{t("Book a free call")}</a>
        <a href={`tel:${contact.tel}`} className="fx-call"><Icon name="phone" size={16} />{t("Talk to a laser expert")}</a>
      </div>
    </div>
  );
}
