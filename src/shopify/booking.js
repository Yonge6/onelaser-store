/* The booking app (Appointo) asks its server once and says nothing when an answer is refused, lost or late: on a phone with a weak
   signal the free call's calendar stayed on "Loading…", or gray without a single open day, until the page was opened again (the user,
   12-23: "手机版 这个加载不出来"). This watches over its calendar and its button and asks again, until they are there.
   Checked by scripts/check-booking-load.mjs. */
export const CALENDAR = '<div class="appointo-custom-btn" data-appointo-product-handle="sales-consultation-call" type="embed"></div>';

/** Something of the app's stands there (its calendar, with or without open days). */
export const framed = (el) => !!el.querySelector(":scope > :not(.appointo-custom-btn), .appointo-custom-btn > *");
/** …and the days have come: the app keeps a cover over them until its server has said which are open. */
export const hasDays = (el) => framed(el) && !el.querySelector(".vanilla-calendar-loader-overlay--visible") && (!!el.querySelector(".vanilla-calendar-date") || !el.querySelector('[class*="vanilla-calendar"]'));

const WAITS = [8000, 12000, 15000, 20000, 30000, 60000]; // how long an answer may take before it is asked for again
const SOON = [1500, 4000, 8000, 15000, 30000, 60000]; // after a request that failed for certain
const ASKED = /appointo\.me\/scripttag\/(product|calendar_availability)\b/;
const SRC = 'script[src*="appointo_bundle"]';

const LATE = 20000; // the app's script itself: a weak line needs its time, asking for it anew too early would only start it over

/* here(): what is waited for has come. ask(again): asks the app for it; again = what stands there half drawn goes first.
   tell("wait" | "slow" | "ready"). asked: the app has been asked already (drawn ahead of time). alone: the app draws it by itself when
   its script arrives (every page but a machine's, where it looks for that machine instead). Gives { again, look, stop }. */
export function keepAsking({ here, ask, tell = () => {}, asked = false, alone = true, w = window, d = document }) {
  const there = () => typeof w.onRefreshAppointoWidget === "function", clock = () => w.Date.now();
  let n = 0, since = asked ? clock() : 0, from = clock(), said = "", over = 0, missing = false;
  const say = (x) => { if (x !== said) { said = x; tell(x); } };
  const fetchApp = () => {
    const old = d.querySelector(SRC);
    if (!old) return;
    const s = d.createElement("script");
    s.src = old.src; s.async = true;
    old.replaceWith(s);
  };
  const go = () => { since = from = clock(); over = 0; if (there()) ask(true); else fetchApp(); };
  const look = () => {
    const now = clock();
    if (here()) { n = over = 0; since = from = now; say("ready"); return; }
    if (said !== "slow") say("wait");
    if (!there()) {
      missing = true;
      if (now - from < LATE) return;
      n += 1; say("slow"); go();
      return;
    }
    if (missing) { missing = false; from = now; since = alone ? now : 0; } // its script has just arrived
    if (!since) { since = from = now; ask(false); return; }
    if (over ? now < over : now - from < WAITS[Math.min(n, WAITS.length - 1)]) return;
    n += 1;
    if (n > 1) say("slow"); // the second time in vain: the visitor is told, and it goes on in the background
    go();
  };
  /* Its errors are kept from us (a script of another site), but the browser's list of requests says how each of them ended. An answer that
     did come is followed by its days at once, so here() is what counts, and a browser that tells no status does no harm. */
  let list = null;
  try {
    list = new w.PerformanceObserver((l) => {
      if (since && !over && !here() && l.getEntries().some((x) => ASKED.test(x.name) && (x.responseStatus === 0 || x.responseStatus >= 400))) over = clock() + SOON[Math.min(n, SOON.length - 1)];
    });
    list.observe({ type: "resource" });
  } catch { /* an older browser: the waiting times do */ }
  const back = () => { if (!here()) { n = 0; go(); } };
  w.addEventListener("online", back);
  const timer = w.setInterval(look, 400);
  look();
  return {
    look,
    again: () => { n = 0; say("wait"); go(); },
    stop: () => { w.clearInterval(timer); list?.disconnect(); w.removeEventListener("online", back); },
  };
}
