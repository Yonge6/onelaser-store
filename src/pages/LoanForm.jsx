import { t } from "../i18n.js";
import { Icon, Link } from "../components/ui.jsx";
import { LOAN_STEPS } from "./Finance.jsx";
import { Crumb, Kicker } from "./supportParts.jsx";
import "../info.css";

/* Commercial credit application: #/pages/onelaser-loan-form here, the same address in the store (template page.os26-loan).
   The form itself is the team's (Pipedrive): the theme prints it right under this heading, outside the part the page
   script draws, so nothing typed into it is ever lost (sections/os26-info.liquid). */
export default function LoanForm() {
  return (
    <div className="sup inf sup-loan">
      <section className="sup-hero">
        <div className="container">
          <Crumb here={t("Commercial Credit Application")} />
          <Kicker>{t("OneLaser Subsidy Loan")}</Kicker>
          <h1>{t("Commercial Credit Application")}</h1>
          <ol className="fin-steps">{LOAN_STEPS.map(([b, x], i) => <li key={i}><span className="sup-step-no" aria-hidden="true">{i + 1}</span><b>{b()}</b><span>{x()}</span></li>)}</ol>
          <Link to="/pages/financing" className="sup-go">{t("See all financing options")}<Icon name="chevron" size={14} /></Link>
        </div>
      </section>
    </div>
  );
}
