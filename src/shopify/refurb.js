/* Refurbished machines (sections/os26-refurb.liquid, os26-refurb-item.liquid): the pages are the theme's; this file
   takes "Buy now" straight to checkout and puts the fixed words (data-t) into the visitor's language. */
import { onLang, t, tf } from "../i18n.js";

const JSON_HEAD = { Accept: "application/json" }, WAIT = 15000;
const inCart = async (id) => {
  const r = await fetch("/cart.js", { headers: JSON_HEAD, cache: "no-store", signal: AbortSignal.timeout(WAIT) });
  if (!r.ok) throw new Error(`cart ${r.status}`); // unknown is not "not in the cart"
  return ((await r.json()).items || []).some((i) => String(i.variant_id) === String(id));
};
/** Adds the one machine and answers "checkout", "sold" or "retry". There is a single one of each, so a second add is
    refused by the store: when the machine is in this cart already (a double tap, the back button, an answer that got
    lost on the way) the buyer simply goes on to checkout. */
export async function buy(id) {
  let refused = false;
  try {
    const r = await fetch("/cart/add.js", { method: "POST", signal: AbortSignal.timeout(WAIT), headers: { ...JSON_HEAD, "Content-Type": "application/json" }, body: JSON.stringify({ items: [{ id: Number(id), quantity: 1 }] }) });
    if (r.ok) return "checkout";
    refused = r.status === 422;
  } catch { /* no answer: the cart says whether it arrived */ }
  try { if (await inCart(id)) return "checkout"; } catch { return "retry"; }
  return refused ? "sold" : "retry";
}

const SAY = { sold: "Sorry, this machine was just sold.", retry: "That didn't go through. Please try again." };

export function refurbPages(leave = (url) => window.location.assign(url)) {
  const page = document.querySelector(".rf");
  if (!page) return;
  const words = () => {
    for (const el of page.querySelectorAll("[data-t]")) el.textContent = el.dataset.n ? tf(el.dataset.t, { n: el.dataset.n }) : t(el.dataset.t);
  };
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
    const result = await buy(form.dataset.rfBuy);
    if (result === "checkout") { leave("/checkout"); return; } // stays busy until the page changes
    button.classList.remove("busy");
    for (const b of others) b.disabled = false;
    button.disabled = result === "sold";
    msg.dataset.t = SAY[result];
    msg.textContent = t(SAY[result]);
    msg.hidden = false;
  });
  // back from checkout: the browser may bring the page back as it was left, with the button still busy
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && page.querySelector(".rf-now.busy")) window.location.reload(); // also drops a machine bought in the meantime
  });
}
