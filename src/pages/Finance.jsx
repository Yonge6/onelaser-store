import { useEffect, useState } from "react";
import { t, tf } from "../i18n.js";
import { Icon, Link } from "../components/ui.jsx";
import { MAIL, PHONE, storePic } from "../data/supportPages.js";
import { Crumb, External, Faq, Kicker } from "./supportParts.jsx";
import "../info.css";

/* Financing: #/pages/financing here, the same address in the store (template page.os26-financing). Every option, term,
   rate, figure, step and answer is the live page's (section onelaser-financing-v3, read 2026-12-20), in its words, except
   the first loan example: $12,000, as the subsidy asks for more than $10,000 (the live page shows it at exactly $10,000).
   When the team changes a term, change it here too: scripts/check-old-pages.mjs --live compares the two. */

const APPLY = {
  loan: "https://www.1laser.com/pages/onelaser-loan-form",
  fcb: "https://kraftengineeringcorp.firstcitizensef.com/",
  cl: "https://www.clicklease.com/partner/onelaser",
};
const SHOP_ALL = "/collections/machines"; // every machine; the store has it under a longer address (COLLECTION_URL, src/shopify/shop.js)
const LOGO = {
  shop: ["Group16.png", "Shop Pay"],
  loan: ["8f9dc9b3c44f0a725719dc9a3ea24977_0c2608bd-ca8d-4085-9a5e-10bd33b5083c.svg", "OneLaser Business Financing Services"],
  fcb: ["FCB_HOR_4C_reg_RGB.png", "First Citizens Bank"],
  cl: ["Group17.png", "ClickLease"],
};
const Logo = ({ id }) => <img className={`fin-logo fin-logo-${id}`} src={storePic(LOGO[id][0], 600)} alt={LOGO[id][1]} width="180" height="47" loading="lazy" />;

const CHECKS = [() => t("$0 down options"), () => t("Instant decisions"), () => t("First 3 months payment-free"), () => t("Imperfect credit OK"), () => t("New businesses welcome")];
const OPTIONS = [
  { id: "shop", who: () => t("Personal use, or orders under $5,000"), big: () => t("Instant approval at checkout"), text: () => t("Pay in 4 interest-free, or in monthly payments. No separate application."), go: () => t("Shop now") },
  { id: "loan", best: true, who: () => t("Businesses buying over $10,000 of OneLaser machines"), big: () => t("$0 down + up to 5% off your rate"), text: () => t("OneLaser Subsidy Loan, with the first 3 months payment-free and terms up to 60 months."), fine: () => t("Requires over $10,000 of OneLaser-brand machines in one order. Not available with holiday or other promotional pricing."), go: () => t("Apply with OneLaser") },
  { id: "fcb", who: () => t("Established businesses (2+ years, 600+ FICO)"), big: () => t("Competitive bank rates"), text: () => t("Custom terms and possible Section 179 tax advantages."), go: () => t("Apply with First Citizens") },
  { id: "cl", who: () => t("Newer businesses, or credit that isn't perfect"), big: () => t("Approved in minutes, $0 down"), text: () => t("Lease-to-own. The machine is yours at the end of the term."), go: () => t("Apply with ClickLease") },
];
const MONTHLY = [
  [() => t("$800 order with Shop Pay"), "$72", () => t("12 monthly payments at 15% APR. Or pay in 4 interest-free payments of $200.")],
  [() => t("$12,000 machine with the OneLaser loan"), "$238", () => t("60 months at 7% APR, after OneLaser covers 5 points of a 12% lender rate. Plus 3 months payment-free.")],
  [() => t("$20,000 machine with the OneLaser loan"), "$396", () => t("Same example terms. A busy machine can pay for itself with a few extra jobs a month.")],
];
const STEPS = [
  [() => t("Pick your machine"), () => t("Browse www.1laser.com or ask our team for a quote.")],
  [() => t("Choose a plan and apply"), () => t("Apply online. Shop Pay decides instantly at checkout.")],
  [() => t("Get approved, we ship"), () => t("Once you're approved and funded, your machine is on its way.")],
];
const COLS = [() => t("Approval"), () => t("Down payment"), () => t("Terms"), () => t("Rate (APR)"), () => t("To qualify")];
const ROWS = [
  ["loan", () => t("Subsidy Loan"), [() => t("Lender credit review"), "$0", () => t("Up to 60 months; first 3 months payment-free"), () => t("Lender rate, minus up to 5% when OneLaser-brand machines in the order total over $10,000"), () => t("Businesses, including new ones")]],
  ["shop", () => t("Installments"), [() => t("Instant, at checkout"), () => t("May be required"), () => t("Pay in 4 every 2 weeks, or 3, 6 or 12 monthly payments"), "0%–36%", () => t("Eligibility check when you choose Shop Pay")]],
  ["fcb", () => t("Equipment finance"), [() => t("Bank application review"), () => t("Set by the bank"), () => t("Custom term length"), () => t("Competitive, credit-based"), () => t("600+ FICO, 2+ years in business, $5,000 minimum")]],
  ["cl", () => t("Lease-to-own"), [() => t("In minutes"), () => t("$0 plus a small signing fee"), () => t("Custom repayment plans; you own it at the end"), () => t("Typically 12%–28% or higher"), () => t("Imperfect credit OK; decided by ClickLease")]],
];
const DETAIL = {
  loan: {
    tab: () => t("OneLaser Subsidy Loan"), title: () => t("OneLaser Subsidy Loan for Small Business"),
    text: [() => t("Upgrade your equipment without tying up cash. A third-party lender sets your rate based on your credit profile. When the OneLaser-brand machines in your order total over $10,000, OneLaser covers up to 5% of that interest rate, so your machine starts paying for itself sooner.")],
    more: [() => t("Example:"), () => t("if the lender approves you at 12% APR, OneLaser can cover up to 5 points, so you pay as low as 7%. Only OneLaser-brand laser machines count toward the $10,000. Accessories, materials, software, third-party products, shipping and tax do not count.")],
    go: () => t("Apply with OneLaser"),
    facts: [[() => t("$0 down payment"), () => t("Keep your cash for materials and marketing.")], [() => t("3 months payment-free"), () => t("Your first payment is due after three months, while your business ramps up.")], [() => t("Up to 60 months"), () => t("Longer terms mean lower monthly payments.")]],
    steps: [[() => t("Submit the form"), () => t("Tell us about your business and the machine you want.")], [() => t("Credit review"), () => t("The lender reviews your business credit and sets your rate.")], [() => t("Confirm your quote"), () => t("We apply your subsidy and confirm the order with you.")], [() => t("We ship"), () => t("Once the loan is funded, your order ships.")]],
  },
  shop: {
    tab: () => "Shop Pay", title: () => t("Shop Pay Installments"),
    text: [() => t("The fastest way to finance any order. Choose Shop Pay at checkout and you get an approval decision instantly. There's no separate application and no waiting on a sales rep, so your order goes straight into processing.")],
    go: () => t("Shop machines"),
    fine: () => t("Rates from 0%–36% APR. Subject to an eligibility check; provided by these lending partners. Options depend on purchase amount and a down payment may be required."),
    links: [[() => t("Lending partners"), "https://www.affirm.com/lenders"], [() => t("State notices to consumers"), "https://www.affirm.com/licenses"], [() => t("Affirm lending disclosures"), "https://www.affirm.com/disclosures"]],
    facts: [[() => t("Pay in 4: 4 × $200"), () => t("Interest-free, every 2 weeks, on an $800 order.")], [() => t("Monthly: $72.21/mo"), () => t("12 months at 15% APR on an $800 order. 3 and 6 month plans are also available.")]],
    steps: [[() => t("Add to cart"), () => t("Pick your machine and accessories.")], [() => t("Choose Shop Pay"), () => t('At checkout, select "Pay in installments."')], [() => t("Instant decision"), () => t("See your approval and plans right away.")], [() => t("Order placed"), () => t("Manage payments in the Shop app.")]],
  },
  fcb: {
    tab: () => "First Citizens Bank", title: () => "First Citizens Bank Equipment Finance",
    text: [() => t("Bank financing with one point of contact from application to funding, and terms built around your business. Best for established businesses that want competitive rates.")],
    more: [() => t("Choosing a term:"), () => t("aim for a monthly payment around 25% of the extra monthly revenue the machine will bring in, so the equipment can pay for itself.")],
    go: () => t("Apply with First Citizens Bank"),
    facts: [[() => t("Requirements"), () => t("600+ FICO for principals or guarantors, 2+ years in business, $5,000 minimum.")], [() => t("Equipment finance agreement"), () => t("You own the machine. May qualify for Section 179.")], [() => t("$1 buyout lease"), () => t("Own it for $1 at the end. May also qualify for Section 179.")], [() => t("Fair market value lease"), () => t("Lower payments, which may be deducted as an operating expense.")]],
    end: () => t("Tax treatment depends on your situation. Please confirm with your tax advisor."),
  },
  cl: {
    tab: () => "ClickLease", title: () => t("ClickLease lease-to-own"),
    text: [() => t("Fast approval for growing businesses, even with imperfect credit, and a great fit for larger machines like the Hydra series. $0 down plus a small signing fee, and the machine is yours at the end of the term.")],
    go: () => t("Start your ClickLease application"),
    links: [[() => t("See the Hydra series"), "https://www.1laser.com/collections/hydra-series"]],
    facts: [[() => t("Down payment is optional"), () => t("If you make one, it's paid to OneLaser and lowers the amount financed.")], [() => t("Prices are final"), () => t("Your lease is based on the order total on our invoice.")], [() => t("After you sign"), () => t("The invoice can't change. Cancelling a shipped order means a restocking fee.")]],
    steps: [[() => t("Apply now"), () => t("Use our ClickLease link.")], [() => t("Get approved"), () => t("A OneLaser rep emails next steps.")], [() => t("Build your quote"), () => t("Pick products with your rep.")], [() => t("Sign"), () => t("ClickLease sends the contract.")], [() => t("Final review"), () => t("ClickLease reviews your documents.")], [() => t("We ship"), () => t("Once funds are released.")]],
  },
};
const FAQ = [
  [() => t("How fast is Shop Pay approval?"), () => t("Instant. When you choose Shop Pay Installments at checkout, you see your approval decision and available plans right away, and your order is placed immediately.")],
  [() => t("Who qualifies for the OneLaser interest subsidy?"), () => t("Businesses whose order includes more than $10,000 of OneLaser-brand laser machines, financed through the OneLaser Subsidy Loan. Accessories, materials, software, third-party products, shipping and tax do not count toward the $10,000. OneLaser covers up to 5% of the interest rate set by the lender; the exact amount depends on your approved rate and order.")],
  [() => t("What if my credit isn't perfect?"), () => t("You still have options. ClickLease works with imperfect credit, and approval takes minutes. With other lenders your rate may be higher; the final rate is set by the lender based on your credit profile.")],
  [() => t("Can a new business apply for the OneLaser Subsidy Loan?"), () => t("Yes. Businesses of all sizes can apply, including new ones. Approval depends on creditworthiness and other factors.")],
  [() => t("How does ClickLease work?"), () => t("You apply and get approved by ClickLease. We create an invoice for your order, ClickLease turns it into a contract for you to sign, then pays OneLaser directly and we ship your order.")],
  [() => t("How much would my ClickLease payment be?"), () => t("ClickLease calculates it from your OneLaser invoice. Optional down payments are paid to OneLaser first and reduce the financed balance.")],
  [() => t("When should I contact ClickLease directly?"), () => t("For questions about your monthly payment, lease extensions, documentation fees, ownership, or portal issues like ID upload or bank verification.")],
  [() => t("I'm still not sure which option to pick."), () => t("Email sales@1laser.com with the machine you're considering and your budget. Our team will recommend the best option and send you a quote.")],
];
export const LOAN_STEPS = DETAIL.loan.steps;

const say = (x) => (typeof x === "function" ? x() : x);
/** The way into an option: our machines for Shop Pay, the lender's or our own form for the others. */
const Go = ({ id, className, children }) => (id === "shop" ? <Link to={SHOP_ALL} className={className}>{children}</Link> : <Link href={APPLY[id]} className={className}>{children}{id !== "loan" && <External />}</Link>);

export default function Finance() {
  const [tab, setTab] = useState("loan");
  const [jump, setJump] = useState(0);
  const how = (id) => { setTab(id); setJump((n) => n + 1); };
  // once the chosen option is drawn: a scroll started in the click itself was cut short by the drawing
  useEffect(() => { if (jump) document.getElementById("how")?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [jump]);
  return (
    <div className="sup inf">
      <section className="sup-hero">
        <div className="container">
          <Crumb here={t("Financing")} />
          <h1>{t("Easy financing for every OneLaser machine")}</h1>
          <p className="sup-lead">{t("Get your laser now and pay over time. Pick the option that fits you below. Shop Pay and ClickLease can approve you in minutes.")}</p>
          <ul className="fin-checks">{CHECKS.map((c, i) => <li key={i}><Icon name="check" size={16} />{c()}</li>)}</ul>
        </div>
      </section>

      <section className="container fin-options" aria-label={t("Compare all four options")}>
        {OPTIONS.map((o) => (
          <article key={o.id} className={o.best ? "best" : ""}>
            <p className="fin-for">{o.best ? t("Recommended") : t("Best for")}</p>
            <h2>{o.who()}</h2>
            <Logo id={o.id} />
            <p className="fin-big">{o.big()}</p>
            <p>{o.text()}</p>
            {o.fine && <p className="sup-fine">{o.fine()}</p>}
            <div className="fin-go">
              <Go id={o.id} className={`ih-btn ${o.best ? "dark inf-red" : "dark"}`}>{o.go()}</Go>
              <button type="button" onClick={() => how(o.id)}>{t("How it works")}<Icon name="chevron" size={14} /></button>
            </div>
          </article>
        ))}
      </section>

      <section className="container sup-sec" aria-labelledby="fin-monthly">
        <Kicker>{t("More affordable than you think")}</Kicker>
        <h2 id="fin-monthly" className="sup-h2">{t("What your monthly payment could look like")}</h2>
        <ul className="fin-monthly">{MONTHLY.map(([what, sum, text], i) => (
          <li key={i}><h3>{what()}</h3><p className="fin-sum">{sum}<small>{t("/mo")}</small></p><p>{text()}</p></li>
        ))}</ul>
        <ol className="sup-steps">{STEPS.map(([title, text], i) => (
          <li key={i}><span className="sup-step-no" aria-hidden="true">{i + 1}</span><h3>{title()}</h3><p>{text()}</p></li>
        ))}</ol>
        <p className="inf-fine">{t("Payment examples are for illustration only. Your actual APR, term and payment are set by the lender after approval. OneLaser loan examples assume a 12% lender APR reduced by OneLaser's 5% subsidy and don't reflect the 3-month payment-free period.")}</p>
      </section>

      <section className="container sup-sec" id="compare" aria-labelledby="fin-compare">
        <Kicker>{t("Side by side")}</Kicker>
        <h2 id="fin-compare" className="sup-h2">{t("Compare all four options")}</h2>
        <table className="fin-table">
          <thead><tr><th scope="col">{t("Option")}</th>{COLS.map((c, i) => <th key={i} scope="col">{c()}</th>)}<th /></tr></thead>
          <tbody>{ROWS.map(([id, name, cells]) => (
            <tr key={id}>
              <th scope="row"><Logo id={id} /><span>{name()}</span></th>
              {cells.map((c, i) => <td key={i} data-col={COLS[i]()}>{say(c)}</td>)}
              <td className="fin-table-go"><Go id={id} className="ih-btn line">{id === "shop" ? t("Shop now") : t("Apply now")}</Go></td>
            </tr>
          ))}</tbody>
        </table>
        <p className="inf-fine">{t("All financing is subject to credit approval by the lender. Rates and terms vary by credit profile and purchase amount.")}</p>
      </section>

      <section className="container sup-sec fin-how" id="how" aria-labelledby="fin-how">
        <Kicker>{t("Step by step")}</Kicker>
        <h2 id="fin-how" className="sup-h2">{t("How each option works")}</h2>
        <div className="ih-tabs" role="tablist" aria-labelledby="fin-how">{Object.entries(DETAIL).map(([id, d]) => (
          <button key={id} type="button" role="tab" id={`fin-tab-${id}`} aria-controls={`fin-panel-${id}`} aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{d.tab()}</button>
        ))}</div>
        {Object.entries(DETAIL).map(([id, d]) => (
          <div key={id} role="tabpanel" id={`fin-panel-${id}`} aria-labelledby={`fin-tab-${id}`} hidden={tab !== id} className="fin-panel">
            <div className="fin-panel-top">
              <div>
                <Logo id={id} />
                <h3>{d.title()}</h3>
                {d.text.map((x, i) => <p key={i}>{x()}</p>)}
                {d.more && <p><b>{d.more[0]()}</b> {d.more[1]()}</p>}
                <Go id={id} className="ih-btn dark">{d.go()}</Go>
                {d.fine && <p className="inf-fine">{d.fine()}</p>}
                {d.links && <p className="fin-links">{d.links.map(([label, href]) => <Link key={href} href={href}>{label()}</Link>)}</p>}
              </div>
              <ul>{d.facts.map(([b, x], i) => <li key={i}><b>{b()}</b><span>{x()}</span></li>)}</ul>
            </div>
            {d.steps && <ol className="fin-steps">{d.steps.map(([b, x], i) => <li key={i}><span className="sup-step-no" aria-hidden="true">{i + 1}</span><b>{b()}</b><span>{x()}</span></li>)}</ol>}
            {d.end && <p className="inf-fine">{d.end()}</p>}
          </div>
        ))}
      </section>

      <Faq id="fin-faq" kicker={t("FAQ")} title={t("Common questions")} items={FAQ} />

      <section className="container sup-sec">
        <div className="sup-band">
          <div>
            <h2>{t("Not sure which option to choose?")}</h2>
            <p>{t("Email our sales team with the machine you're looking at. We'll recommend the right financing option and send you a quote.")}</p>
          </div>
          <div className="sup-cta">
            <a className="ih-btn dark inf-red" href={`mailto:${MAIL.sales}?subject=Financing%20question`}>{tf("Email {address}", { address: MAIL.sales })}</a>
            <a className="ih-btn ghost" href={PHONE.href}>{tf("Call {number}", { number: PHONE.text })}</a>
          </div>
        </div>
      </section>
    </div>
  );
}
