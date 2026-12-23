/* The booking calendar comes in the end, also when the booking app's server refuses, loses or delays an answer (src/shopify/booking.js;
   the user, 12-23: on the phone it did not load). Run by npm run theme. */
import { readFileSync } from "node:fs";
import { hasDays, isLive, keepAsking, onlyPressed } from "../src/shopify/booking.js";

const bad = []; const need = (ok, say) => { if (!ok) bad.push(say); };
/* a page with a clock of its own; here = the calendar with its days has come */
const page = (o = {}) => {
  const on = {}, said = [], p = { here: false, asks: [], months: 0, scripts: 0, said, now: 0 };
  const w = { Date: { now: () => p.now + 1 }, setInterval: (f) => { p.tick = f; return 1; }, clearInterval: () => { p.tick = null; }, addEventListener: (t, f) => { on[t] = f; }, removeEventListener: (t) => { delete on[t]; } };
  let status = 200;
  w.fetch = () => (status ? Promise.resolve({ ok: status < 400 }) : Promise.reject(Error("offline")));
  if (o.fetch) w.fetch = o.fetch;
  p.net = () => w.__os26Answers; p.fetch = () => w.fetch;
  p.answered = async (url, how) => { status = how; await w.fetch(url).catch(() => 0); for (let i = 0; i < 4; i++) await 0; };
  if (o.app !== false) w.onRefreshAppointoWidget = () => {};
  const d = { querySelector: () => ({ src: "appointo_bundle.js", replaceWith: () => { p.scripts += 1; } }), createElement: () => ({}) };
  p.arrive = () => { w.onRefreshAppointoWidget = () => {}; };
  p.w = w; p.on = on; p.keep = keepAsking({ here: () => p.here, month: () => { if (o.noMonth) return false; p.months += 1; return true; }, ask: (again) => p.asks.push([Math.round(p.now / 1000), again]), tell: (x) => said.push(x), w, d, ...o });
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
  await p.answered(DAYS, 403); need(p.net().days[""] === false, "booking.js: a month refused is not there, though the first of it may be open from the month before.");
  await p.answered(DAYS, 0); need(p.net().days[""] === false, "booking.js: a month lost on the way is not there."); await p.answered(DAYS, 200); need(p.net().days[""] === true, "booking.js: a month answered is there.");
  const f = p.fetch(); p.run(1); need(p.fetch() === f, "booking.js: fetch is watched once.");
  globalThis.__os26Answers = { days: { "": false } }; need(!hasDays({ querySelector: (sel) => (sel.includes("loader") ? null : {}) }), "booking.js: hasDays() minds how the month's request ended."); delete globalThis.__os26Answers;
}
{ // what counts as "the days are there"
  const only = (on) => ({ querySelector: (sel) => (on.includes(sel) ? {} : null) }), frame = ":scope > :not(.appointo-custom-btn), .appointo-custom-btn > *", days = ".vanilla-calendar-date", open = ".vanilla-calendar-date--active, #apt-no-availability";
  need(!hasDays(only([frame, days])), "booking.js: a calendar whose days are all gray, without the app's \"No availability\", is a refused answer, not a full month.");
  need(hasDays(only([frame, days, open])) && !hasDays(only([frame, days, open, ".vanilla-calendar-loader-overlay--visible"])) && !hasDays(only([frame])), "booking.js: open days (or the app's words that there are none) without its cover: that is a calendar.");
}
{ // the second review of 12-23
  const p = page({ stood: true, asked: true, noMonth: true }); p.run(120); need(!p.asks.length && p.keep.stood(), "booking.js: a calendar that stood before its popup was closed is not cleared when it is opened again (stood): what the visitor typed would be gone.");
  const form = (sel) => (sel === "#appointo-body-custom" ? { getClientRects: () => [1] } : sel.includes(":scope") || sel.includes("class*=") || sel === ".vanilla-calendar-date" ? {} : null);
  need(hasDays({ querySelector: form }, true), "booking.js: the visitor's details are open: nothing is missing, whatever the month asked for before came to.");
  need(hasDays({ querySelector: form }), "booking.js: the visitor's details are open before our script came: the calendar is not made anew under their hands (stood or not).");
  const CALL = "sales-consultation-call", PAID = "engineer-1-on-1-training-support", days = (v) => `https://app.appointo.me/scripttag/calendar_availability?duration_uuid=${v}`;
  const m = page(); m.w.AppointoProductObject = { product_details: [{ handle: CALL, id: "gid://shopify/Product/1" }, { handle: PAID, id: "gid://shopify/Product/2" }] };
  m.run(1); m.w.appointments = [{ product_uuid: "gid://shopify/Product/1", duration_uuid: "gid://shopify/ProductVariant/11" }]; await m.answered(days(11), 200);
  m.w.appointments = [{ product_uuid: "gid://shopify/Product/2", duration_uuid: "gid://shopify/ProductVariant/22" }]; await m.answered(days(22), 403); m.run(4);
  need(m.net().days[CALL] === true && m.net().days[PAID] === false && m.asks.length === 1, "booking.js: the training's refused month is no fault of the free call's calendar on the same page.");
  await m.answered(days(11), 403); need(m.net().days[CALL] === false, "booking.js: a product's later months are known as its own, also when the app's list holds the other product by then."); m.run(4); need(m.asks.length === 2, "booking.js: its own refused month is asked for again.");
  { // the third review of 12-23
    const DAYS = "https://app.appointo.me/scripttag/calendar_availability?", el = { querySelector: (sel) => (sel.includes("loader") || sel.includes("body-custom") ? null : {}) };
    const u = page(); u.w.AppointoProductObject = m.w.AppointoProductObject; u.w.appointments = [{ product_uuid: "gid://shopify/Product/1", duration_uuid: "gid://shopify/ProductVariant/11" }];
    await u.answered(days(11), 200); globalThis.__os26Answers = u.net(); need(hasDays(el), "booking.js: a product's month answered is there.");
    await u.answered(`${DAYS}x=1`, 403); need(!hasDays(el), "booking.js: the later request tells, also when nobody can say which product it was for: an older good answer does not cover it."); await u.answered(days(11), 200); need(hasDays(el), "booking.js: …and a still later good one does."); delete globalThis.__os26Answers;
    let fail; const ways = [new Promise((ok, no) => { fail = no; }), new Promise(() => {})];
    const v = page({ fetch: () => ways.shift() }); v.run(1); const one = v.w.fetch(`${DAYS}x=1`); v.w.fetch(`${DAYS}x=2`); fail(Error("lost")); await one.catch(() => 0); for (let i = 0; i < 4; i++) await 0; v.run(4);
    need(v.asks.length === 1, "booking.js: a month lost after another one was picked is no reason to ask again: the later one is still on its way.");
    const slow = (n) => { const ends = [], all = Array.from({ length: n }, () => new Promise((ok, no) => ends.push(no))); return [ends, () => all.shift() || new Promise(() => {})]; }, rest = async () => { for (let i = 0; i < 6; i++) await 0; };
    const [e1, f1] = slow(2), late = page({ fetch: f1 }); late.run(1); late.w.fetch(`${DAYS}x=1`).catch(() => 0); late.run(6.4); late.w.fetch(`${DAYS}x=2`).catch(() => 0); e1[0](Error("lost")); await rest(); late.run(6);
    need(late.asks.length === 1, "booking.js: a month picked shortly before the first one's time was up gets a time of its own."); late.run(4); need(late.asks.length === 2, "booking.js: …and is asked for again when that is over.");
    const [e2, f2] = slow(2), both = page({ fetch: f2 }); both.run(1); both.w.fetch(`${DAYS}x=1`).catch(() => 0); e2[0](Error("lost")); await rest(); both.w.fetch(`${DAYS}x=2`).catch(() => 0); e2[1](Error("lost")); await rest(); both.run(3);
    need(both.asks.length === 2, "booking.js: two months lost one right after the other: the later one is asked for again within seconds.");
  }
  need(isLive(CALL, m.net()) && !isLive(PAID, m.net()) && isLive(PAID, { live: "" }), "booking.js: the app serves one product per page, the one it asked for last (isLive).");
  const b = page({ redo: true }); b.here = true; b.run(1); b.here = false; b.run(30); need(b.asks.length >= 2 && b.asks.at(-1)[1], "booking.js: a button that was there and fails later is made anew (redo).");
  const o = page({ tries: 4 }); for (let i = 0; i < 40; i++) { o.on.online?.(); o.run(5); } need(o.asks.length <= 5 && o.keep.given(), "booking.js: a line that comes and goes does not make the calendar out of sight ask without end.");
}
{ // on an iPhone the app opens its popup by itself when its button is asked for again
  const w = {}, got = [], g = onlyPressed(w), show = (e) => got.push(e.calendar_type); need(w.showAppointoModal === undefined, "booking.js: onlyPressed() must not pretend the app's calendar has loaded."); w.showAppointoModal = show;
  w.showAppointoModal({ calendar_type: "popup" }); need(!got.length, "booking.js: no booking popup without a press (onlyPressed)."); w.showAppointoModal({ calendar_type: "embed" }); need(got.length === 1, "booking.js: a calendar that stands in the page is drawn without a press.");
  g.press(); w.showAppointoModal({ calendar_type: "popup" }); w.showAppointoModal({ calendar_type: "popup" }); need(got.length === 2, "booking.js: one press opens the popup once."); g.stop(); need(w.showAppointoModal === show, "booking.js: the app's own function is given back.");
}
const read = (f) => readFileSync(f, "utf8"), consult = read("src/pages/Consult.jsx"), css = read("src/shopify/shop.css");
const supply = read("src/pages/Supply.jsx");
for (const f of ["src/pages/Consult.jsx", "src/shopify/entry.jsx", "src/pages/Supply.jsx"]) need(/keepAsking\(\{[^\n]*here:/.test(read(f)), `${f}: a calendar or button of the booking app needs keepAsking() (src/shopify/booking.js), or one lost answer leaves it empty for good.`);
need(/hasDays\(el, stood\)/.test(consult) && /<CalendarGhost \/>/.test(consult) && /keeper\.current\?\.again\(\)/.test(consult), "src/pages/Consult.jsx: until the days are there the card shows the calendar's gray shape, and \"Try again\" when it takes too long.");
need(/<div class="cs-ghost"[^\n]*\n\s*<div class="cs-appt" data-os26-keep="booking">/.test(read("shopify-theme/sections/os26-consult.liquid")), "sections/os26-consult.liquid: the gray shape stands right ahead of the calendar's place.");
need(/\.cs-ghost::after \{[^}]*os26-wait-light/.test(css), "src/shopify/shop.css: the gray calendar needs its moving light.");
need(/pre = isLive\(CALL\) \? kept : null/.test(consult), "src/pages/Consult.jsx: the app serves one product per page: a calendar left from the training is made anew before it is used, or the free call shows the training's days.");
need(/const openBooking = \(e\) => \{[^}]*\n  wish\(\);\n\};/.test(supply) && /wish = \(link\) => \{\s*if \(!isLive\(handle\)\) \{\s*window\.history\.replaceState\([^\n]*"#book"\);\s*window\.location\.reload\(\);\s*return;\s*\}\s*start\(link === true\);/.test(supply), "src/pages/Supply.jsx: the button and the bottom bar open the calendar through wish(): kept while the button is not ready, and from a fresh page once the app has gone over to the free call.");
need(/if \(!e\.target\.closest\?\.\("#appointo-btn"\)\) return;\s*if \(isLive\(handle\) && usable\(\)\) \{ gate\.press\(\); return; \}[^}]*wish\(\);/.test(supply), "src/pages/Supply.jsx: a press on the app's own button while it is half faded, or while the app serves the free call, is kept (wish), or nothing happens.");
need(/addEventListener\("hashchange", sent\)/.test(supply) && /removeEventListener\("hashchange", sent\)/.test(supply), "src/pages/Supply.jsx: a link to \"#book\" pressed on the training's own page (side cart) changes only the address: listened for, or no calendar opens.");
need(/until = link \? 0 : /.test(supply) && /close\?\.\(\); wish\(true\); \}/.test(supply), "src/pages/Supply.jsx: a link to \"#book\" counts only while the address says so: after going back no calendar may pop up.");
need(/if \(window\.location\.hash === "#book"\) window\.history\.replaceState/.test(supply), "src/pages/Supply.jsx: only \"#book\" is taken out of the address when the calendar opens, no other place in the page.");
need(/os26Stood/.test(consult) && /stood: before/.test(consult), "src/pages/Consult.jsx: a popup opened again hands on that its calendar stood (stood: before), or what was typed is cleared.");
need(/usable = \(\) => \{ const b = el\.querySelector\("#appointo-btn"\) \|\| document\.getElementById\("appointo-btn"\)/.test(supply), "src/pages/Supply.jsx: a button the app makes outside our place opens the calendar too, by hand and for \"#book\".");
need(/who: handle, redo: true, here: \(\) => bookingOpen\(\) \|\| !isLive\(handle\) \|\| !!usable\(\)/.test(supply), "src/pages/Supply.jsx: the button's watch needs redo (made anew when it fails later), but never while its popup is open.");
need(/else if \(on && bad\) place\(\)/.test(supply) && /#appointo-modal-content"\) \|\| box\)\.append\(note\)/.test(supply), "src/pages/Supply.jsx: \"Try again\" is put back when the app draws its popup late or anew.");
need(/setInterval\(openIt, 250\)/.test(supply) && /if \(bookingOpen\(\)\) \{\s*clearInterval\(opening\);/.test(supply), "src/pages/Supply.jsx: a link to \"#book\" stays wanted until the calendar really stands open; a first press can come to nothing.");
need(/const paid = watchPopup\(handle\)/.test(supply) && /hasDays\(bookingBox\(\), stood, who\)/.test(supply), "src/pages/Supply.jsx: the paid booking popup needs its own watch (watchPopup): it asks for its days only once it is open.");
need(/tries: \d/.test(read("src/shopify/entry.jsx")), "src/shopify/entry.jsx: the calendar drawn out of sight gives up after a few tries.");
if (bad.length) { console.error(`booking calendar: ${bad.length} problem(s)\n- ${bad.join("\n- ")}`); process.exit(1); }
console.log("booking calendar: asked for until it is there, with its shape in moving gray meanwhile");
