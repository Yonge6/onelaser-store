/* The booking calendar comes in the end, also when the booking app's server refuses, loses or delays an answer (src/shopify/booking.js;
   the user, 12-23: on the phone it did not load). Run by npm run theme. */
import { readFileSync } from "node:fs";
import { hasDays, keepAsking } from "../src/shopify/booking.js";

const bad = []; const need = (ok, say) => { if (!ok) bad.push(say); };
/* a page with a clock of its own; here = the calendar with its days has come */
const page = (o = {}) => {
  const on = {}, said = [], p = { here: false, asks: [], months: 0, scripts: 0, said, now: 0 };
  const w = { Date: { now: () => p.now + 1 }, setInterval: (f) => { p.tick = f; return 1; }, clearInterval: () => { p.tick = null; }, addEventListener: (t, f) => { on[t] = f; }, removeEventListener: (t) => { delete on[t]; } };
  let status = 200;
  w.fetch = () => (status ? Promise.resolve({ ok: status < 400 }) : Promise.reject(Error("offline")));
  p.net = () => w.__os26Answers; p.fetch = () => w.fetch;
  p.answered = async (url, how) => { status = how; await w.fetch(url).catch(() => 0); for (let i = 0; i < 4; i++) await 0; };
  if (o.app !== false) w.onRefreshAppointoWidget = () => {};
  const d = { querySelector: () => ({ src: "appointo_bundle.js", replaceWith: () => { p.scripts += 1; } }), createElement: () => ({}) };
  p.arrive = () => { w.onRefreshAppointoWidget = () => {}; };
  p.on = on; p.keep = keepAsking({ here: () => p.here, month: () => { if (o.noMonth) return false; p.months += 1; return true; }, ask: (again) => p.asks.push([Math.round(p.now / 1000), again]), tell: (x) => said.push(x), w, d, ...o });
  p.run = (sec) => { for (let i = 0; i < sec * 2.5; i++) { p.now += 400; p.tick?.(); } };
  return p;
};
{
  const p = page(); need(p.asks.length === 1 && !p.asks[0][1] && p.said.at(-1) === "wait", "booking.js: the calendar is asked for at once, and the visitor sees it is on its way.");
  p.run(2); p.here = true; p.run(1); need(p.said.at(-1) === "ready" && p.asks.length === 1, "booking.js: once there it is shown, and not asked for again: that would clear what the visitor picked.");
  p.run(600); need(p.asks.length === 1, "booking.js: a calendar that stands is left alone.");
}
{
  const p = page(); p.run(10); need(p.asks.length === 2 && p.asks[1][1], "booking.js: no answer in 8 seconds: asked for again.");
  p.run(14); need(p.said.at(-1) === "slow", "booking.js: twice in vain: the visitor is told and gets a button.");
  p.run(60); need(p.asks.length > 3, "booking.js: it goes on asking in the background.");
  p.keep.again(); need(p.said.at(-1) === "wait" && p.asks.at(-1)[1], "booking.js: \"Try again\" asks at once and says so.");
  p.here = true; p.run(1); need(p.said.at(-1) === "ready", "booking.js: an answer after all is shown.");
}
{
  const p = page(); p.run(1); await p.answered("https://app.appointo.me/scripttag/product?shop=x", 403); p.run(3); need(p.asks.length === 2, "booking.js: a refused request is asked for again within seconds.");
  const q = page(); q.run(1); await q.answered("https://a.klaviyo.com/x", 403); await q.answered("https://app.appointo.me/scripttag/product?shop=x", 200); q.run(3); need(q.asks.length === 1, "booking.js: another app's error, or a good answer, is no reason to ask again.");
  const r = page(); r.run(1); r.on.online(); need(r.asks.length === 2, "booking.js: back online: asked at once.");
}
{
  const p = page({ app: false }); p.run(12); need(!p.asks.length && !p.scripts, "booking.js: a script still on its way is waited for.");
  p.arrive(); p.run(1); need(!p.asks.length, "booking.js: the app draws the calendar by itself when it arrives: asked as well it would come twice."); p.run(9); need(p.asks.length === 1, "booking.js: …and asked for when it did not.");
  const m = page({ app: false, alone: false }); m.run(5); m.arrive(); m.run(1); need(m.asks.length === 1, "booking.js: on a machine's page the app looks for that machine, so the call's calendar must be asked for when the app arrives, however late.");
  const n = page({ app: false }); n.run(21); need(n.scripts === 1 && n.said.at(-1) === "slow", "booking.js: a script that never came is fetched again.");
  const k = page(); k.keep.stop(); need(!k.tick && !k.net().failed.size && !Object.keys(k.on).length, "booking.js: a closed popup leaves nothing running.");
}
{ // a month picked later that does not come: never the whole calendar anew by itself, which would throw the visitor back to the first month
  const p = page(); p.here = true; p.run(1); p.here = false; p.run(30); need(p.asks.length === 1 && p.months >= 2 && p.said.at(-1) === "stuck", "booking.js: a calendar that stood is not cleared when a later month does not come: only that month is asked for again, and the visitor is told.");
  p.keep.again(); need(p.asks.length === 1 && p.said.at(-1) === "ready", "booking.js: \"Try again\" asks for that month."); p.here = true; p.run(1); need(p.said.at(-1) === "ready", "booking.js: the month after all is shown.");
  const q = page({ noMonth: true }); q.here = true; q.run(1); q.here = false; q.run(60); need(q.asks.length === 1, "booking.js: a month that cannot be asked for by itself still never clears the calendar without the visitor's wish."); q.keep.again(); need(q.asks.length === 2 && q.asks[1][1], "booking.js: …their \"Try again\" does.");
  const g = page({ tries: 4 }); g.run(900); need(g.asks.length <= 5 && g.keep.given(), "booking.js: a calendar drawn out of sight is not asked for without end.");
}
{ // Safari names no status in its list of requests, so the page's own fetch is watched
  const DAYS = "https://app.appointo.me/scripttag/calendar_availability?x=1", p = page(); p.run(1);
  await p.answered(DAYS, 403); need(p.net().days === false, "booking.js: a month refused is not there, though the first of it may be open from the month before.");
  await p.answered(DAYS, 0); need(p.net().days === false, "booking.js: a month lost on the way is not there."); await p.answered(DAYS, 200); need(p.net().days === true, "booking.js: a month answered is there.");
  const f = p.fetch(); p.run(1); need(p.fetch() === f, "booking.js: fetch is watched once.");
  globalThis.__os26Answers = { days: false }; need(!hasDays({ querySelector: (sel) => (sel.includes("loader") ? null : {}) }), "booking.js: hasDays() minds how the month's request ended."); delete globalThis.__os26Answers;
}
{ // what counts as "the days are there"
  const only = (on) => ({ querySelector: (sel) => (on.includes(sel) ? {} : null) }), frame = ":scope > :not(.appointo-custom-btn), .appointo-custom-btn > *", days = ".vanilla-calendar-date", open = ".vanilla-calendar-date--active, #apt-no-availability";
  need(!hasDays(only([frame, days])), "booking.js: a calendar whose days are all gray, without the app's \"No availability\", is a refused answer, not a full month.");
  need(hasDays(only([frame, days, open])) && !hasDays(only([frame, days, open, ".vanilla-calendar-loader-overlay--visible"])) && !hasDays(only([frame])), "booking.js: open days (or the app's words that there are none) without its cover: that is a calendar.");
}
const read = (f) => readFileSync(f, "utf8"), consult = read("src/pages/Consult.jsx"), css = read("src/shopify/shop.css");
for (const f of ["src/pages/Consult.jsx", "src/shopify/entry.jsx", "src/pages/Supply.jsx"]) need(/keepAsking\(\{ here:/.test(read(f)), `${f}: a calendar or button of the booking app needs keepAsking() (src/shopify/booking.js), or one lost answer leaves it empty for good.`);
need(/hasDays\(el, stood\)/.test(consult) && /<CalendarGhost \/>/.test(consult) && /keeper\.current\?\.again\(\)/.test(consult), "src/pages/Consult.jsx: until the days are there the card shows the calendar's gray shape, and \"Try again\" when it takes too long.");
need(/<div class="cs-ghost"[^\n]*\n\s*<div class="cs-appt" data-os26-keep="booking">/.test(read("shopify-theme/sections/os26-consult.liquid")), "sections/os26-consult.liquid: the gray shape stands right ahead of the calendar's place.");
need(/\.cs-ghost::after \{[^}]*os26-wait-light/.test(css), "src/shopify/shop.css: the gray calendar needs its moving light.");
const supply = read("src/pages/Supply.jsx");
need(/setInterval\(openIt, 250\)/.test(supply) && /if \(bookingOpen\(\)\) \{\s*clearInterval\(opening\);\s*window\.history\.replaceState/.test(supply), "src/pages/Supply.jsx: a link to \"#book\" stays wanted until the calendar really stands open; a first press can come to nothing.");
need(/const paid = watchPopup\(\)/.test(supply) && /hasDays\(bookingBox\(\), stood\)/.test(supply), "src/pages/Supply.jsx: the paid booking popup needs its own watch (watchPopup): it asks for its days only once it is open.");
need(/tries: \d/.test(read("src/shopify/entry.jsx")), "src/shopify/entry.jsx: the calendar drawn out of sight gives up after a few tries.");
if (bad.length) { console.error(`booking calendar: ${bad.length} problem(s)\n- ${bad.join("\n- ")}`); process.exit(1); }
console.log("booking calendar: asked for until it is there, with its shape in moving gray meanwhile");
