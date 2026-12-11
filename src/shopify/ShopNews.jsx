/* Newsletter sign-up inside the 1laser.com theme: the store's own customer form (same as the live footer), with the
   live footer's wording. After sending, the store returns to this page with ?customer_posted=true. */
import { t } from "../i18n.js";

export default function ShopNews() {
  const done = typeof window !== "undefined" && /[?&]customer_posted=true/.test(window.location.search);
  return (
    <form className="footer-news" method="post" action="/contact#os26-news" id="os26-news" acceptCharset="UTF-8">
      <input type="hidden" name="form_type" value="customer" />
      <input type="hidden" name="utf8" value="✓" />
      <input type="hidden" name="contact[tags]" value="newsletter" />
      <h2>{t("Claim up to $500 off your first OneLaser machine.")}</h2>
      <p>{t("Leave your email and we'll send your exclusive offer, plus early access to new machines and member-only deals before anyone else.")}</p>
      <div className="footer-field">
        <input type="email" name="contact[email]" required autoComplete="email" placeholder={t("Email")} aria-label={t("Email")} />
        <button type="submit" className="footer-pill">{t("Subscribe")}</button>
      </div>
      <small role="status">{done ? t("Thanks for subscribing.") : t("No spam. Unsubscribe anytime. Offer applies to laser machines only.")}</small>
    </form>
  );
}
