/* Refurbished machines (sections/os26-refurb.liquid, os26-refurb-item.liquid): the pages are the theme's; this file
   takes "Buy now" straight to checkout and puts the fixed words (data-t) into the visitor's language. */
import { onLang, t, tf } from "../i18n.js";

const JSON_HEAD = { Accept: "application/json" }, WAIT = 15000;
/* fetch that gives up after 15 s. A timer of our own: AbortSignal.timeout is missing in browsers still in use. */
const ask = (url, options = {}) => {
  const stop = typeof AbortController === "function" ? new AbortController() : null;
  const timer = stop && setTimeout(() => stop.abort(), WAIT);
  return fetch(url, { cache: "no-store", ...options, headers: { ...JSON_HEAD, ...options.headers }, ...(stop ? { signal: stop.signal } : {}) })
    .then(async (r) => ({ ok: r.ok, status: r.status, body: r.ok ? await r.json() : null }))
    .finally(() => clearTimeout(timer));
};
const inCart = async (id) => {
  const r = await ask("/cart.js");
  if (!r.ok) throw new Error(`cart ${r.status}`); // unknown is not "not in the cart"
  return (r.body.items || []).some((i) => String(i.variant_id) === String(id));
};
/* Gone for certain: the store says it is not available any more, or its page has been taken down. */
const isGone = async (id, url) => {
  const r = await ask(`${url}.js`);
  if (r.status === 404) return true;
  if (!r.ok) throw new Error(`product ${r.status}`);
  const v = (r.body.variants || []).find((x) => String(x.id) === String(id));
  return !v || v.available === false;
};
/** Adds the one machine and answers "checkout", "sold" or "retry". There is a single one of each, so a second add is
    refused by the store: when the machine is in this cart already (a double tap, the back button, an answer that got
    lost on the way) the buyer simply goes on to checkout. A refusal can have other reasons too (an address in the cart
    that is not served), so "sold" (worded so that it is true of a machine taken down, too) is
    answered only when the store itself says the machine is gone. */
export async function buy(id, url) {
  let refused = false;
  try {
    const r = await ask("/cart/add.js", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [{ id: Number(id), quantity: 1 }] }) });
    if (r.ok) return "checkout";
    refused = r.status === 422;
  } catch { /* no answer: the cart says whether it arrived */ }
  try {
    if (await inCart(id)) return "checkout";
    return refused && (await isGone(id, url)) ? "sold" : "retry";
  } catch { return "retry"; }
}

const SAY = { sold: "Sorry, this machine is no longer available.", retry: "That didn't go through. Please try again, or call (626) 800-4130." };

/* The small pictures bring up the large one, and follow it when it is swiped. Without the script they are plain links. */
function photos(page) {
  const track = page.querySelector(".rf-photos"), thumbs = [...page.querySelectorAll(".rf-thumbs a")];
  if (!track || !thumbs.length) return;
  const slides = [...track.children], left = (el) => el.offsetLeft - slides[0].offsetLeft;
  const mark = (i) => thumbs.forEach((a, n) => {
    if (n !== i) { a.removeAttribute("aria-current"); return; }
    if (a.hasAttribute("aria-current")) return;
    a.setAttribute("aria-current", "true");
    const row = a.parentElement;
    row.scrollTo({ left: a.offsetLeft - row.offsetLeft - (row.clientWidth - a.offsetWidth) / 2, behavior: "smooth" });
  });
  thumbs.forEach((a, i) => a.addEventListener("click", (e) => { e.preventDefault(); track.scrollTo({ left: left(slides[i]), behavior: "smooth" }); }));
  const follow = () => mark(slides.reduce((best, el, i) => (Math.abs(left(el) - track.scrollLeft) < Math.abs(left(slides[best]) - track.scrollLeft) ? i : best), 0));
  track.addEventListener("scroll", follow, { passive: true });
  follow(); // the browser may have kept the place, or the address names a picture
}

export function refurbPages(leave = (url) => window.location.assign(url)) {
  const page = document.querySelector(".rf");
  if (!page) return;
  const words = () => {
    for (const el of page.querySelectorAll("[data-t]")) el.textContent = el.dataset.n ? tf(el.dataset.t, { n: el.dataset.n }) : t(el.dataset.t);
  };
  onLang(words);
  words();
  photos(page);
  page.addEventListener("submit", async (e) => {
    const form = e.target.closest("[data-rf-buy]");
    if (!form) return;
    e.preventDefault();
    const button = form.querySelector("button"), msg = form.querySelector(".rf-msg");
    if (button.disabled) return;
    const others = [...page.querySelectorAll("[data-rf-buy] .rf-now:enabled")].filter((b) => b !== button); // one machine at a time
    for (const b of [button, ...others]) b.disabled = true;
    button.classList.add("busy");
    msg.hidden = true;
    const result = await buy(form.dataset.rfBuy, form.dataset.rfUrl);
    if (result === "checkout") { leave("/checkout"); return; } // stays busy until the page changes
    button.classList.remove("busy");
    for (const b of others) b.disabled = false;
    button.disabled = result === "sold";
    if (result === "sold") page.querySelector(".rf-tag")?.remove(); // "One available" is no longer true
    msg.dataset.t = SAY[result];
    msg.textContent = t(SAY[result]);
    msg.hidden = false;
  });
  // back from checkout: the browser may bring the page back as it was left, with the button still busy
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && page.querySelector(".rf-now.busy")) window.location.reload(); // also drops a machine bought in the meantime
  });
}
