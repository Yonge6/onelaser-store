/* "Show others" (the user, 12-22: "可以加一个 换一批 按钮，购物环节都可以加这个功能"): the lists that offer something to go with
   the machine show the next ones, round and round. In three places:
   - the cart drawer and the cart page ("Pairs well with your machine", snippets/os26-cart-pairs.liquid): every offer is drawn,
     so many of each kind show at a time;
   - a machine's page ("Frequently bought together", Selleasy app): the app's own rows first, then ours from
     snippets/os26-picks.liquid in the same look. What is ticked stays in sight, whatever is swapped, and ours goes in the
     cart with the machine, as the app's does.
   Kept by scripts/check-swap.mjs. */

import { storeWords } from "./pagetext.js";

/** The places of the "per" ones to show at turn "at" of a list of n: the next ones each time, starting over after the last. */
export const turnOf = (n, per, at) => (n <= per ? Array.from({ length: n }, (_, i) => i) : Array.from({ length: per }, (_, i) => (at * per + i) % n));

/* ---------- the drawer and the cart page ---------- */
const turns = { drawer: 0, page: 0 };
const kinds = (box) => { const all = [...box.querySelectorAll("li")], sheet = (li) => li.classList.contains("os26-cd-sheet"); return [all.filter((li) => !sheet(li)), all.filter(sheet)]; };

export function showTurn(box, per, at) {
  const lists = kinds(box);
  for (const list of lists) {
    const now = turnOf(list.length, per, at), next = turnOf(list.length, per, at + 1);
    list.forEach((li, i) => {
      li.classList.toggle("os26-cd-more", !now.includes(i));
      const img = next.includes(i) && li.querySelector("img[loading=lazy]");
      if (img) img.loading = "eager"; // the next ones' pictures are there when they are asked for
    });
  }
  const more = box.querySelector("[data-os26-swap]");
  if (more) more.hidden = lists.every((list) => list.length <= per);
  box.dataset.at = String(at);
}

/** place: "drawer" (two of each kind) or "page" (three). */
const PER = { drawer: 2, page: 3 };
export const drawTurn = (box, place) => showTurn(box, PER[place], turns[place]);

function swapPairs() {
  document.addEventListener("click", (e) => {
    const box = e.target.closest?.("[data-os26-swap]")?.closest(".os26-cd-pairs, .os26-pairs");
    if (!box) return;
    const place = box.classList.contains("os26-pairs") ? "page" : "drawer";
    turns[place] += 1;
    drawTurn(box, place);
  });
  // the drawer is drawn anew after every change of the cart: it stays at the ones that were asked for
  const d = document.querySelector("cart-drawer");
  if (d) new MutationObserver(() => { const box = d.querySelector(".os26-cd-pairs:not([data-at])"); if (box && turns.drawer) drawTurn(box, "drawer"); }).observe(d, { childList: true, subtree: true });
}

/* ---------- a machine's page ---------- */
const ROW = ".lb-upsell-ppa-card-product", TICK = "input.lb-spc-details-checkbox", OFF = "os26-off", TWIN = "os26-twin", PER_PAGE = 3;
const plain = (s) => (s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const fileOf = (u) => (u || "").split("?")[0].split("/").pop().replace(/_\d+x\d*(?=\.\w+$)/, "");

/** One of ours (p) and an app's row (x, productOf): the same product? */
const same = (p, x) => (!!x.handle && x.handle === p.h) || (!!plain(x.name) && plain(x.name) === plain(p.title)) || (!!fileOf(x.img) && fileOf(x.img) === fileOf(p.img));

/** What the button goes on with: ours without what the app already offers; an accessory, a sheet, an accessory… */
export function poolOf(picks, shown) {
  const rest = picks.filter((p) => !shown.some((x) => same(p, x)));
  const parts = rest.filter((p) => !p.pack), sheets = rest.filter((p) => p.pack), out = [];
  while (parts.length || sheets.length) out.push(...parts.splice(0, 1), ...sheets.splice(0, 1));
  return out;
}

function rowOf(p) {
  const row = document.createElement("div");
  row.classList.add("lb-upsell-product-page-card", "lb-upsell-ppa-card-product", "lb-upsell-product-card", "os26-pick");
  row.innerHTML = '<div class="lb-spc-cont"><div class="lb-spc-body"><div class="lb-spc-details-checkbox-cont"><input type="checkbox" class="lb-spc-details-checkbox"></div><a class="lb-spc-image-cont" target="_blank" tabindex="-1" aria-hidden="true"><img class="lb-spc-image" alt="" width="64" height="64"></a>'
    + '<div class="lb-spc-details-cont"><a class="lb-spc-details-name" target="_blank"></a><div class="lb-spc-details-price-cont"><div class="lb-spc-details-price-wrap"><span class="lb-spc-details-price"><span class="money"></span></span></div></div><div class="lb-spc-details-btm"></div></div></div></div>';
  const $ = (s) => row.querySelector(s);
  $("img").src = p.img;
  $(".lb-spc-details-name").textContent = p.name;
  $(TICK).setAttribute("aria-label", p.name);
  $(TICK).dataset.h = p.h;
  $(TICK).dataset.name = p.name;
  const price = $(".money"), foot = $(".lb-spc-details-btm");
  let v = p.v[0];
  const show = () => { // the picture and the links are of the version that is offered, too
    if (v[4] || p.img !== $("img").getAttribute("src")) $("img").src = v[4] || p.img;
    price.textContent = v[3];
    $(TICK).dataset.id = v[0];
    for (const a of row.querySelectorAll("a")) a.href = `${p.url}${p.url.includes("?") ? "&" : "?"}variant=${v[0]}`;
  };
  if (p.pack) { const s = document.createElement("small"); s.className = "os26-pick-pack"; s.textContent = p.pack; foot.append(s); }
  if (p.v.length > 1) {
    const sel = document.createElement("select");
    sel.className = "lb-shared-variants-select";
    sel.setAttribute("aria-label", p.name);
    for (const x of p.v) { const o = document.createElement("option"); o.value = x[0]; o.textContent = x[1]; sel.append(o); }
    sel.addEventListener("change", () => { v = p.v.find((x) => String(x[0]) === sel.value) || v; show(); });
    foot.append(sel);
  } else if (!p.one) { const s = document.createElement("small"); s.className = "os26-pick-pack"; s.textContent = v[1]; foot.prepend(s); }
  if (!foot.childNodes.length) foot.remove();
  show();
  return row;
}

const SWAP_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.5l2-2.5M20 20v-5h-5"/></svg>';
const swapButton = () => { const b = document.createElement("button"); b.type = "button"; b.className = "os26-swap"; b.innerHTML = `${SWAP_ICON}<span>Show others</span>`; return b; };

/* An app's row as its product: by handle, which the app keeps on the row's own element; by the store's words and the picture
   in case it stops doing so. */
const productOf = (r) => { const i = r.querySelector("img"); return { handle: r.querySelector("lb-product-card")?.product?.handle, name: storeWords(r.querySelector(".lb-spc-details-name")), img: i?.src }; };

/** The rows of our own list that are ticked: they move into the app's list when that comes (gpt-review 12-24, blocked: they were lost). */
export const tickedOf = (own) => (own ? [...own.querySelectorAll(ROW)].filter((r) => r.querySelector(TICK).checked) : []);

/** The app's row of a product that was ticked in our own list stays away: the visitor's row, with its tick and its version, is the one
    that counts (gpt-review 12-24, blocked: LightBurn stood there twice). Read again whenever the app fills or changes its rows. */
export function hideTwins(rows, kept, of = productOf) {
  for (const r of rows) {
    const twin = kept.some((p) => same(p, of(r)));
    if (twin === r.classList.contains(TWIN)) continue;
    r.classList.toggle(TWIN, twin);
    r.classList.toggle(OFF, twin);
  }
  for (const r of rows) { const t = r.classList.contains(TWIN) && r.querySelector(TICK); if (t && t.checked) t.click(); } // the app would add it a second time
}

/** The button, and our rows. They are chosen when it is first pressed: the app fills its rows some time after it has put them there
    (12-22: read too early, three of its products came up a second time). */
function swapAddons(box, picks, kept = []) {
  const all = () => [...box.querySelectorAll(`${ROW}:not(.os26-pick)`)], theirs = () => all().filter((r) => !r.classList.contains(TWIN));
  const list = document.createElement("div");
  list.className = "os26-picks";
  const btn = swapButton();
  box.append(list, btn);
  let rows = null, rounds = 1;
  const edges = () => { const every = [...box.querySelectorAll(ROW)], seen = every.filter((r) => !r.classList.contains(OFF)); every.forEach((r) => { r.classList.toggle("os26-first", r === seen[0]); r.classList.toggle("os26-last", r === seen[seen.length - 1]); }); };
  // what the visitor ticked in our own list before the app's came (ownAddons): the same rows, with their tick and their version
  list.append(...kept);
  if (kept.length) {
    const mine = picks.filter((p) => kept.some((r) => r.querySelector(TICK).dataset.h === p.h)), once = () => { hideTwins(all(), mine); edges(); };
    box.classList.add("os26-picks-on");
    once();
    new MutationObserver(once).observe(box, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["src"] });
  }
  const choose = () => {
    const have = new Set(kept.map((r) => r.querySelector(TICK).dataset.h));
    const more = poolOf(picks.filter((p) => !have.has(p.h)), theirs().map(productOf)).map(rowOf);
    more.forEach((r) => r.classList.add(OFF));
    list.append(...more);
    rows = [...kept, ...more];
    rounds = Math.ceil(rows.length / PER_PAGE) + 1; // the app's own rows are one of them
  };
  let at = 0;
  const ticked = (r) => !!r.querySelector(TICK)?.checked;
  btn.addEventListener("click", () => {
    if (!rows) choose();
    if (!rows.length) { btn.hidden = true; return; }
    at = (at + 1) % rounds;
    const now = at ? turnOf(rows.length, PER_PAGE, at - 1) : [];
    theirs().forEach((r) => r.classList.toggle(OFF, at > 0 && !ticked(r)));
    rows.forEach((r, i) => r.classList.toggle(OFF, !now.includes(i) && !ticked(r)));
    box.classList.toggle("os26-picks-on", rows.some((r) => !r.classList.contains(OFF)));
    edges();
  });
}

/** What stands in our own list at turn "at": the next three, and whatever is ticked. Exported for scripts/check-swap.mjs. */
export const inView = (n, at, ticked = () => false) => { const now = turnOf(n, PER_PAGE, at); return Array.from({ length: n }, (_, i) => now.includes(i) || ticked(i)); };

/** A machine the app has no list for (data-own, OWN_PICKS in src/data/site.js): ours alone in the app's look, three at a time, with the same
    button as beside the app's rows (the user, 12-24: "缺 换一批"). A row whose tick is taken off stays where it is until the button is pressed, as
    in the app's list (swapAddons): a row that goes away under the finger would move the ones below it, and the next tap would hit another. */
function ownAddons(picks) {
  const at = document.querySelector(".os26-pdp .product__info-container");
  if (!at) return null;
  const box = document.createElement("div"), head = document.createElement("div"), list = document.createElement("div"), rows = picks.map(rowOf);
  box.className = "selleasy-block-product-addon os26-own os26-picks-on";
  head.className = "lb-upsell-ppa-title-cont";
  head.textContent = "Frequently Bought Together"; // the app's own words, which every page's list has
  list.className = "os26-picks";
  list.append(...rows);
  box.append(head, list);
  let turn = 0;
  const draw = () => {
    const on = inView(rows.length, turn, (i) => rows[i].querySelector(TICK).checked), seen = rows.filter((r, i) => on[i]);
    rows.forEach((r, i) => { r.classList.toggle(OFF, !on[i]); r.classList.toggle("os26-first", r === seen[0]); r.classList.toggle("os26-last", r === seen[seen.length - 1]); });
  };
  draw();
  if (rows.length > PER_PAGE) {
    const btn = swapButton();
    btn.addEventListener("click", () => { turn = (turn + 1) % Math.ceil(rows.length / PER_PAGE); draw(); });
    box.append(btn);
  }
  at.append(box);
  return box;
}

/* Ours go in first, one after the other, each looked after by the store's add (cart.js: a lost answer never puts one in
   twice, a refused one says why); then the button that was pressed goes on with the app's ticks and the machine. One that
   does not go in stops it: the machine is not sent without what was ticked, the drawer is drawn anew with what did go in,
   and a line under the list says which is which. What goes in is what was ticked when the button was pressed: until all
   is answered, nothing in the list can be changed. An answer that comes late (onArrival, cart.js) takes the tick off too.
   "Buy it now" and the store's other fast buttons buy the machine alone, so with anything ticked, ours or the app's, they
   go the way of "Add to cart": the ticked ones and the machine, and checkout from the cart. */
const BUY = '#spb__pre-order-button, product-form button[name="add"], .os26-bar-buy';
/* What the press would buy: the machine's version and quantity, the app's list and ours. */
const CHOICES = "variant-selects, variant-radios, product-form select, quantity-input, .selleasy-block-product-addon";
const PAY = ".shopify-payment-button", OURS = `.os26-pick ${TICK}`;
export function withPicks(add, { onArrival = () => {}, refill = () => {} } = {}, root = document) {
  let on = false, through = false, went = [];
  let letGo = () => {}; // the drawer's Check out waits for the machine (below)
  const waiting = new Set(); // options whose add has no known result
  const all = (s) => [...root.querySelectorAll(s)];
  const lock = (yes) => all(CHOICES).forEach((x) => { x.inert = yes; }); // "inert" and not "disabled": the form still reads what is in them
  const note = (into = [], unsure = [], left = null) => { // left null: nothing to say, the line of the press before goes
    root.querySelector(".os26-picks-note")?.remove();
    const list = left && root.querySelector(".os26-picks");
    if (!list) return;
    const p = document.createElement("p");
    p.className = "os26-picks-note";
    p.setAttribute("role", "status");
    for (const [words, names] of [["In your cart now:", into], ["We couldn't confirm, please check your cart:", unsure], ["Not added yet:", [...left, "this machine"]]]) {
      if (!names.length) continue;
      const line = document.createElement("span"), head = document.createElement("b");
      head.textContent = words;
      line.append(head);
      names.forEach((n, i) => { const x = document.createElement("span"); x.textContent = n; line.append(i ? ", " : " ", x); });
      p.append(line);
    }
    list.after(p);
  };
  onArrival((id) => {
    if (!waiting.delete(String(id))) return false;
    for (const x of all(OURS)) if (x.checked && x.dataset.id === String(id)) x.checked = false;
    if (!on) { note(); refill(); }
    return true; // the machine is still to be added: a message, not the cart with its Check out
  });
  root.addEventListener("os26:cart-added", () => letGo());
  root.addEventListener("os26:machine-refused", () => { letGo(); if (went.length) { refill(); note(went, [], []); } went = []; }); // cartux.js: ours are in, the machine is not
  root.addEventListener("click", async (e) => {
    if (through) return;
    const pay = e.target.closest?.(PAY), b = pay || e.target.closest?.(BUY);
    if (!b) return;
    if (on) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (pay) {
      if (!all(TICK).some((x) => x.checked)) return;
      const to = all(BUY).find((x) => x.offsetParent && !x.disabled);
      if (!to) return;
      e.preventDefault(); e.stopImmediatePropagation();
      went = []; note();
      to.click();
      return;
    }
    const picked = all(OURS).filter((x) => x.checked).map((x) => ({ x, h: x.dataset.h, id: x.dataset.id, name: x.dataset.name }));
    if (b.disabled || (b.id !== "spb__pre-order-button" && b.getAttribute("aria-disabled") === "true")) return;
    if (!picked.length && e.isTrusted === false) return; // the app presses the button once more when its own are in: still the same press
    went = []; note(); // what it said was about the press before
    if (!picked.length) return;
    e.preventDefault(); e.stopImmediatePropagation();
    on = true;
    lock(true);
    /* The drawer's Check out waits until the machine itself is in too (oldtheme.js): the theme says so, or why not; 10 s without a word: let go. */
    const whole = new Promise((r) => { letGo = r; });
    root.dispatchEvent(new CustomEvent("os26:cart-adding", { detail: { done: whole, more: true } }));
    let unsure = false;
    for (const p of picked) {
      const ok = await Promise.resolve(add(p.h, Number(p.id), 1, true)).catch(() => null);
      if (ok !== true) { unsure = ok === null; if (unsure) waiting.add(p.id); break; }
      waiting.delete(p.id);
      p.x.checked = false; // it is in the cart: pressing again must not put it in twice
      went.push(p.name);
    }
    lock(false);
    on = false;
    if (went.length < picked.length) {
      letGo();
      root.dispatchEvent(new CustomEvent("os26:add-stopped"));
      const rest = picked.slice(went.length).map((p) => p.name); // the first of them is the one it stopped at
      if (went.length) refill();
      note(went, unsure ? rest.slice(0, 1) : [], unsure ? rest.slice(1) : rest);
      return;
    }
    const off = ["cart-update", "cart-error"].map((name) => globalThis.subscribe?.(name, letGo)); // assets/pubsub.js
    const late = setTimeout(letGo, 10000); whole.then(() => { clearTimeout(late); off.forEach((f) => f?.()); });
    through = true;
    try { b.click(); } finally { through = false; }
  }, true);
}

export function swaps(add, cart) {
  swapPairs();
  let picks = null;
  const data = document.getElementById("os26-picks");
  try { picks = JSON.parse(data?.textContent || "null"); } catch { /* the app's rows stay as they are */ }
  if (!picks?.length) return;
  withPicks(add, cart);
  const own = data.dataset.own === undefined ? null : ownAddons(picks); // it makes room once the app has a list after all
  const ready = () => { const row = document.querySelector(`.os26-pdp ${ROW}:not(.os26-pick)`), box = row?.closest(".selleasy-block-product-addon"); if (box) { const kept = tickedOf(own); own?.remove(); swapAddons(box, picks, kept); } return !!box; };
  if (ready()) return;
  const mo = new MutationObserver(() => { if (ready()) mo.disconnect(); }); // the app draws its rows when it is loaded
  mo.observe(document.querySelector(".os26-pdp") || document.body, { childList: true, subtree: true });
  setTimeout(() => mo.disconnect(), 60000);
}
