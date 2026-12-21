import { useEffect, useState } from "react";
import { t } from "../i18n.js";
import { Icon, Link } from "../components/ui.jsx";
import { SHOP } from "../shopify/shop.js";
import { MAIL, MESSAGE_HOOK, PHONE, SMS_CONSENT, TICKET, TOPICS, smsConsentText } from "../data/supportPages.js";
import { Crumb, External } from "./supportParts.jsx";

/* Contact us: #/pages/contact-us here, /pages/contact-us in the store (template page.os26-contact). Everything the live
   page offers, sorted by what the visitor needs: phone and the two mailboxes first, the message form next to them,
   then the other desks. Two things differ from the live page on purpose: no stock photo on top, and "machine trouble"
   leads to the support ticket form (the live page sent it to the sales call). */

const topicName = { "Sales question": () => t("Sales question"), "Quote request": () => t("Quote request"), "Order or shipping": () => t("Order or shipping"), "Technical support": () => t("Technical support"), Other: () => t("Other") };

const received = (res) => { if (!res.ok) throw new Error(`message not received: ${res.status}`); };

function MessageForm() {
  const [state, setState] = useState({ kind: "", text: "" }); // kind: "" | "busy" | "ok" | "bad"
  const [sms, setSms] = useState(false);
  /* Until this script is in charge the button is off (also in the page as drawn ahead of time): a browser that sent
     the form on its own would put the name, email and message into the address. */
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const send = (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const name = f.elements.name.value.trim(), email = f.elements.email.value.trim(), message = f.elements.message.value.trim();
    if (!name || !email || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setState({ kind: "bad", text: t("Please fill in your name, a valid email and your message.") }); return; }
    const body = new URLSearchParams();
    body.append("name", name); body.append("email", email); body.append("phone", f.elements.phone.value.trim()); body.append("topic", f.elements.topic.value); body.append("message", message);
    body.append("sms_consent", sms ? "yes" : "no");
    body.append("consent_text", sms ? smsConsentText : "");
    body.append("page_url", window.location.href.split("#")[0]); body.append("website", f.elements.website.value);
    setState({ kind: "busy", text: t("Sending…") });
    /* The design preview sends nothing: only the store's page reaches the team's inbox. The inbox answers a page's
       request readably (checked 2026-12-13: Access-Control-Allow-Origin: *), so a refused message (too many requests,
       server trouble) is told apart from a received one: only a received one clears the form. */
    const sent = SHOP ? fetch(MESSAGE_HOOK, { method: "POST", body }).then(received) : new Promise((done) => setTimeout(done, 400));
    sent.then(() => { f.reset(); setSms(false); setState({ kind: "ok", text: t("Thanks. Your message is on its way. We reply within one business day.") }); },
      () => setState({ kind: "bad", text: t("That did not go through. Please email sales@1laser.com or call (626) 800-4130.") }));
  };
  return (
    <form className="sup-form" id="send-message" method="post" onSubmit={send} noValidate>
      <h2>{t("Send us a message")}</h2>
      <p className="sup-form-sub">{t("Ask about a machine, a quote or your order. We reply within one business day.")}</p>
      {/* Locked while a message is on its way: what is typed after the click would not be in it, and would be cleared with it. */}
      <fieldset className="sup-lock" disabled={state.kind === "busy"}>
      <div className="sup-fields">
        <label><span>{t("Full name")} *</span><input type="text" name="name" autoComplete="name" required /></label>
        <label><span>{t("Email")} *</span><input type="email" name="email" autoComplete="email" required /></label>
        <label><span>{t("Mobile phone (optional)")}</span><input type="tel" name="phone" autoComplete="tel" /></label>
        <label><span>{t("Topic")}</span><select name="topic">{TOPICS.map((x) => <option key={x} value={x}>{topicName[x]()}</option>)}</select></label>
        <label className="sup-wide"><span>{t("Message")} *</span><textarea name="message" rows="5" required /></label>
      </div>
      <div className="sup-hp" aria-hidden="true"><label><input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="sup-consent">
        <input type="checkbox" name="sms_consent" value="yes" checked={sms} onChange={(e) => setSms(e.target.checked)} />
        <span lang="en">{SMS_CONSENT.map((part, i) => (Array.isArray(part) ? <a key={i} href={part[1]} target="_blank" rel="noreferrer">{part[0]}</a> : part))}</span>
      </label>
      <p className="sup-fine">{t("The SMS box is optional. If you leave it unchecked, we will reply by email or phone only.")}</p>
      </fieldset>
      <button type="submit" className="btn-primary" disabled={!ready || state.kind === "busy"}>{t("Send message")}</button>
      <p className={`sup-form-msg${state.kind === "ok" ? " sup-ok" : state.kind === "bad" ? " sup-bad" : ""}`} role="status">{state.kind === "busy" ? "" : state.text}</p>
    </form>
  );
}

const MORE = [
  { icon: "headset", title: () => t("Machine not working right?"), text: () => t("Open a support ticket and our technicians will follow up."), label: () => t("Submit a ticket"), href: TICKET },
  { icon: "calendar", title: () => t("Not sure which laser to buy?"), text: () => t("Book a free 30-minute call with a laser expert."), label: () => t("Book a free call"), to: "/pages/sales-consultation" },
  { icon: "store", title: () => t("Buying for a business"), text: () => t("Send a purchase order or apply for a tax-exempt account."), label: () => MAIL.sales, href: `mailto:${MAIL.sales}` },
  { icon: "tv", title: () => t("Influencers and media"), text: () => t("Want to review or feature OneLaser? Email our team."), label: () => MAIL.media, href: `mailto:${MAIL.media}` },
  { icon: "flag", title: () => t("Become a reseller"), text: () => t("Tell us about your business and where you sell."), label: () => MAIL.reseller, href: `mailto:${MAIL.reseller}` },
  { icon: "user", title: () => t("OneLaser Community"), text: () => t("Meet other owners in our Facebook group."), label: () => t("Visit the community"), to: "/pages/laser-engraving-community" },
];

export default function Contact() {
  return (
    <div className="sup sup-contact">
      <section className="sup-hero">
        <div className="container">
          <Crumb here={t("Contact us")} />
          <h1>{t("Contact OneLaser")}</h1>
          <p className="sup-lead">{t("Call, email or send us a message. Our U.S.-based team replies within one business day.")}</p>
          <ul className="sup-ways">
            <li>
              <span className="sup-way-ico"><Icon name="phone" size={22} /></span>
              <h2>{t("Call support")}</h2>
              <p>{t("Talk to our U.S.-based support team about your machine.")}</p>
              <a className="sup-way-go" href={PHONE.href}>{PHONE.text}</a>
            </li>
            <li>
              <span className="sup-way-ico"><Icon name="mail" size={22} /></span>
              <h2>{t("Email support")}</h2>
              <p>{t("Get help with an order, shipping, warranty or a technical problem.")}</p>
              <a className="sup-way-go" href={`mailto:${MAIL.support}`}>{MAIL.support}</a>
            </li>
            <li>
              <span className="sup-way-ico"><Icon name="quote" size={22} /></span>
              <h2>{t("Sales questions")}</h2>
              <p>{t("Ask about machines, pricing and ordering.")}</p>
              <a className="sup-way-go" href={`mailto:${MAIL.sales}`}>{MAIL.sales}</a>
            </li>
          </ul>
        </div>
      </section>
      <section className="container sup-contact-grid">
        <MessageForm />
        <div className="sup-more">
          <h2>{t("More ways we can help")}</h2>
          <ul>{MORE.map((m) => (
            <li key={m.icon}>
              <span className="sup-more-ico"><Icon name={m.icon} size={20} /></span>
              <div>
                <h3>{m.title()}</h3>
                <p>{m.text()}</p>
                {m.to ? <Link to={m.to}>{m.label()}<Icon name="chevron" size={14} /></Link>
                  : /^mailto:/.test(m.href) ? <a href={m.href}>{m.label()}</a>
                  : <a href={m.href} target="_blank" rel="noreferrer">{m.label()}<External /></a>}
              </div>
            </li>
          ))}</ul>
        </div>
      </section>
    </div>
  );
}
