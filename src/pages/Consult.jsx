import { useEffect, useMemo, useRef, useState } from "react";
import { t, tf, localeTag } from "../i18n.js";
import { img, useHeld } from "../lib.js";
import { Icon, Link } from "../components/ui.jsx";
import { ReviewsDialog, TrustDialog } from "./Home.jsx";
import { contact, homeReviews, trustpilot } from "../data/site.js";
import { SHOP, drawBookingCalendar, keepPart, takePart } from "../shopify/shop.js";
import { askMonth, CALENDAR, CALL, framed, hasDays, isLive, keepAsking } from "../shopify/booking.js";

/* Free sales consultation, redesigned from 1laser.com/pages/sales-consultation.
   Content, team and opening hours are the live page's: a 30-minute phone call, Monday to Friday,
   10:00–11:30 AM and 2:00–4:30 PM Pacific time, in 30-minute slots.
   The store books through Appointo (StoreBooking: its own calendar, same booking product as the live page);
   the design preview has a draft form that sends nothing (DraftBooking). */

const CDN = "https://www.1laser.com/cdn/shop/files/";
const TEAM = [
  ["Sean Sullivan", "OneLaser Team", "A member of the OneLaser team. Bring your questions about machines, setup and purchasing to your consultation.", "onelaser-team-gray-redhair-2026.png"],
  ["Murphy Limon", "Sales Manager", "An experienced sales manager who helps you compare options and choose the machine that best fits your current needs.", "onelaser-team-gray-cap-2026.png"],
  ["Sakura Huang", "Customer Support", "An experienced customer service specialist for laser engraving machines.", "onelaser-team-gray-longhair-2026.png"],
];
const FOR = [
  ["search", "Just starting your research."],
  ["compare", "Comparing OneLaser with another brand."],
  ["up", "Upgrading from a hobby machine."],
  ["shop", "Buying for a business and need steady output."],
  ["school", "Choosing a laser for a school or makerspace."],
  ["quote", "Ready to buy and want a quote."],
];
const STEPS = [
  ["Tell us what you want to make", "Share your materials, production goals, available space and budget."],
  ["Find the right setup", "Talk through suitable machines, configurations and accessories with our team."],
  ["Know your next steps", "Discuss pricing, setup needs and what to consider before making a decision."],
];
const ZONES = [
  ["America/Los_Angeles", "Pacific Time"],
  ["America/Denver", "Mountain Time"],
  ["America/Phoenix", "Arizona"],
  ["America/Chicago", "Central Time"],
  ["America/New_York", "Eastern Time"],
  ["America/Anchorage", "Alaska"],
  ["Pacific/Honolulu", "Hawaii"],
  ["America/Toronto", "Toronto"],
  ["Europe/London", "London"],
  ["Europe/Berlin", "Central Europe"],
  ["Australia/Sydney", "Sydney"],
];
const HQ = "America/Los_Angeles";
const SLOTS = ["10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"]; // Pacific
const DAYS_AHEAD = 15; // business days offered
// Form after the thunderlaserusa.com consultation form, with the OneLaser line-up and price bands.
const MACHINES = [["XRF", "Desktop · 38W RF"], ["Cobra Series", "Glass CO₂ · 8 / 10 / 14"], ["Hydra Gen2", "RF + CO₂ · 7 / 9 / 13 / 16"], ["VertiGo", "Vertical · round items"], ["Need help deciding", ""]];
const TIMELINE = ["I'm ready to buy", "Within the next 1–3 months", "Just exploring for now"];
const BUDGETS = ["Under $5,000", "$5,000 to $10,000", "$10,000 to $15,000", "No set budget, I want the best fit"];
const CODES = [["+1", "US"], ["+1", "CA"], ["+44", "UK"], ["+61", "AU"], ["+49", "DE"], ["+33", "FR"], ["+34", "ES"], ["+81", "JP"], ["+86", "CN"]];

/** Minutes a time zone is ahead of UTC at a given instant. */
const offset = (tz, at) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(at.getTime() / 60000) * 60000) / 60000;
};
/** The instant of a wall-clock time (y, m, d, "hh:mm") in the HQ time zone. */
const hqInstant = ([y, m, d], hm) => {
  const [h, min] = hm.split(":").map(Number);
  const guess = Date.UTC(y, m, d, h, min);
  return new Date(guess - offset(HQ, new Date(guess)) * 60000);
};
/** Next business days in HQ time, as [y, m, d]. */
function businessDays() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: HQ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const out = [];
  for (let i = 0; out.length < DAYS_AHEAD; i++) {
    const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + i));
    const wd = d.getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const ymd = [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()];
    if (SLOTS.some((s) => hqInstant(ymd, s) > new Date(Date.now() + 60 * 60000))) out.push(ymd); // need an hour's notice
  }
  return out;
}
const guessZone = () => {
  try {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return ZONES.some(([id]) => id === z) ? z : z || HQ;
  } catch {
    return HQ;
  }
};
// Dates and times shown to people follow the page language; fmtEn is for parsing (offsets, day numbers) only.
const fmt = (at, tz, opts) => new Intl.DateTimeFormat(localeTag(), { timeZone: tz, ...opts }).format(at);
const fmtEn = (at, tz, opts) => new Intl.DateTimeFormat("en-US", { timeZone: tz, ...opts }).format(at);
const zoneLabel = (tz) => {
  const known = ZONES.find(([id]) => id === tz);
  const gmt = fmtEn(new Date(), tz, { timeZoneName: "shortOffset" }).split(" ").pop();
  return `${known ? t(known[1]) : tz.replace(/_/g, " ").split("/").pop()} (${gmt})`;
};

/* The booking in progress (time, step, form fields) survives closing the popup or leaving the page during the visit. */
const draft = { fields: {} };
// a remembered time must still be bookable (at least an hour away); otherwise the visitor picks again, keeping the form
const stillOpen = (at) => at && at > new Date(Date.now() + 60 * 60000);
if (typeof window !== "undefined") window.addEventListener("focus", () => { if (draft.slot && !stillOpen(draft.slot) && draft.step !== "done") { draft.slot = null; draft.step = "time"; } });
function DraftBooking() {
  const days = useMemo(businessDays, []);
  const [zone, setZone] = useState(() => draft.zone || guessZone());
  const [day, setDay] = useState(draft.day || 0);
  const fresh = draft.step === "done" || stillOpen(draft.slot);
  const [slot, setSlot] = useState(fresh ? draft.slot || null : null);
  const [step, setStep] = useState(fresh ? draft.step || "time" : "time"); // time → details → done
  const [err, setErr] = useState({});
  const [machines, setMachines] = useState(draft.machines || []);
  useEffect(() => { Object.assign(draft, { zone, day, slot, step, machines }); }, [zone, day, slot, step, machines]);
  const formRef = useRef(null);
  // put back what was typed before (uncontrolled fields)
  useEffect(() => {
    const form = formRef.current;
    if (step !== "details" || !form) return;
    Object.entries(draft.fields).forEach(([k, v]) => {
      const el = form.elements[k];
      if (!el) return;
      if (el.type === "checkbox") el.checked = v;
      else el.value = v; // inputs, selects, and radio groups (RadioNodeList.value)
    });
  }, [step]);
  const keep = (e) => {
    const form = e.currentTarget;
    [...form.elements].forEach((el) => { if (!el.name) return; if (el.type === "checkbox") draft.fields[el.name] = el.checked; else if (el.type === "radio") { if (el.checked) draft.fields[el.name] = el.value; } else draft.fields[el.name] = el.value; });
  };
  const stripRef = useRef(null);
  const soon = useMemo(() => {
    const out = [];
    // the first open time on each of the next three days, so the shortcut also offers a choice of day
    days.forEach((ymd, n) => { const at = SLOTS.map((h) => hqInstant(ymd, h)).find((x) => x > new Date(Date.now() + 60 * 60000)); if (at) out.push([n, at]); });
    return out.slice(0, 3);
  }, [days]);
  const pickSoon = (n, at) => { setDay(n); setSlot(at); setStep("details"); };
  const calendarFile = () => {
    const z = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//OneLaser//Consultation//EN", "BEGIN:VEVENT", `UID:${slot.getTime()}@1laser.com`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(slot)}`, `DTEND:${z(new Date(slot.getTime() + 30 * 60000))}`, "SUMMARY:OneLaser free consultation call", "DESCRIPTION:A OneLaser expert calls you on the number you gave. Questions: sales@1laser.com", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    return URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  };
  const zones = ZONES.some(([id]) => id === zone) ? ZONES : [[zone, zone.replace(/_/g, " ")], ...ZONES];
  const slots = SLOTS.map((s) => hqInstant(days[day], s)).filter((at) => at > new Date(Date.now() + 60 * 60000));
  const dayLabel = (ymd) => new Date(Date.UTC(...ymd, 12));
  const when = slot && `${fmt(slot, zone, { weekday: "long", month: "long", day: "numeric" })} · ${fmt(slot, zone, { hour: "numeric", minute: "2-digit" })}`;

  const pickDay = (n) => { setDay(n); setSlot(null); };
  const scrollDays = (dir) => stripRef.current?.scrollBy({ left: dir * stripRef.current.clientWidth * 0.8, behavior: "smooth" });
  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const bad = {};
    if (!String(f.get("first") || "").trim()) bad.first = true;
    if (!String(f.get("last") || "").trim()) bad.last = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.get("email") || ""))) bad.email = true;
    if (String(f.get("phone") || "").replace(/\D/g, "").length < 7) bad.phone = true;
    setErr(bad);
    if (Object.keys(bad).length) {
      e.currentTarget.querySelector(".bad input, .bad button, .bad")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setStep("done");
    document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="cs-book" id="book">
      <div className="cs-book-head">
        <span className="cs-live"><i />{t("Live availability")}</span>
        <h2>{t("Talk with a OneLaser expert")}</h2>
        <p className="cs-meta"><span><Icon name="clock" size={16} />{t("30 minutes")}</span><span><Icon name="phone" size={16} />{t("Phone call")}</span><span><Icon name="check" size={16} />{t("Free")}</span></p>
        <ol className="cs-progress" aria-label={t("Booking steps")}>
          <li className={step === "time" ? "now" : "done"}><i>{step === "time" ? 1 : <Icon name="check" size={12} />}</i>{t("Pick a time")}</li>
          <li className={step === "details" ? "now" : step === "done" ? "done" : ""}><i>{step === "done" ? <Icon name="check" size={12} /> : 2}</i>{t("Your details")}</li>
        </ol>
      </div>

      {step === "time" && (
        <div className="cs-book-body">
          {soon.length > 0 && (
            <div className="cs-soon">
              <p>{t("Soonest open times")}</p>
              <div>
                {soon.map(([n, at]) => (
                  <button key={at.getTime()} type="button" onClick={() => pickSoon(n, at)}>
                    <small>{fmt(at, zone, { weekday: "short" })} {fmt(at, zone, { month: "short", day: "numeric" })}</small>
                    <b>{fmt(at, zone, { hour: "numeric", minute: "2-digit" })}</b>
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="cs-zone">
            <Icon name="globe" size={16} />
            <select value={zone} onChange={(e) => { setZone(e.target.value); setSlot(null); }} aria-label={t("Your timezone")}>
              {zones.map(([id]) => <option key={id} value={id}>{zoneLabel(id)}</option>)}
            </select>
            <Icon name="chevron" size={14} />
          </label>
          <div className="cs-days-head">
            <b>{fmt(dayLabel(days[day]), "UTC", { month: "long", year: "numeric" })}</b>
            <span>
              <button type="button" aria-label={t("Earlier dates")} onClick={() => scrollDays(-1)}><Icon name="chevron" size={16} /></button>
              <button type="button" aria-label={t("Later dates")} onClick={() => scrollDays(1)}><Icon name="chevron" size={16} /></button>
            </span>
          </div>
          <div className="cs-days" ref={stripRef} role="listbox" aria-label={t("Pick a day")}>
            {days.map((ymd, n) => {
              const d = dayLabel(ymd);
              return (
                <button key={ymd.join("-")} type="button" role="option" aria-selected={n === day} className={n === day ? "on" : ""} onClick={() => pickDay(n)}>
                  <small>{fmt(d, "UTC", { weekday: "short" })}</small>
                  <b>{d.getUTCDate()}</b>
                  <small>{fmt(d, "UTC", { month: "short" })}</small>
                </button>
              );
            })}
          </div>
          <p className="cs-slots-head">{t("All times")} <span>· {t("shown in your timezone")}</span></p>
          <div className="cs-slots">
            {slots.map((at) => {
              const on = slot && slot.getTime() === at.getTime();
              const otherDay = fmtEn(at, zone, { day: "numeric" }) !== String(days[day][2]);
              return (
                <button key={at.getTime()} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => setSlot(at)}>
                  {fmt(at, zone, { hour: "numeric", minute: "2-digit" })}
                  {otherDay && <small>{fmt(at, zone, { weekday: "short" })}</small>}
                </button>
              );
            })}
          </div>
          <button type="button" className="cs-next" disabled={!slot} onClick={() => setStep("details")}>
            {slot ? <>{t("Continue")} · {fmt(slot, zone, { hour: "numeric", minute: "2-digit" })}</> : t("Pick a time to continue")}
          </button>
          <p className="cs-alt">{t("Can't find a suitable time?")} <a href={`tel:${contact.tel}`}>{t("Call us")}</a> {t("or")} <a href={`mailto:sales@1laser.com`}>{t("email the team")}</a>.</p>
        </div>
      )}

      {step === "details" && (
        <form ref={formRef} className="cs-book-body cs-form" onSubmit={submit} onInput={keep} onChange={keep} noValidate>
          <button type="button" className="cs-back" onClick={() => setStep("time")}><Icon name="arrow" size={16} />{t("Back to times")}</button>
          <div className="cs-when"><Icon name="calendar" size={18} /><span><b>{when}</b><small>{zoneLabel(zone)}</small></span></div>
          <div className="cs-row">
            <label className={`cs-field${err.first ? " bad" : ""}`}><span>{t("First name")} <i>*</i></span><input name="first" autoComplete="given-name" autoFocus /></label>
            <label className={`cs-field${err.last ? " bad" : ""}`}><span>{t("Last name")} <i>*</i></span><input name="last" autoComplete="family-name" /></label>
          </div>
          <label className={`cs-field${err.email ? " bad" : ""}`}><span>{t("Email")} <i>*</i></span><input name="email" type="email" inputMode="email" autoComplete="email" /></label>
          <div className={`cs-field${err.phone ? " bad" : ""}`}>
            <span>{t("Phone")} <i>*</i> <small>{t("We call you on this number")}</small></span>
            <div className="cs-phone">
              <select name="code" aria-label={t("Country code")} defaultValue="+1 US">{CODES.map(([c, r]) => <option key={c + r} value={`${c} ${r}`}>{r} {c}</option>)}</select>
              <input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" aria-label={t("Phone number")} />
            </div>
          </div>
          <label className="cs-check">
            <input type="checkbox" name="sms" />
            <span><b>{t("Optional: text reminders.")}</b> {t("Text me a reminder about this appointment at the number above. Consent is not a condition of booking or purchase. Message and data rates may apply. Reply STOP to opt out.")}</span>
          </label>
          <p className="cs-optional"><b>{t("Optional")}</b> {t("These help us prepare for your call.")}</p>
          <fieldset className="cs-group">
            <legend>{t("Which machine(s) are you interested in?")} <small>{t("Pick any")}</small></legend>
            <div className="cs-tiles">
              {MACHINES.map(([m, sub]) => {
                const on = machines.includes(m);
                return (
                  <button key={m} type="button" aria-pressed={on} className={on ? "on" : ""} onClick={() => setMachines((x) => (on ? x.filter((y) => y !== m) : [...x, m]))}>
                    <i>{on && <Icon name="check" size={12} />}</i><span><b>{t(m)}</b>{sub && <small>{t(sub)}</small>}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="cs-field"><span>{t("Do you own a laser now? If so, which brand and model?")}</span><input name="current" placeholder={t("e.g. a 10W diode, or none yet")} /></label>
          <fieldset className="cs-group">
            <legend>{t("When do you plan to get started?")}</legend>
            <div className="cs-radios">{TIMELINE.map((x) => <label key={x}><input type="radio" name="timeline" value={x} /><span>{t(x)}</span></label>)}</div>
          </fieldset>
          <fieldset className="cs-group">
            <legend>{t("What is your budget?")}</legend>
            <div className="cs-radios two">{BUDGETS.map((x) => <label key={x}><input type="radio" name="budget" value={x} /><span>{t(x)}</span></label>)}</div>
          </fieldset>
          <label className="cs-field"><span>{t("Anything we should know?")}</span><textarea name="note" rows={2} placeholder={t("What you want to make, materials, space…")} /></label>
          {Object.keys(err).length > 0 && <p className="cs-err" role="alert">{t("Please fill in the fields marked *.")}</p>}
          <button type="submit" className="cs-next">{t("Confirm booking")}</button>
          <p className="cs-fine">{t("By submitting, you agree to receive follow-ups from the OneLaser team (human or AI) by email, phone, or text regarding your inquiry.")}</p>
        </form>
      )}

      {step === "done" && (
        <div className="cs-book-body cs-done" role="status">
          <span className="cs-ok"><Icon name="check" size={30} /></span>
          <h3>{t("Thanks — this is a design draft")}</h3>
          <p className="cs-done-when"><Icon name="calendar" size={18} /><span><b>{when}</b><small>{zoneLabel(zone)}</small></span></p>
          <p>{t("Booking is not connected yet, so nothing was sent. On the live site you would get a confirmation email, and a OneLaser expert would call you at this time.")}</p>
          <ol className="cs-after">
            <li><b>{t("Confirmation")}</b><span>{t("An email with your booking details.")}</span></li>
            <li><b>{t("We call you")}</b><span>{t("A OneLaser expert calls the number you gave, at your time.")}</span></li>
            <li><b>{t("Bring your ideas")}</b><span>{t("Materials, sizes, space and budget help us point you to the right machine.")}</span></li>
          </ol>
          <a className="cs-next" href={slot ? calendarFile() : undefined} download="onelaser-consultation.ics"><Icon name="calendar" size={18} />{t("Add to my calendar")}</a>
          <button type="button" className="cs-link" onClick={() => { draft.fields = {}; setStep("time"); setSlot(null); }}>{t("Pick another time")}</button>
        </div>
      )}
    </div>
  );
}

/* Appointo draws its calendar into this element (the app's script is on every page of the store); told to look again
   whenever the card appears, as in the booking popup. Product and wording below are the live booking page's. */
/* Where the visitor is in the booking calendar, read from the app's own markup: 1 pick a day, 2 pick a time (3 once a
   time is picked and "Next" is waiting), 4 the details form. The app picks the first open day by itself, so step 1 is
   usually done on arrival and the hint starts on the times; the picked day keeps a ring to show it can be changed. The step bar follows it and the calendar gets a matching
   hint (data-hint on .cs-appt, animated in shop.css): the open days ripple, the times slide in, "Next" pulses. */
function bookingStep(el) {
  const form = el.querySelector("#appointo-body-custom");
  if (form && getComputedStyle(form).display !== "none") return 4;
  if (el.querySelector(".appointo-slot-selected")) return 3;
  return el.querySelector(".vanilla-calendar-date--selected") && el.querySelector(".appointo-slot") ? 2 : 1;
}
const HINT = { 1: "day", 2: "time", 3: "next", 4: "details" };
function StoreBooking() {
  const host = useRef(null);
  const [load, setLoad] = useState("wait"); // "wait", "slow" (asked twice in vain, still asking), "ready", "stuck" (it stands, but the month picked does not come)
  const ready = load === "ready" || load === "stuck";
  const keeper = useRef(null);
  const [step, setStep] = useState(1);
  useEffect(() => {
    const el = host.current;
    if (!el || !ready) return undefined;
    const read = () => setStep(bookingStep(el));
    const onClick = (e) => {
      if (e.isTrusted && e.target.closest?.(".vanilla-calendar-date--active")) {
        // phones: the times are under the calendar, so they are brought into view once the day is picked
        if (window.matchMedia?.("(max-width: 860px)").matches) setTimeout(() => {
          const times = el.querySelector(".appointo-calendar-time-header");
          if (times && times.getBoundingClientRect().top > window.innerHeight * 0.6) times.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 250);
      }
      setTimeout(read, 60);
    };
    el.addEventListener("click", onClick);
    const watch = new MutationObserver(read);
    watch.observe(el, { subtree: true, attributes: true, attributeFilter: ["class", "style"], childList: true });
    read();
    return () => { el.removeEventListener("click", onClick); watch.disconnect(); };
  }, [ready]);
  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    // Appointo replaces this placeholder with its calendar, so it lives in an element React never redraws.
    // A calendar drawn before is moved in as it is, so a time picked and details typed there stay: the one drawn ahead of
    // time on the booking page, or the one of a booking popup that was closed (by a tap outside it, say) and opened again.
    const kept = takePart("booking"), pre = isLive(CALL) ? kept : null; // on the training's page the app may have gone over to the training meanwhile: then a new one
    if (kept && !pre) kept.os26Keeper?.stop();
    if (pre) el.append(...pre.childNodes);
    else el.innerHTML = CALENDAR;
    const before = !!pre?.dataset.os26Stood || !!pre?.os26Keeper?.stood(); // its days have been there: from then on it is the visitor's
    pre?.os26Keeper?.stop();
    /* Closing the card (the popup) keeps its calendar, still alive, for the next time a booking card opens on this page. */
    const keepIt = () => { const held = document.createElement("div"); held.dataset.os26Asked = "1"; if (keeper.current?.stood()) held.dataset.os26Stood = "1"; held.append(...el.childNodes); keepPart("booking", held); };
    /* Asked for by the page itself (the booking page's own calendar: the app draws it as it arrives) or ahead of time (entry.jsx)?
       Then not a second time now: it would only be fetched and drawn twice. */
    const alone = !/\/products\//.test(window.location.pathname);
    const asked = !!pre && !pre.os26Keeper?.given() && (framed(el) || !!pre.dataset.os26Asked || (pre.dataset.os26Keep === "booking" && alone));
    const ask = (again) => { if (again || !el.firstChild) el.innerHTML = CALENDAR; drawBookingCalendar(); }; // also on a machine page (src/shopify/shop.js)
    const keep = keeper.current = keepAsking({ here: (stood) => hasDays(el, stood), ask, month: () => askMonth(el), tell: setLoad, asked, alone, stood: before });
    const seen = new MutationObserver(keep.look);
    seen.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    return () => { seen.disconnect(); keep.stop(); keepIt(); };
  }, []);
  return (
    <div className="cs-book cs-book-shop" id="book">
      <div className="cs-book-head">
        <span className="cs-live"><i />{t("Live availability")}</span>
        <h2>{t("Talk with a OneLaser expert")}</h2>
        <p className="cs-meta"><span><Icon name="clock" size={16} />{t("30 minutes")}</span><span><Icon name="phone" size={16} />{t("Phone call")}</span><span><Icon name="check" size={16} />{t("Free")}</span></p>
      </div>
      <div className="cs-book-body">
        {!ready && <div className="cs-appt-wait" role="status">
          <p>{t(load === "slow" ? "That did not load. Check your connection and try again." : "Loading available dates and times…")}</p>
          {load === "slow" && <button type="button" onClick={() => keeper.current?.again()}>{t("Try again")}</button>}
        </div>}
        {load === "stuck" && <div className="cs-appt-wait" role="status"><p>{t("That did not load. Check your connection and try again.")}</p><button type="button" onClick={() => keeper.current?.again()}>{t("Try again")}</button></div>}
        {!ready && <CalendarGhost />}
        {ready && (
          <ol className="cs-bsteps" aria-label={t("Booking steps")}>
            {["Pick a day", "Pick a time", "Your details"].map((x, n) => {
              const at = step === 4 ? 3 : step >= 2 ? 2 : 1; // steps 2 and 3 are both "Pick a time" in the bar
              const state = n + 1 < at ? "done" : n + 1 === at ? "on" : undefined;
              return <li key={x} className={state} aria-current={state === "on" ? "step" : undefined}><i>{state === "done" ? <Icon name="check" size={14} /> : n + 1}</i><span>{t(x)}</span></li>;
            })}
          </ol>
        )}
        <div ref={host} className="cs-appt" data-hint={ready ? HINT[step] : undefined} />
        <p className="cs-appt-note">{t("Times are shown in your timezone.")} {t("By submitting, you agree to receive follow-ups from the OneLaser team (human or AI) by email, phone, or text regarding your inquiry.")}</p>
        <p className="cs-appt-help">{t("Calendar not loading, or can't find a suitable time? Call us at")} <a href={`tel:${contact.tel}`}>{contact.phone}</a></p>
      </div>
    </div>
  );
}
/** The calendar's shape in moving gray while its days are on their way (the same light as on waiting pictures, waiting.css). */
const CalendarGhost = () => <div className="cs-ghost" aria-hidden="true"><b />{Array.from({ length: 35 }, (_, i) => <i key={i} />)}<b /></div>;
/** The booking card: the store's own calendar inside the theme, the draft form in the design preview. */
export function Booking() {
  return SHOP ? <StoreBooking /> : <DraftBooking />;
}

const FOR_ICONS = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
  compare: <><path d="M4 7h11M11 3l4 4-4 4M20 17H9M13 13l-4 4 4 4" /></>,
  up: <><path d="M12 19V5M6 11l6-6 6 6" /></>,
  shop: <><path d="M4 9.5 5.5 4h13L20 9.5M4 9.5h16v10.5H4zM9.5 20v-5h5v5" /></>,
  school: <><path d="m2.5 9 9.5-5 9.5 5-9.5 5zM6.5 11v5c1.5 1.6 3.4 2.5 5.5 2.5s4-.9 5.5-2.5v-5" /></>,
  quote: <><path d="M6 3.5h9l3 3v14H6zM9 10h6M9 14h6M9 18h3" /></>,
};

// Real Trustpilot reviews (site.js, read 2026-11-18) about talking to the OneLaser team; Murphy and Sean are on this page.
// Quoted word for word, cut only where "…" shows.
// A review that is no longer in the data is skipped, so a data refresh can never break the page.
const tp = (name) => trustpilot.items.find((r) => r.name === name);
/* The quotes that take turns under the promises: about talking to the team before buying and getting help after,
   none of them the reviews quoted further down (CALLED). Word for word; Jason Olsen's is his first two sentences. */
const QUOTES = [
  [tp("Josia Timothy")],
  [tp("Jason Olsen"), "Everything from sales (Lex answered all of my questions over the phone before I purchased) to technical support! Tech support is not only here in America but the team is dedicated and passionate and it shows!"],
  [tp("Edoardo DEPINE Poffo")],
  [tp("Evan Neal")],
].filter(([r]) => r && r.rating === 5).map(([r, text]) => ({ name: r.name, text: text || r.text }));
/** The quotes take turns every 6 s (held while the pointer or focus is on them, and not at all with reduced motion);
    the dots pick one. All of them sit in the same place, so the box is as tall as the longest and never jumps. */
function QuoteTurns() {
  const [i, setI] = useState(0);
  const [hold, holding] = useHeld();
  const touch = useRef(null); // phones: swipe left / right for the next / previous review
  useEffect(() => {
    if (hold || QUOTES.length < 2 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setTimeout(() => setI((n) => (n + 1) % QUOTES.length), 6000);
    return () => clearTimeout(id);
  }, [i, hold]);
  if (!QUOTES.length) return null;
  return (
    <blockquote className="cs-quote" {...holding}
      onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
      onTouchEnd={(e) => {
        const s = touch.current; touch.current = null;
        if (!s) return;
        const dx = e.changedTouches[0].clientX - s[0], dy = e.changedTouches[0].clientY - s[1];
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) setI((n) => (n + (dx < 0 ? 1 : QUOTES.length - 1)) % QUOTES.length);
      }}>
      <div className="cs-quote-stack">
        {QUOTES.map((q, n) => (
          <div key={q.name} className={n === i ? "on" : undefined} aria-hidden={n !== i}>
            <p>“{q.text}”</p>
            <footer><span className="cs-stars" aria-label={t("5 out of 5 stars")}>★★★★★</span><b>{q.name}</b><small>Trustpilot</small></footer>
          </div>
        ))}
      </div>
      {QUOTES.length > 1 && (
        <div className="cs-quote-dots" role="tablist" aria-label={t("Customer reviews")}>
          {QUOTES.map((q, n) => <button key={q.name} type="button" role="tab" aria-selected={n === i} aria-label={`${n + 1} / ${QUOTES.length}`} className={n === i ? "on" : undefined} onClick={() => setI(n)} />)}
        </div>
      )}
    </blockquote>
  );
}
const CALLED = [
  [tp("Heather"), "One Laser has been nothing short of spectacular with any questions or concerns I have. They are top notch and always make me feel important. … Thank you One Laser and Murphy (you are amazing!)."],
  [tp("Mark Lee"), "First class experience. Not sure what you are paying Murphy, but he deserves a raise!"],
  [tp("Greg Nelson"), "I was very pleased when I had a tech call with you guys. The tech “ Sean “ was very helpful … He was very knowledgeable, helpful and patient with me as I am a newbie."],
].filter(([r]) => r);
const FAQ = [
  ["Is the call really free?", "Yes. It is a free 30-minute phone call with the OneLaser team, with no obligation to buy."],
  ["Do I need to know which machine I want?", "No. A rough idea of what you want to make is enough."],
  ["What should I have ready?", "An idea of what you want to make: your materials, the size of your pieces, your space and your budget. A rough idea is fine."],
  ["Can I get a quote on the call?", "Yes. If you are ready to purchase, we can go through pricing, configurations and accessories, and discuss a quote."],
  ["What if none of the times work?", "Call us or email sales@1laser.com and we will find a time that suits you."],
];

/** One fact in the dark proof strip; opens its explainer dialog. Defined outside Consult so it is not rebuilt on every render. */
function Fact({ kind, onOpen, children }) {
  return <li><button type="button" onClick={() => onOpen(kind)} aria-haspopup="dialog">{children}<i className="cs-proof-more" aria-hidden="true"><Icon name="plus" size={14} /></i></button></li>;
}

export default function Consult() {
  // the store's page has its own title (the theme prints it)
  useEffect(() => { if (SHOP) return undefined; document.title = "Free Sales Consultation | OneLaser"; return () => { document.title = "OneLaser Store — Redesign Draft"; }; }, []);
  const [bookInView, setBookInView] = useState(true);
  useEffect(() => {
    const check = () => {
      const r = document.getElementById("book")?.getBoundingClientRect();
      setBookInView(!!r && r.top < window.innerHeight * 0.85 && r.bottom > 120);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { window.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, []);
  const toBook = () => document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const [dlg, setDlg] = useState(null); // proof-strip dialogs: reviews, call, warranty, support (same dialogs as the home page)
  const [tpOpen, setTpOpen] = useState(false);
  // "Pick a time" in the call dialog: once the dialog has closed (and its focus trap has handed focus back),
  // scroll to the booking card and focus the first thing to do there. Runs as an effect, so nothing is left
  // pending if the visitor leaves the page.
  const [toBooking, setToBooking] = useState(false);
  useEffect(() => {
    if (!toBooking || dlg) return;
    setToBooking(false);
    const book = document.getElementById("book");
    book?.scrollIntoView({ behavior: "smooth", block: "start" });
    (book?.querySelector(".cs-soon button, .cs-days button") || book?.querySelector("input[name=first]") || book?.querySelector(".cs-next"))?.focus({ preventScroll: true });
  }, [toBooking, dlg]);
  return (
    <div className="cs">
      <section className="cs-hero">
        <div className="cs-wrap cs-hero-grid">
          <div className="cs-intro">
            <p className="cs-kicker">{t("Free 30-minute phone call")}</p>
            <h1>{t("Not sure which laser is right for you?")}</h1>
            <p className="cs-sub">{t("Tell us what you want to make. We'll help you pick the right machine.")}</p>
            <ul className="cs-ticks">
              {["Help matching a machine to your materials, space and budget.", "Plain answers on pricing, setup and accessories.", "No pressure to buy."].map((x) => <li key={x}><Icon name="check" size={18} />{t(x)}</li>)}
            </ul>
            <QuoteTurns />
            <figure className="cs-team-shot">
              <img src={img(`${CDN}onelaser-team-gray-group-2026.png`, 1000)} alt={t("The OneLaser team")} />
              <figcaption>
                <b>{t("You may speak with one of them")}</b>
                <ul className="cs-who">
                  {TEAM.map(([n, role, , f]) => <li key={n}><img src={img(`${CDN}${f}`, 120)} alt="" /><span><b>{n}</b><small>{t(role)}</small></span></li>)}
                </ul>
              </figcaption>
            </figure>
          </div>
          <Booking />
        </div>
      </section>

      <section className="cs-proof" aria-label={t("Why OneLaser")}>
        <ul className="cs-wrap">
          <Fact onOpen={setDlg} kind="reviews"><b>{homeReviews.average}<em>★</em></b><span>{tf("Average from {n} owner reviews", { n: homeReviews.count })}</span></Fact>
          <Fact onOpen={setDlg} kind="call"><b>{t("30 min")}</b><span>{t("Free, no obligation")}</span></Fact>
          <Fact onOpen={setDlg} kind="warranty"><b>3-2-1</b><span>{t("Year warranty on X Series and Hydra")}</span></Fact>
          <Fact onOpen={setDlg} kind="support"><b>{t("U.S.")}</b><span>{t("Support from laser engineers")}</span></Fact>
        </ul>
      </section>

      <section className="cs-sec">
        <div className="cs-wrap">
          <div className="cs-for-wrap">
            <div>
              <p className="cs-kicker">{t("Who it's for")}</p>
              <h2 className="cs-h2">{t("Is this call for you?")}</h2>
              <p className="cs-lede">{t("Sound familiar? Pick a time that works for you.")}</p>
              <button type="button" className="cs-next" onClick={toBook}><Icon name="calendar" size={18} />{t("Pick a time")}</button>
            </div>
            <ul className="cs-for">
              {FOR.map(([k, x]) => <li key={k}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{FOR_ICONS[k]}</svg><p>{t(x)}</p></li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="cs-sec soft">
        <div className="cs-wrap">
          <p className="cs-kicker">{t("Here's how it works")}</p>
          <h2 className="cs-h2">{t("What happens on the call.")}</h2>
          <p className="cs-lede">{t("Bring your questions or an idea. We'll help you work through the details.")}</p>
          <ol className="cs-steps">
            {STEPS.map(([h, p], n) => <li key={h}><span>{String(n + 1).padStart(2, "0")}</span><h3>{t(h)}</h3><p>{t(p)}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="cs-sec soft">
        <div className="cs-wrap">
          <p className="cs-kicker">{t("From OneLaser customers")}</p>
          <div className="cs-rev-head">
            <h2 className="cs-h2">{t("What customers say about our team.")}</h2>
            <p><Link href={trustpilot.url}>{t("See all reviews on Trustpilot")} ›</Link></p>
          </div>
          <ul className="cs-revs">
            {CALLED.map(([r, text]) => (
              <li key={r.name}>
                <span className="cs-stars" aria-label={t("5 out of 5 stars")}>★★★★★</span>
                <p>“{text}”</p>
                <footer><b>{r.name}</b><small>Trustpilot · {r.date}</small></footer>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="cs-sec">
        <div className="cs-wrap cs-faq">
          <div>
            <p className="cs-kicker">{t("Before you book")}</p>
            <h2 className="cs-h2">{t("Quick answers.")}</h2>
            <button type="button" className="cs-next" onClick={toBook}><Icon name="calendar" size={18} />{t("Pick a time")}</button>
          </div>
          <div>
            {FAQ.map(([q, a], n) => (
              <details key={q} open={n === 0}>
                <summary>{t(q)}<Icon name="plus" size={18} /></summary>
                <p>{t(a)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="cs-sec soft">
        <div className="cs-wrap">
          <p className="cs-kicker">{t("Not ready for a call?")}</p>
          <h2 className="cs-h2">{t("Prefer to write?")}</h2>
          <ul className="cs-ways">
            <li><a href="mailto:sales@1laser.com"><Icon name="mail" size={24} /><h3>{t("Email our team")}</h3><p>{t("Tell us about your projects, materials and machine questions. Contact our sales team by email.")}</p><span>sales@1laser.com<Icon name="arrow" size={16} /></span></a></li>
            <li><Link href="https://www.1laser.com/pages/contact-us"><Icon name="quote" size={24} /><h3>{t("Write to us")}</h3><p>{t("Send your question through our contact form so our team can follow up on your inquiry.")}</p><span>{t("Open the contact form")}<Icon name="arrow" size={16} /></span></Link></li>
            <li><Link href="https://www.1laser.com/pages/knowledge"><Icon name="search" size={24} /><h3>{t("Browse helpful answers")}</h3><p>{t("Find answers about choosing a machine, purchasing, financing and product support.")}</p><span>{t("Explore OneLaser FAQs")}<Icon name="arrow" size={16} /></span></Link></li>
          </ul>
        </div>
      </section>

      <section className="cs-fin">
        <div className="cs-wrap">
          <div>
            <p className="cs-kicker">{t("Financing")}</p>
            <h2>{t("Want to pay over time?")}</h2>
            <p>{t("Ask about current financing options on the call.")}</p>
          </div>
          <div className="cs-fin-btns">
            <button type="button" className="cs-next" onClick={toBook}><Icon name="calendar" size={18} />{t("Book my free call")}</button>
            <Link to="/pages/financing" className="cs-next ghost">{t("See financing options")}</Link>
          </div>
        </div>
      </section>

      {dlg && <TrustDialog kind={dlg} onClose={() => setDlg(null)} onTrustpilot={() => { setDlg(null); setTpOpen(true); }} onBook={() => { setDlg(null); setToBooking(true); }} />}
      {tpOpen && <ReviewsDialog onClose={() => setTpOpen(false)} />}
      <div className={`cs-bar${bookInView ? " off" : ""}`}><button type="button" className="cs-next" onClick={toBook}><Icon name="calendar" size={18} />{t("Book a free 30-minute call")}</button></div>
    </div>
  );
}
