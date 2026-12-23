import { useCallback, useEffect, useRef, useState } from "react";
import { t, tf } from "../i18n.js";
import { Icon, Link } from "../components/ui.jsx";
import { SHOP } from "../shopify/shop.js";
import { MAIL, PHONE, TICKET_FORM, TICKET_KEPT, TICKET_MACHINES, TICKET_NEEDED, TICKET_TYPES, noteTicket, ticketBack, ticketText, ticketUnsure } from "../data/supportPages.js";
import { Crumb } from "./supportParts.jsx";

/* Submit a ticket: /pages/after-sales-service (template page.os26-ticket). The menu led out of the store to the help desk's own
   site (Zoho), without our menu (the user, 12-23). The form here is the help desk's web form of this page, drawn in our look:
   the browser posts it to Zoho as before, so a real ticket comes of it, with its files, and Zoho checks the code. What Zoho
   does not take (the machine) is written on top of the description. */
const typeName = {
  hardware: () => t("Hardware problem"), software: () => t("Software or connection"), setup: () => t("First-time setup"),
  alignment: () => t("Laser alignment"), accessory: () => t("Accessories"), other: () => t("Something else"),
};
const EMAIL = /^([\w_][\w\-_.+'&]*)@(?=.{4,256}$)(([\w]+)([-_]*[\w])*[.])+[a-zA-Z]{2,22}$/; // Zoho's own test

const UNSURE = "We couldn’t confirm that your ticket was sent. Please check it and submit again.";

/* Up to five photos or videos, each in a field of its own: that is how Zoho reads them. */
function Files({ locked }) {
  const [files, setFiles] = useState(() => Array(TICKET_FORM.files).fill(null));
  const [bad, setBad] = useState("");
  const inputs = useRef([]);
  const free = files.findIndex((f) => !f);
  const set = (i, f) => setFiles((all) => all.map((x, k) => (k === i ? f : x)));
  const take = (i, input) => {
    const f = input.files[0];
    setBad("");
    if (!f) { set(i, null); return; }
    const no = f.size > TICKET_FORM.fileMB * 1048576 ? tf("This file is too large. The limit is {n} MB.", { n: TICKET_FORM.fileMB }) : TICKET_FORM.refused.includes(f.name.split(".").pop().toLowerCase()) ? t("This file type isn’t supported. Try a photo, video or PDF.") : "";
    if (no) { input.value = ""; set(i, null); setBad(no); return; }
    set(i, f.name);
  };
  return (
    <div className="sup-wide tk-files">
      <span>{t("Photos or videos (optional)")}</span>
      <div>
        {files.map((name, i) => (
          <label key={i} className={name ? "tk-file" : "tk-add"} hidden={!name && i !== free}>
            <input ref={(el) => { inputs.current[i] = el; }} type="file" name={`attachment_${i + 1}`} onChange={(e) => take(i, e.currentTarget)} />
            {name ? <><Icon name="check" size={16} /><b>{name}</b></> : <><Icon name="plus" size={18} />{t("Add a file")}</>}
            {name && <button type="button" disabled={locked} aria-label={tf("Remove {name}", { name })} onClick={(e) => { e.preventDefault(); inputs.current[i].value = ""; set(i, null); }}><Icon name="close" size={14} /></button>}
          </label>
        ))}
      </div>
      <small role="status" className={bad ? "bad" : ""}>{bad || `${t("Show the problem or the error on the screen.")} ${tf("Up to {n} files, {m} MB each.", { n: TICKET_FORM.files, m: TICKET_FORM.fileMB })}`}</small>
    </div>
  );
}

function TicketForm() {
  const [state, setState] = useState({ kind: "", text: "" }); // kind: "" | "busy" | "ok" | "bad"
  const [type, setType] = useState("");
  const [machine, setMachine] = useState("");
  const [said, setSaid] = useState("");
  const [code, setCode] = useState(null); // { url, digest }: the picture with the characters, from Zoho; false: it did not come
  const [ready, setReady] = useState(false); // every field is off until the script is in charge: what was picked or attached before that could not be kept
  const [long, setLong] = useState(false); // an order number with too many digits
  const [slow, setSlow] = useState(false); // the files take a while
  const [fresh, setFresh] = useState(0); // counts up when the form starts empty again: the file fields are drawn anew
  const form = useRef(null);
  const sent = useRef(false); // on its way to Zoho when the page was left
  const turn = useRef(0);
  const newCode = useCallback(() => {
    setCode(null);
    if (!SHOP) return; // the design preview sends nothing and asks for no code
    form.current.elements.zsWebFormCaptchaWord.value = "";
    const mine = (turn.current += 1), done = (c) => { if (mine === turn.current) setCode(c); }; // pressed twice: the older answer is dropped
    fetch(TICKET_FORM.captcha + Date.now()).then((r) => (r.ok ? r.json() : null)).then((c) => done(c?.captchaUrl && c.captchaDigest ? { url: c.captchaUrl, digest: c.captchaDigest } : false)).catch(() => done(false));
  }, []);
  useEffect(() => {
    setReady(true); newCode();
    // back from Zoho's page (a wrong code): what was filled in, ready to be sent again with a new code
    const say = (was, filesGone) => ({ kind: "bad", text: was?.draft && !was.unsure
      ? was.draft.files && filesGone ? t("Your ticket was not sent yet. Add your files again, type the new code and submit.") : t("Your ticket was not sent yet. Type the new code and submit again.")
      : `${t(UNSURE)}${was?.draft?.files && filesGone ? ` ${t("Add your files again.")}` : ""}` });
    const was = ticketBack();
    if (was?.draft) {
      const d = was.draft;
      setType(d.type); setMachine(d.machine); setSaid(d.said);
      for (const [n, v] of Object.entries(d.fields)) if (form.current.elements[n]) form.current.elements[n].value = v;
      setState(say(was, true));
    }
    // the page itself brought back by the Back button, as it was left: only a ticket that was on its way has something to say
    const back = (e) => {
      if (!e.persisted || !sent.current) return;
      sent.current = false;
      const now = ticketBack();
      if (now?.done) { // the home page has said so: an empty form, or it would be sent twice
        form.current.reset(); setType(""); setMachine(""); setSaid(""); setLong(false); setFresh((n) => n + 1);
        setState({ kind: "ok", text: t("We got your ticket. Our support team will get back to you by email.") });
      } else setState(say(now, false));
      newCode();
    };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, [newCode]);
  const send = (e) => {
    const f = e.currentTarget, val = (n) => f.elements[n].value.trim();
    if (state.kind === "busy") { e.preventDefault(); return; }
    const needed = SHOP ? TICKET_NEEDED : TICKET_NEEDED.filter((n) => n !== "zsWebFormCaptchaWord");
    const bad = !type ? needed[0] : long ? TICKET_KEPT[0] : needed.slice(1).find((n) => !val(n)) || (EMAIL.test(val("Email")) ? "" : "Email");
    if (bad || (SHOP && !code)) {
      e.preventDefault();
      setState({ kind: "bad", text: bad === TICKET_NEEDED[0] ? t("Choose what you need help with.") : bad === TICKET_KEPT[0] ? t("An order number has up to 9 digits. Please check it.") : bad === "Email" ? t("Please enter a valid email.") : bad ? t("Please fill in the fields marked with *.") : code === false ? t("The verification code did not load. Tap Refresh and try again.") : t("The verification code is still loading. Please try again in a moment.") });
      const at = f.elements[bad]; (at?.focus ? at : at?.[0])?.focus();
      return;
    }
    if (!SHOP) { e.preventDefault(); setState({ kind: "ok", text: t("This is a preview: nothing was sent.") }); return; }
    noteTicket({ type, machine, said, files: [...f.querySelectorAll("input[type=file]")].some((x) => x.files.length), fields: Object.fromEntries(TICKET_KEPT.map((n) => [n, f.elements[n].value])) });
    sent.current = true;
    setState({ kind: "busy", text: "" }); // the fields are "inert", not disabled: a disabled field would not be sent
  };
  const busy = state.kind === "busy";
  /* No browser tells a page that its upload was stopped (the browser's own Stop button): so there is always a way back to the
     form, by our button or Escape. The form keeps everything, the files too. */
  const stop = useCallback(() => {
    window.stop();
    sent.current = false; ticketBack();
    setState({ kind: "bad", text: t(UNSURE) });
    newCode();
  }, [newCode]);
  useEffect(() => {
    if (!busy) return undefined;
    const timer = setTimeout(() => setSlow(true), 5000);
    const key = (e) => { if (e.key === "Escape") stop(); };
    const leave = (e) => { // a link of ours followed in this tab: whatever page comes next was not opened by Zoho
      const a = e.target.closest?.("a[href]");
      if (a && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && a.target !== "_blank" && /^https?:$/.test(a.protocol)) ticketUnsure();
    };
    window.addEventListener("keydown", key); window.addEventListener("click", leave);
    return () => { clearTimeout(timer); setSlow(false); window.removeEventListener("keydown", key); window.removeEventListener("click", leave); };
  }, [busy, stop]);
  return (
    <form ref={form} className="sup-form tk-form" id="ticket" action={TICKET_FORM.action} method="post" encType="multipart/form-data" onSubmit={send} noValidate>
      {Object.entries(TICKET_FORM.hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} readOnly />)}
      <input type="hidden" name="xJdfEaS" value={code ? code.digest : ""} readOnly />
      <input type="hidden" name="zsCaptchaSrc" value="" readOnly />
      <input type="hidden" name="Description" value={ticketText(machine, said)} readOnly />
      <fieldset className="tk-all" disabled={!ready} inert={busy}>
      <fieldset className="tk-types">
        <legend>{t("What do you need help with?")} *</legend>
        <div>{TICKET_TYPES.map((x) => (
          <label key={x.id} className={type === x.id ? "on" : ""}>
            <input type="radio" name="Classification" value={x.value} checked={type === x.id} onChange={() => setType(x.id)} />
            <Icon name={x.icon} size={22} /><span>{typeName[x.id]()}</span>
          </label>
        ))}</div>
      </fieldset>
      <div className="sup-fields">
        <label><span>{t("Your machine")}</span><select value={machine} onChange={(e) => setMachine(e.target.value)}><option value="">{t("Choose (optional)")}</option>{TICKET_MACHINES.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
        <label><span>{t("Order number (optional)")}</span><input type="text" inputMode="numeric" name="Order Number" aria-invalid={long || undefined} autoComplete="off" placeholder={t("In your confirmation email")} onInput={(e) => { const n = e.currentTarget.value.replace(/\D/g, ""); if (n !== e.currentTarget.value) e.currentTarget.value = n; setLong(n.length > 9); /* no length limit on the field: "#123456789" pasted would lose its last digit before the "#" goes */ }} />{long && <small className="tk-long">{t("An order number has up to 9 digits. Please check it.")}</small>}</label>
        <label className="sup-wide"><span>{t("Subject")} *</span><input type="text" name="Subject" maxLength={255} autoComplete="off" placeholder={t("Example: Autofocus stops too early")} required /></label>
        <label className="sup-wide"><span>{t("What happened?")} *</span><textarea name="said" rows="6" maxLength={2900} value={said} onChange={(e) => setSaid(e.target.value)} placeholder={t("What happened, and what have you tried? Include any error message.")} required /></label>
        <Files key={fresh} locked={busy} />
        <label className="tk-half"><span>{t("First name")} *</span><input type="text" name="First Name" maxLength={120} autoComplete="given-name" required /></label>
        <label className="tk-half"><span>{t("Last name")} *</span><input type="text" name="Contact Name" maxLength={120} autoComplete="family-name" required /></label>
        <label><span>{t("Email")} *</span><input type="email" name="Email" maxLength={120} autoComplete="email" required /></label>
        <label><span>{t("Phone")} *</span><input type="tel" name="Phone" maxLength={120} autoComplete="tel" required /></label>
        {SHOP && <div className="sup-wide tk-code">
          <label><span>{t("Verification code")} *</span><input type="text" name="zsWebFormCaptchaWord" autoComplete="off" autoCapitalize="off" spellCheck="false" required /></label>
          <div className="tk-pic">{code?.url ? <img src={code.url} alt={t("Verification code to type")} onError={() => setCode(false)} /> : code === false ? <small>{t("The verification code did not load.")}</small> : null}</div>
          <button type="button" onClick={newCode}><Icon name="refresh" size={16} />{t("Refresh")}</button>
        </div>}
      </div>
      </fieldset>
      <button type="submit" className="btn-primary" disabled={!ready || busy} aria-busy={busy || undefined}>{busy ? t("Sending…") : t("Submit ticket")}</button>
      <p className={`sup-form-msg${state.kind === "bad" ? " sup-bad" : state.kind === "ok" ? " sup-ok" : ""}`} role="status">{slow ? t("Still sending. Large files can take a few minutes.") : state.text}</p>
      {slow && <button type="button" className="tk-stop" onClick={stop}>{t("Stop and edit")}</button>}
      <p className="sup-fine">{t("By submitting, you agree to receive follow-ups from the OneLaser team (human or AI) by email, phone, or text regarding your inquiry.")}</p>
    </form>
  );
}

const FAST = [ // people first: whoever is here has a machine that does not work
  { icon: "phone", title: () => t("Call support"), text: () => t("Talk to our U.S.-based support team."), label: () => PHONE.text, href: PHONE.href },
  { icon: "mail", title: () => t("Email support"), text: () => t("Write to us from your own inbox."), label: () => MAIL.support, href: `mailto:${MAIL.support}` },
  { icon: "help", title: () => t("Guides and fixes"), text: () => t("Setup guides, manuals and common fixes."), label: () => t("Open the Knowledge Center"), to: "/wiki" },
  { icon: "quote", title: () => t("Common questions"), text: () => t("Quick answers about support, buying and financing."), label: () => t("Read the FAQs"), href: "https://www.1laser.com/blogs/knowledge/faq" },
  { icon: "gauge", title: () => t("Laser settings"), text: () => t("Speed and power for each material."), label: () => t("Find your settings"), to: "/pages/laser-cutter-engraving-settings-for-different-materials" },
  { icon: "truck", title: () => t("Orders, shipping and returns"), text: () => t("Ask about an order you placed."), label: () => t("Send us a message"), to: "/pages/contact-us" },
];

export default function Ticket() {
  return (
    <div className="sup sup-contact sup-ticket">
      <section className="sup-hero">
        <div className="container">
          <Crumb here={t("Submit a ticket")} />
          <h1>{t("Submit a support ticket")}</h1>
          <p className="sup-lead">{t("Tell us what’s going on with your machine. Our U.S. support team will take it from there.")}</p>
        </div>
      </section>
      <section className="container sup-contact-grid">
        <TicketForm />
        <div className="sup-more">
          <h2>{t("More ways to get help")}</h2>
          <ul>{FAST.map((m) => (
            <li key={m.icon}>
              <span className="sup-more-ico"><Icon name={m.icon} size={20} /></span>
              <div>
                <h3>{m.title()}</h3>
                <p>{m.text()}</p>
                <Link to={m.to} href={m.href}>{m.label()}{m.to && <Icon name="chevron" size={14} />}</Link>
              </div>
            </li>
          ))}</ul>
        </div>
      </section>
    </div>
  );
}
