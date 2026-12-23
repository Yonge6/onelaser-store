/* The booking app (Appointo) asks its server once and says nothing when an answer is refused, lost or late: on a phone with a weak
   signal the free call's calendar stayed on "Loading…", or gray without a single open day, until the page was opened again (the user,
   12-23: "手机版 这个加载不出来"). This watches over its calendar and its button and asks again, until they are there.
   Checked by scripts/check-booking-load.mjs. */
export const CALENDAR = '<div class="appointo-custom-btn" data-appointo-product-handle="sales-consultation-call" type="embed"></div>';

const ASKED = /appointo\.me\/scripttag\/(product|calendar_availability|next_availabile_timeslot)\b/;
/* How the app's requests ended. Its errors are kept from us (a script of another site) and Safari's list of requests names no status, so the
   page's fetch is watched: handed on untouched, only what comes back is noted. days: the last request for a month was answered; false
   while it is on its way and after it failed. The calendar alone does not tell: the month before brings the first of the next one along,
   which stays open to pick when that month's own answer is refused. */
export function answers(w = window) {
  if (w.__os26Answers) return w.__os26Answers;
  const net = w.__os26Answers = { days: true, failed: new Set() }, real = w.fetch;
  if (typeof real !== "function") return net;
  let last = 0;
  w.fetch = function (...a) {
    const got = real.apply(this, a), url = String(a[0]?.url ?? a[0]);
    if (ASKED.test(url)) {
      const n = url.includes("/calendar_availability") ? ++last : 0;
      if (n) net.days = false;
      got.then((r) => r.ok, () => false).then((ok) => {
        if (n && n === last) net.days = ok;
        if (!ok) for (const f of net.failed) f();
      });
    }
    return got;
  };
  return net;
}
/** Something of the app's stands there (its calendar, with or without open days). */
export const framed = (el) => !!el.querySelector(":scope > :not(.appointo-custom-btn), .appointo-custom-btn > *");
/** …and the days have come: open days, or the app's own words that this month has none. Days alone say nothing: after a refused answer the
    app takes its cover away and leaves every day gray. stood = they have been there before: a page after the calendar has none, and is fine. */
export const hasDays = (el, stood = false) => framed(el) && globalThis.__os26Answers?.days !== false && !el.querySelector(".vanilla-calendar-loader-overlay--visible")
  && (el.querySelector(".vanilla-calendar-date") ? !!el.querySelector(".vanilla-calendar-date--active, #apt-no-availability") : stood && !el.querySelector('[class*="vanilla-calendar"]'));
/** Asks for the month in view again and leaves the month where it is (the app does that when a time zone is picked). false: it cannot be. */
export function askMonth(el) {
  const zone = el.querySelector("#appointo-timezone-select");
  if (!zone?.value || zone.options.length < 2 || !el.querySelector(".vanilla-calendar-date")) return false;
  zone.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

const WAITS = [8000, 12000, 15000, 20000, 30000, 60000]; // how long an answer may take before it is asked for again
const SOON = [1500, 4000, 8000, 15000, 30000, 60000]; // after a request that failed for certain
const SRC = 'script[src*="appointo_bundle"]';

const LATE = 20000; // the app's script itself: a weak line needs its time, asking for it anew too early would only start it over

/* here(stood): what is waited for has come; stood = it has been there before. ask(again): asks the app for it; again = what stands there half
   drawn goes first. Once it has stood it is the visitor's: a later month that does not come is asked for with month() and never cleared
   by itself, only by the visitor's "Try again" when month() cannot. tell("wait" | "slow" | "ready" | "stuck"): stuck = the calendar stands,
   this month does not come. tries: gives up after so many (a calendar nobody has asked to see). asked: the app has been asked already (drawn ahead of time). alone: the app draws it by itself when
   its script arrives (every page but a machine's, where it looks for that machine instead). Gives { again, look, stop, given }. */
export function keepAsking({ here, ask, month = () => false, tell = () => {}, tries = Infinity, asked = false, alone = true, w = window, d = document }) {
  const there = () => typeof w.onRefreshAppointoWidget === "function", clock = () => w.Date.now();
  let n = 0, since = asked ? clock() : 0, from = clock(), said = "", over = 0, missing = false, stood = false;
  const say = (x) => { if (x !== said) { said = x; tell(x); } };
  const fetchApp = () => {
    const old = d.querySelector(SRC);
    if (!old) return;
    const s = d.createElement("script");
    s.src = old.src; s.async = true;
    old.replaceWith(s);
  };
  const go = (wanted) => {
    since = from = clock(); over = 0;
    if (!there()) return fetchApp();
    if (stood && (month() || !wanted)) return undefined;
    stood = false;
    return ask(true);
  };
  const look = () => {
    const now = clock();
    if (here(stood)) { stood = true; n = over = 0; since = from = now; say("ready"); return; }
    if (n >= tries) return;
    if (!stood && said !== "slow") say("wait");
    if (!there()) {
      missing = true;
      if (now - from < LATE * Math.min(n + 1, 3)) return;
      n += 1; say("slow"); go();
      return;
    }
    if (missing) { missing = false; from = now; since = alone ? now : 0; } // its script has just arrived
    if (!since) { since = from = now; ask(false); return; }
    if (over ? now < over : now - from < WAITS[Math.min(n, WAITS.length - 1)]) return;
    n += 1;
    if (n > 1) say(stood ? "stuck" : "slow"); // the second time in vain: the visitor is told, and it goes on in the background
    go();
  };
  /* a request that failed for certain is asked for again sooner than one without an answer */
  const net = answers(w), failed = () => { if (since && !over && !here(stood)) over = clock() + SOON[Math.min(n, SOON.length - 1)]; };
  net.failed.add(failed);
  const back = () => { if (!here(stood)) { n = 0; go(); } };
  w.addEventListener("online", back);
  const timer = w.setInterval(look, 400);
  look();
  return {
    look,
    given: () => n >= tries,
    again: () => { n = 0; say(stood ? "ready" : "wait"); go(true); },
    stop: () => { w.clearInterval(timer); net.failed.delete(failed); w.removeEventListener("online", back); },
  };
}
