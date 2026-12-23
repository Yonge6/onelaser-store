/* The booking app (Appointo) asks its server once and says nothing when an answer is refused, lost or late: on a phone with a weak
   signal the free call's calendar stayed on "Loading…", or gray without a single open day, until the page was opened again (the user,
   12-23: "手机版 这个加载不出来"). This watches over its calendar and its button and asks again, until they are there.
   Checked by scripts/check-booking-load.mjs. */
export const CALL = "sales-consultation-call";
export const CALENDAR = `<div class="appointo-custom-btn" data-appointo-product-handle="${CALL}" type="embed"></div>`;

const ASKED = /appointo\.me\/scripttag\/(product|calendar_availability|next_availabile_timeslot)\b/;
/* How the app's requests ended. Its errors are kept from us (a script of another site) and Safari's list of requests names no status, so the
   page's fetch is watched: handed on untouched, only what comes back is noted. days: the last request for a month was answered; false
   while it is on its way and after it failed. The calendar alone does not tell: the month before brings the first of the next one along,
   which stays open to pick when that month's own answer is refused.
   Noted for each product by itself (days[handle]): the training's page also opens the free call, and one refused answer is no fault of the
   other's calendar. Which product a request is for the app's own lists tell; "" = they do not, then it counts for every calendar.
   at[handle]: the number of that last request, counted over all of them: of a product's own and one nobody can name, the later one tells. */
const productOf = (url, w, known) => {
  const p = /product_uuid=(\d+)/.exec(url)?.[1], v = /(?:duration_uuid|variant_id)=(\d+)/.exec(url)?.[1], end = (gid) => String(gid ?? "").split("/").pop();
  if (v && known[v]) return known[v];
  const list = Array.isArray(w.appointments) ? w.appointments : [];
  const id = p || (v && end(list.find((x) => end(x?.duration_uuid) === v)?.product_uuid));
  const handle = (id && w.AppointoProductObject?.product_details?.find((x) => end(x?.id) === id)?.handle) || "";
  if (v && handle) known[v] = handle; // the list only holds the product drawn last
  return handle;
};
/** The app looks after one product per page: the one it asked for last. A calendar or button of another product still standing there is dead:
    its days and its next step would be the other product's. true: this one may be used, or the app has asked for none yet. */
export const isLive = (who, net = globalThis.__os26Answers) => !net?.live || net.live === who;
/** Did the last request for a month of this product's calendar end well? */
const monthCame = (who, net = globalThis.__os26Answers) => net?.days[latest(who, net)] !== false;
const latest = (who, net) => ((net?.at?.[""] || 0) > (net?.at?.[who] || 0) || net?.days[who] === undefined ? "" : who);
/** The month asked for as number n has been asked for again, or another one after it: how n ended does not matter any more. */
const newest = (who, net) => Math.max(net.at[who] || 0, net.at[""] || 0);
const passed = (n, who, net) => !!n && n < newest(who, net);
export function answers(w = window) {
  if (w.__os26Answers) return w.__os26Answers;
  const net = w.__os26Answers = { days: {}, at: {}, live: "", failed: new Set() }, real = w.fetch;
  if (typeof real !== "function") return net;
  const known = {};
  let count = 0;
  w.fetch = function (...a) {
    const got = real.apply(this, a), url = String(a[0]?.url ?? a[0]);
    if (ASKED.test(url)) {
      const who = productOf(url, w, known), n = url.includes("/calendar_availability") ? (count += 1) : 0;
      if (who) net.live = who;
      if (n) { net.at[who] = n; net.days[who] = false; }
      got.then((r) => r.ok, () => false).then((ok) => {
        if (n && n === net.at[who]) net.days[who] = ok;
        if (!ok) for (const f of net.failed) f(who, n);
      });
    }
    return got;
  };
  return net;
}
/** Something of the app's stands there (its calendar, with or without open days). */
export const framed = (el) => !!el.querySelector(":scope > :not(.appointo-custom-btn), .appointo-custom-btn > *");
/** …and the days have come: open days, or the app's own words that this month has none. Days alone say nothing: after a refused answer the
    app takes its cover away and leaves every day gray. The visitor's details in view: they are past the days, nothing is missing,
    whatever a month asked for before came to, also when nobody watched them get there (a visitor quicker than our script). stood = the days
    have been there before: a page of the app without a calendar is fine too. */
export const hasDays = (el, stood = false, who = CALL) => framed(el) && (!!el.querySelector("#appointo-body-custom")?.getClientRects?.().length || (stood && !el.querySelector('[class*="vanilla-calendar"]'))
  || (monthCame(who) && !el.querySelector(".vanilla-calendar-loader-overlay--visible") && !!el.querySelector(".vanilla-calendar-date") && !!el.querySelector(".vanilla-calendar-date--active, #apt-no-availability")));
/** On an iPhone or iPad the app loads its calendar ahead of the first press, and asked for its button once more after that it opens the popup by
    itself (its script calls showAppointoModal right away): a visitor on a slow line had a popup nobody asked for. While a button is watched the
    popup opens only after press(); a calendar that stands in the page (embed) is drawn as ever. */
export function onlyPressed(w = window) {
  let real = w.showAppointoModal, may = false;
  const put = (o) => Object.defineProperty(w, "showAppointoModal", { configurable: true, enumerable: true, ...o });
  const open = (e, ...more) => {
    if (e?.calendar_type !== "embed") { if (!may) return undefined; may = false; }
    return real(e, ...more);
  };
  put({ get: () => real && open, set: (f) => { real = f; } }); // the app sets it when its calendar has loaded
  return { press: () => { may = true; }, stop: () => put({ writable: true, value: real }) };
}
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
   its script arrives (every page but a machine's, where it looks for that machine instead). stood: it has been there before this watch began
   (a popup closed and opened again: what was typed stays). redo: nothing of the visitor's is in it (a button), so it is made anew by itself also after
   it has stood. who: the product; another one's lost answer is not its concern. Gives { again, look, stop, given, stood }. */
export function keepAsking({ here, ask, month = () => false, tell = () => {}, tries = Infinity, asked = false, alone = true, stood = false, redo = false, who = CALL, w = window, d = document }) {
  const net = answers(w);
  const there = () => typeof w.onRefreshAppointoWidget === "function", clock = () => w.Date.now();
  let n = 0, since = asked ? clock() : 0, from = clock(), said = "", over = 0, lost = 0, seen = 0, missing = false;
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
    if (stood && !redo && (month() || !wanted)) return undefined;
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
    const last = newest(who, net);
    if (last > seen) { seen = last; from = now; if (passed(lost, who, net)) over = 0; } // a month has just been asked for (another one was picked): it gets its time
    if (over ? now < over : now - from < WAITS[Math.min(n, WAITS.length - 1)]) return;
    n += 1;
    if (n > 1) say(stood ? "stuck" : "slow"); // the second time in vain: the visitor is told, and it goes on in the background
    go();
  };
  /* a request that failed for certain is asked for again sooner than one without an answer */
  const failed = (of, at) => { if ((of && of !== who) || passed(at, who, net)) return; if (since && (!over || passed(lost, who, net)) && !here(stood)) { over = clock() + SOON[Math.min(n, SOON.length - 1)]; lost = at; } };
  net.failed.add(failed);
  /* back online: asked at once; one that gives up after a few tries counts this as one of them and stays given up */
  const back = () => { if (n >= tries || here(stood)) return; n = tries < Infinity ? n + 1 : 0; go(); };
  w.addEventListener("online", back);
  const timer = w.setInterval(look, 400);
  look();
  return {
    look,
    given: () => n >= tries,
    stood: () => stood,
    again: () => { n = 0; say(stood ? "ready" : "wait"); go(true); },
    stop: () => { w.clearInterval(timer); net.failed.delete(failed); w.removeEventListener("online", back); },
  };
}
