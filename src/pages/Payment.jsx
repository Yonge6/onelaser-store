import { t } from "../i18n.js";
import { Icon, Link } from "../components/ui.jsx";
import { Crumb, External, Kicker } from "./supportParts.jsx";
import "../info.css";

/* Payment methods: #/pages/payment-methods here, the same address in the store (template page.os26-payment).
   The live page's four ways to pay, in its words (read 2026-12-20), with its logos. */

const ICONS = "https://cdn.shopify.com/shopifycloud/admin-ui-foundations/payment-icons/";
const CARDS = [["2c2bf", "Visa"], ["cd169", "Mastercard"], ["b34cb", "American Express"], ["d50d6", "Discover"], ["267b2", "Diners Club"], ["a704b", "Amazon Pay"], ["6620d", "Apple Pay"], ["4a922", "Meta Pay"], ["5ab4c", "Google Pay"], ["ddb0b", "Shop Pay"]];
const VENMO = "https://cdn.shopify.com/s/files/1/0747/8748/7778/files/venmo_480x480.jpg?v=1731293711";
const SHOP_PAY = "https://cdn.shopify.com/s/files/1/0467/7985/9095/files/Shop_Pay_logo_purple.svg?v=1724927708";
const CLICKLEASE = "https://cdn.shopify.com/s/files/1/0467/7985/9095/files/clicklease_c979d582-0256-42aa-805b-25cabd123028.png?v=1724925994";

const NOTES = [
  () => t("Please make sure that you enter the coupon code exactly as you received it, with no space before, within, or after it. To avoid errors, we recommend you to copy/paste the promotional code you received."),
  () => t("Coupons cannot be combined. You can only use one coupon code per order."),
  () => t("Coupons are subject to offer terms. This does exclude some items on our website which are not eligible for coupon discounts."),
];

export default function Payment() {
  return (
    <div className="sup inf">
      <section className="sup-hero">
        <div className="container">
          <Crumb here={t("Payment Methods")} />
          <Kicker>{t("Customer support")}</Kicker>
          <h1>{t("Payment Methods")}</h1>
          <p className="sup-lead">{t("Pay by card or wallet, in installments with Shop Pay, or lease to own with ClickLease.")}</p>
        </div>
      </section>

      <section className="container pay-grid">
        <article className="pay-wide">
          <span className="sup-step-no" aria-hidden="true">1</span>
          <h2>{t("Pay by Credit or Debit Card — Flexible Payment Options")}</h2>
          <ul className="pay-icons">
            {CARDS.map(([file, name]) => <li key={file}><img src={`${ICONS}${file}.svg`} alt={name} width="80" height="50" loading="lazy" /></li>)}
            <li><img src={VENMO} alt="Venmo" width="80" height="50" loading="lazy" /></li>
          </ul>
          <p>{t("The available credit card options are listed above. The credit card companies listed above are the most commonly used credit cards on this website. If your card issuer is not listed, please contact us or try another available payment method.")}</p>
          <p>{t("Please note that OneLaser does not collect your credit/debit card number or personal information when you make a payment. For questions regarding your transactions on our site, please consult your card-issuing bank for information.")}</p>
          <p className="fin-links"><Link href="https://www.1laser.com/policies/privacy-policy">{t("Privacy policy")}</Link><Link href="https://www.1laser.com/pages/contact-us">{t("Contact us")}</Link></p>
        </article>
        <article>
          <span className="sup-step-no" aria-hidden="true">2</span>
          <h2>{t("Pay with Shop Pay")}</h2>
          <img className="pay-logo" src={SHOP_PAY} alt="Shop Pay" width="160" height="38" loading="lazy" />
          <p>{t("Shop Pay is an accelerated checkout option designed to enhance your shopping experience with speed and convenience. It offers 4 interest-free payments or monthly installments to suit your needs.")}</p>
          <p>{t("Shop Pay securely stores your email, credit card, and shipping information, so you don't have to re-enter it each time you check out. Enjoy a seamless and efficient shopping experience with Shop Pay, making your purchases faster and more convenient.")}</p>
          <p className="fin-links"><Link href="https://www.1laser.com/policies/shipping-policy">{t("Shipping policy")}</Link></p>
        </article>
        <article>
          <span className="sup-step-no" aria-hidden="true">3</span>
          <h2>{t("Pay with Clicklease")}</h2>
          <img className="pay-logo" src={CLICKLEASE} alt="Clicklease" width="195" height="38" loading="lazy" />
          <p>{t("Get instant approval with no hard credit pull through Clicklease, and save your cash for other essential business expenses while accessing the top-quality laser equipment you need to grow your business.")}</p>
          <div className="inf-btns">
            <Link href="https://www.clicklease.com/partner/onelaser" className="ih-btn dark">{t("Apply now")}<External /></Link>
            <Link to="/pages/financing" className="ih-btn line">{t("OneLaser Financing Options")}</Link>
          </div>
        </article>
        <article className="pay-wide pay-coupon">
          <div>
            <span className="sup-step-no" aria-hidden="true">4</span>
            <h2>{t("Pay with Coupon Code")}</h2>
            <p>{t('You can apply coupons to your order at checkout. Once you\'ve entered your coupon code, click "apply" and the discount will automatically adjust your order total. Please note that if you do not click "apply" before continuing checkout, your order total will not reflect coupon.')}</p>
            <p>{t('You may still check out even without a PayPal account. To do so, please click on "Pay with Debit/Credit Card" and you\'ll be redirected to a secure page where you can enter your credit card information.')}</p>
          </div>
          <div className="pay-notes">
            <h3>{t("Notes")}</h3>
            <ul>{NOTES.map((n, i) => <li key={i}><Icon name="check" size={18} />{n()}</li>)}</ul>
          </div>
        </article>
      </section>
    </div>
  );
}
