/* Refurbished machines (sections/os26-refurb.liquid, os26-refurb-item.liquid): the pages are the theme's; this file
   takes "Buy now" straight to checkout and puts the fixed words (data-t) into the visitor's language. */
import { getLang, onLang, t, tf } from "../i18n.js";

/* "1,200 mm/s" reads as 1.2 in German, Spanish and French: their figures go without the comma. Prices keep it ($8,399). */
export const figure = (s, code = getLang()) => (/^(de|es|fr)$/.test(code) ? s.replace(/(^|[^$\d.,])(\d{1,3}),(\d{3})(?![\d,])/g, "$1$2$3") : s);
const FIGURES = ".rf-specs dd:not([data-t]), .rf-specs summary span:not([data-t]), .rf-points span:not([data-t])"; // not in the word list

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
  if (!track || !track.children.length) return;
  const slides = [...track.children], left = (el) => el.offsetLeft - slides[0].offsetLeft;
  const mark = (i) => thumbs.forEach((a, n) => {
    if (n !== i) { a.removeAttribute("aria-current"); return; }
    if (a.hasAttribute("aria-current")) return;
    a.setAttribute("aria-current", "true");
    const row = a.parentElement;
    row.scrollTo({ left: a.offsetLeft - row.offsetLeft - (row.clientWidth - a.offsetWidth) / 2, behavior: "smooth" });
  });
  thumbs.forEach((a, i) => a.addEventListener("click", (e) => { e.preventDefault(); track.scrollTo({ left: left(slides[i]), behavior: "smooth" }); }));
  const count = page.querySelector(".rf-count"), arrows = [...page.querySelectorAll(".rf-stage > .rf-arrow")], lens = page.querySelector(".rf-lens");
  const two = (n) => String(n).padStart(2, "0");
  let at = 0;
  const go = (i) => track.scrollTo({ left: left(slides[(i + slides.length) % slides.length]), behavior: "smooth" });
  const follow = () => {
    at = slides.reduce((best, el, i) => (Math.abs(left(el) - track.scrollLeft) < Math.abs(left(slides[best]) - track.scrollLeft) ? i : best), 0);
    mark(at);
    count.textContent = `${two(at + 1)} / ${two(slides.length)}`;
  };
  if (slides.length > 1) for (const el of [count, ...arrows]) el.hidden = false;
  arrows.forEach((b, i) => b.addEventListener("click", () => go(at + (i ? 1 : -1))));
  /* The photo as large as the screen: this is where a buyer looks for scratches, and there are no returns. */
  const box = document.createElement("dialog");
  page.append(box);
  if (typeof box.showModal === "function") { // the browser's own, or the plain one of shop code for older browsers
    box.className = "rf-zoom";
    box.innerHTML = '<img alt=""><p hidden></p><button type="button" class="rf-shut" data-a="Close">×</button>';
    const big = box.querySelector("img"), note = box.querySelector("p");
    let now = 0; // the dialog's own place: the row behind it may still be gliding
    const show = (i) => {
      now = (i + slides.length) % slides.length;
      const small = slides[now].querySelector("img"), said = slides[now].querySelector("figcaption"), large = small.src.replace("width=1400", "width=2400");
      big.removeAttribute("src"); // never the last picture under this one's label
      big.onerror = () => { big.onerror = null; big.src = small.src; };
      big.src = large;
      big.alt = small.alt;
      note.hidden = !said; // a stock photo stays labelled at full size
      note.textContent = said ? said.textContent : "";
    };
    if (slides.length > 1) for (const [b, step] of [[arrows[0], -1], [arrows[1], 1]]) {
      const copy = b.cloneNode(true);
      copy.addEventListener("click", () => show(now + step));
      box.append(copy);
    }
    box.addEventListener("keydown", (e) => { if (slides.length > 1 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) show(now + (e.key === "ArrowLeft" ? -1 : 1)); });
    box.addEventListener("click", (e) => { if (e.target === box || e.target.closest(".rf-shut")) box.close(); });
    box.addEventListener("close", () => { track.scrollTo({ left: left(slides[now]), behavior: "instant" }); from?.focus({ preventScroll: true }); });
    let from = null;
    const open = () => { from = document.activeElement; show(at); box.showModal(); box.querySelector(".rf-shut").focus(); }; // the arrow keys work from inside, in the plain dialog too
    lens.hidden = false;
    lens.addEventListener("click", open);
    track.addEventListener("click", open);
  } else box.remove();
  track.addEventListener("scroll", follow, { passive: true });
  follow(); // the browser may have kept the place, or the address names a picture
}

/* The bottom bar shows once the buy button has gone out of sight, and presses that button. */
function bar(page) {
  const strip = page.querySelector(".rf-bar"), main = page.querySelector(".rf-buy .rf-now");
  if (!strip || !main || typeof IntersectionObserver !== "function") return;
  const press = strip.querySelector("button"), same = () => { press.disabled = main.disabled; press.classList.toggle("busy", main.classList.contains("busy")); };
  new IntersectionObserver(([e]) => { strip.hidden = e.isIntersecting; }).observe(main);
  new MutationObserver(same).observe(main, { attributes: true, attributeFilter: ["disabled", "class"] });
  press.addEventListener("click", () => main.click());
  // what went wrong is written under the main button
  new MutationObserver(() => { const m = page.querySelector(".rf-buy .rf-msg"); if (m && !m.hidden && !strip.hidden) m.scrollIntoView({ block: "center" }); }).observe(main.parentElement, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
}

export function refurbPages(leave = (url) => window.location.assign(url)) {
  const page = document.querySelector(".rf");
  if (!page) return;
  const words = () => {
    for (const el of page.querySelectorAll("[data-t]")) el.textContent = figure(el.dataset.n ? tf(el.dataset.t, { n: el.dataset.n }) : t(el.dataset.t));
    for (const el of page.querySelectorAll(FIGURES)) { el.dataset.f ??= el.textContent; el.textContent = figure(el.dataset.f); }
    for (const el of page.querySelectorAll("[data-a]")) el.setAttribute("aria-label", t(el.dataset.a));
  };
  photos(page);
  bar(page);
  // the promise cards lead to an answer, so it opens
  page.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#rf-"]'), d = a && page.querySelector(`details${a.getAttribute("href")}`); if (d) d.open = true; });
  onLang(words);
  words();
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
