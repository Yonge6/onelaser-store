import { useEffect, useRef, useState } from "react";
import { localeTag, t } from "../i18n.js";
import { money } from "../lib.js";
import { footer } from "../data/site.js";
import { shipRegion } from "../data/shipping.js";
import { MAIL, MESSAGE_HOOK, PHONE } from "../data/supportPages.js";
import { shippingOf } from "../shopify/costs.js";
import { NOTE, notedLines } from "../shopify/preorder.js";
import { cur } from "../shopify/shop.js";
import { goodsText, lineName, quoteDoc, quoteText, today } from "./quoteDoc.js";
import { Icon } from "./ui.jsx";

/* "Get a PDF quote" (the user, 12-23): from a machine's page ({ from: "product", items: [{ handle, id, qty }] }) or from the
   cart ({ from: "cart" }), in the popup frame of src/shopify/Popup.jsx. A short form, then a numbered quote to save as a PDF.
   - Prices are the store's own at that moment, shipping is the store's answer for the lower 48 (costs.js, never asked with the
     buyer's cart); what the store does not say is confirmed by the team. Sales tax is named, with no figure.
   - A copy reaches the sales team the way the contact form does (MESSAGE_HOOK, topic "Quote request"), and the form says so
     before the button. Without an answer from there the buyer is told, and can email it.
   Checked by scripts/check-quote.mjs. */

const root = () => window.Shopify?.routes?.root || "/";
const get = (url) => fetch(root() + url, { headers: { Accept: "application/json" }, cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); });
const optionName = (v) => (v && v !== "Default Title" ? v : "");

/** What cannot be quoted here (sold out, another currency): the team is asked instead, for these items ({ name, option, qty }). */
class Ask extends Error { constructor(items) { super("ask"); this.items = items; } }
const isUsd = (currency) => /^usd$/i.test(currency);
/** A product as the store has it now; null when it is not there any more. */
const productOf = (handle) => get(`products/${handle}.js`).catch((e) => { if (/: 404$/.test(e.message)) return null; throw e; });

/** What the quote is for, in cents: { lines: [{ name, option, qty, each, total, note }], off, total, cart } (cart: what shippingOf
    asks about). Each × number is the line's total to the cent: what a discount takes off is a line of its own. */
export async function quoteLines(start) {
  if (start.from === "cart") {
    const c = await get("cart.js");
    const lines = notedLines(c.items.map((i) => ({ id: i.variant_id, name: i.product_title, option: optionName(i.variant_title), qty: i.quantity, each: i.original_price, total: i.original_line_price, note: i.properties?.[NOTE] || "" })));
    // a cart keeps an item that has sold out since: each one is looked up as it is now
    const now = new Map(await Promise.all([...new Set(c.items.map((i) => i.handle))].map(async (h) => [h, await productOf(h)])));
    const sells = (i) => now.get(i.handle)?.variants.find((v) => v.id === i.variant_id)?.available;
    if (c.items.length && !(isUsd(c.currency) && c.items.every(sells))) throw new Ask(lines);
    return { lines, off: lines.reduce((n, l) => n + l.total, 0) - c.total_price, total: c.total_price, cart: c };
  }
  const found = await Promise.all(start.items.map(async ({ handle, id, qty }) => {
    const p = await productOf(handle);
    const v = id ? p?.variants.find((x) => String(x.id) === String(id)) : p?.variants.find((x) => x.available);
    return { id: v?.id, name: p?.title || handle, option: optionName(v?.title), qty, each: v?.price, total: v?.price * qty, sells: !!v?.available };
  }));
  if (!isUsd(cur()) || !found.every((l) => l.sells)) throw new Ask(found);
  const lines = notedLines(found);
  const total = lines.reduce((n, l) => n + l.total, 0);
  return { lines, off: 0, total, cart: { items: lines.map((l) => ({ variant_id: l.id, quantity: l.qty })), total_price: total, currency: cur(), requires_shipping: true, discount_codes: [] } };
}

/** What the ZIP typed so far says about shipping. digital: nothing to ship, so no ZIP matters; nowhere: a whole ZIP the store
    does not ship to (territories, military, none at all); far: Alaska and Hawaii, where the team works it out. ship: cents, or
    null when no figure may be shown. rate: the lower 48's. */
export function shipFor(q, zip, rate) {
  const digital = q?.cart?.requires_shipping === false, region = shipRegion(zip);
  const far = !digital && region === "akhi";
  const nowhere = !digital && /^\d{5}(-\d{4})?$/.test(zip.trim()) && region !== "lower48" && !far;
  return { digital, region, far, nowhere, ship: digital ? 0 : far || nowhere ? null : rate ?? null };
}

const kept = { name: "", email: "", org: "", phone: "", zip: "" }; // a form closed by mistake comes back as it was, on this page

export default function Quote({ start }) {
  const [q, setQ] = useState(null); // null: loading; "bad": could not be read; { ask: items }: only the team can price it
  const [rate, setRate] = useState(undefined); // shipping to the lower 48, cents; null: the store does not say
  const [f, setF] = useState({ ...kept });
  const [bad, setBad] = useState({});
  const [done, setDone] = useState(null); // { no, ship } once made
  const [sent, setSent] = useState(""); // "" | "busy" | "ok" | "bad"
  const [blocked, setBlocked] = useState(false); // the browser would not open the page to print
  const head = useRef(null);
  const trap = useRef(null);
  const load = () => {
    setQ(null);
    quoteLines(start).then((x) => {
      if (!x.lines.length) throw new Error("empty");
      setQ(x);
      shippingOf(x.cart).then(setRate, () => setRate(null));
    }).catch((e) => setQ(e instanceof Ask ? { ask: e.items } : "bad"));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (done) { head.current?.focus({ preventScroll: true }); head.current?.closest(".tdlg")?.scrollTo({ top: 0 }); } }, [done]);
  const set = (k) => (e) => { kept[k] = e.target.value; setF((x) => ({ ...x, [k]: e.target.value })); setBad((b) => ({ ...b, [k]: false })); };
  const usd = (n) => money(n / 100);
  const { digital, region, far, nowhere, ship } = shipFor(q, f.zip, rate);
  const shipWords = (n) => (digital ? t("No shipping needed") : nowhere ? "–" : n == null ? t("Confirmed with your order") : n ? usd(n) : t("Free"));
  const make = (e) => {
    e.preventDefault();
    const b = {};
    if (!f.name.trim()) b.name = true;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) b.email = true;
    if (!digital && f.zip.trim() && !["lower48", "akhi"].includes(region)) b.zip = true;
    setBad(b);
    if (Object.keys(b).length) { e.currentTarget.querySelector(`[name="${Object.keys(b)[0]}"]`)?.focus(); return; }
    const who = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()]));
    const no = `OL-Q-${new Date().toLocaleDateString("en-CA").slice(2).replace(/-/g, "")}-${Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => (n % 36).toString(36)).join("").toUpperCase()}`;
    setDone({ no, ship, who, date: today() });
    const body = new URLSearchParams({ name: who.name, email: who.email, phone: who.phone, topic: "Quote request", message: quoteText(no, who, q, ship, today()), sms_consent: "no", consent_text: "", page_url: window.location.href.split(/[?#]/)[0], website: trap.current?.value || "" });
    setSent("busy");
    fetch(MESSAGE_HOOK, { method: "POST", body, signal: AbortSignal.timeout?.(20000) }).then((r) => { setSent(r.ok ? "ok" : "bad"); if (r.ok) for (const k of Object.keys(kept)) kept[k] = ""; }, () => setSent("bad"));
  };
  const mail = (subject, text) => `mailto:${MAIL.sales}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  const items = q?.lines ? goodsText(q) : "";

  if (q === "bad") return (
    <div className="qt">
      <h3>{t("Get a quote")}</h3>
      <p className="qt-sub">{t("That did not load. Check your connection and try again.")}</p>
      <button type="button" className="qx-btn primary" onClick={load}>{t("Try again")}</button>
    </div>
  );
  if (q?.ask) return (
    <div className="qt">
      <h3>{t("Get a quote")}</h3>
      <p className="qt-sub">{t("We can't price this one online right now. Email sales@1laser.com or call (626) 800-4130 and we'll quote it for you.")}</p>
      <a className="qx-btn primary qt-go" href={mail("Quote request", `Please send me a quote for:\n${q.ask.map((l) => `- ${lineName(l)} × ${l.qty}`).join("\n")}\n${start.from === "product" ? `\n${window.location.href.split(/[?#]/)[0]}\n` : ""}`)}>{t("Email sales")}</a>
    </div>
  );
  const sums = (asking) => (
    <dl className="qx-sums">
      {q.off > 0 && <div><dt>{t("Discount")}</dt><dd>−{usd(q.off)}</dd></div>}
      <div><dt>{t("Shipping")}{ship != null && !digital && region !== "lower48" && <small>{t("Lower 48 states")}</small>}</dt><dd className={ship === 0 && !digital ? "qt-free" : ""}>{asking ? "…" : shipWords(ship)}</dd></div>
      <div><dt>{t("Sales tax")}</dt><dd>{t("By delivery address; none with a tax-exempt certificate")}</dd></div>
      <div className="tot"><dt>{ship == null ? t("Total before shipping and tax") : t("Total before tax")}</dt><dd>{usd(q.total + (ship || 0))}</dd></div>
    </dl>
  );
  const list = q && <ul className="qx-lines">{q.lines.map((l, n) => <li key={n}><span><span className="qt-name">{l.name}</span>{l.option && <span>{l.option}</span>}<small>× {l.qty}</small>{l.note && <em>{t("Pre-order")}: {l.note}</em>}</span><b>{usd(l.total)}</b></li>)}</ul>;

  if (done) {
    const { no, ship: shipped, who, date } = done;
    const text = quoteText(no, who, q, shipped, date);
    const save = () => {
      const w = window.open("", "_blank");
      setBlocked(!w);
      if (!w) return;
      w.document.write(quoteDoc({
        no, date, address: footer.address, contact: `${MAIL.sales} · ${PHONE.text}`, who: [who.org, who.name, who.email, who.phone, who.zip && `ZIP ${who.zip}`],
        rows: q.lines.map((l) => [l.note ? `${lineName(l)} (${t("Pre-order")}: ${l.note})` : lineName(l), l.qty, usd(l.each), usd(l.total)]),
        sums: [...(q.off > 0 ? [[t("Discount"), `−${usd(q.off)}`]] : []), [t("Subtotal"), usd(q.total)], [who.zip || digital || shipped == null ? t("Shipping") : `${t("Shipping")} (${t("Lower 48 states")})`, shipWords(shipped)], [t("Sales tax"), t("By delivery address; none with a tax-exempt certificate")]],
        total: [shipped == null ? t("Total before shipping and tax") : t("Total before tax"), usd(q.total + (shipped || 0))],
        notes: [t("These are today's prices and may change."), t("To order, reply to sales@1laser.com with this quote number, or send a purchase order.")],
      }));
      w.document.close();
    };
    return (
      <div className="qt">
        <h3 ref={head} tabIndex={-1}>{t("Your quote is ready")}</h3>
        <p className={`qt-sub${sent === "bad" ? " qt-warn" : ""}`} role="status">
          {sent === "ok" ? t("Our sales team has a copy and will reply within one business day.") : sent === "bad" ? <>{t("Our sales team didn't get a copy. Email it to sales@1laser.com or call (626) 800-4130.")} <a href={mail(`Quote ${no}`, text)}>{t("Email the quote")}</a></> : t("Sending…")}
        </p>
        <div className="qx-quote">
          <div className="qx-quote-head"><span>{t("Quote number")}<b>{no}</b></span><span>{t("Date")}<b>{new Date().toLocaleDateString(localeTag(), { year: "numeric", month: "long", day: "numeric" })}</b></span></div>
          <p className="qx-for">{t("Prepared for")} <b>{who.org || who.name}</b>{who.org && ` · ${who.name}`}</p>
          {list}
          {sums()}
        </div>
        <button type="button" className="qx-btn primary qt-go" onClick={save}><Icon name="download" size={16} />{t("Save as PDF or print")}</button>
        {blocked && <p className="qt-fine qt-warn" role="alert">{t("Your browser blocked the page. Allow pop-ups for this site and try again.")}</p>}
        <p className="qt-fine">{t("These are today's prices and may change.")}</p>
      </div>
    );
  }

  const wrong = (k) => bad[k] || (k === "zip" && nowhere);
  const field = (k, label, more = {}) => (
    <label className={wrong(k) ? "bad" : ""}><span>{label}</span><input name={k} value={f[k]} onChange={set(k)} aria-invalid={wrong(k) || undefined} {...more} />
      {wrong(k) && <small>{k === "zip" ? t("Enter a 5-digit U.S. ZIP we ship to, or leave it empty") : k === "email" ? t("Enter a valid email") : t("Enter your name")}</small>}</label>
  );
  return (
    <div className="qt">
      <h3>{t("Get your PDF quote")}</h3>
      <p className="qt-sub">{t("Check your price with shipping, then save or print the quote.")}</p>
      <div className="qx-quote">{q ? <>{list}{sums(rate === undefined && ship == null && !far && !nowhere)}</> : <div className="qt-wait" role="status" aria-label={t("Loading…")}><i /><i /><i /></div>}</div>
      <form onSubmit={make} noValidate>
        <div className="qx-form">
          {field("name", <>{t("Your name")} <i>*</i></>, { autoComplete: "name", required: true })}
          {field("email", <>{t("Email")} <i>*</i></>, { type: "email", autoComplete: "email", required: true })}
          {field("org", t("Company or school (optional)"), { autoComplete: "organization" })}
          {field("phone", t("Phone (optional)"), { type: "tel", autoComplete: "tel" })}
          {!digital && field("zip", t("Delivery ZIP (optional)"), { inputMode: "numeric", autoComplete: "postal-code" })}
        </div>
        <div className="qt-hp" aria-hidden="true"><label><input ref={trap} type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <p className="qt-fine">{t("Our sales team gets a copy and may email or call you about it.")}</p>
        <button type="submit" className="qx-btn primary qt-go" disabled={!q || rate === undefined}>{t("Create my quote")}</button>
      </form>
      {q && <ul className="qt-biz">
        <li><b>{t("Paying by purchase order?")}</b><a href={mail("Purchase order", `Please find our purchase order attached.\n\nItems:\n${items}\n`)}>{t("Email your PO to sales")}</a></li>
        <li><b>{t("Tax-exempt?")}</b><a href={mail("Tax-exempt account application", `We'd like to buy tax-exempt. Our exemption or resale certificate is attached.\n\nItems:\n${items}\n`)}>{t("Email your certificate and skip sales tax")}</a></li>
      </ul>}
    </div>
  );
}
