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
const ROW = ".lb-upsell-ppa-card-product", TICK = "input.lb-spc-details-checkbox", OFF = "os26-off", PER_PAGE = 3;
const plain = (s) => (s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const fileOf = (u) => (u || "").split("?")[0].split("/").pop().replace(/_\d+x\d*(?=\.\w+$)/, "");

/** What the button goes on with: ours without what the app already offers; an accessory, a sheet, an accessory… */
export function poolOf(picks, shown) {
  const names = new Set(shown.map((x) => plain(x.name)).filter(Boolean)), files = new Set(shown.map((x) => fileOf(x.img)).filter(Boolean));
  const handles = new Set(shown.map((x) => x.handle).filter(Boolean));
  const rest = picks.filter((p) => !handles.has(p.h) && !names.has(plain(p.title)) && !files.has(fileOf(p.img)));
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
  for (const a of row.querySelectorAll("a")) a.href = p.url;
  $(".lb-spc-details-name").textContent = p.name;
  $(TICK).setAttribute("aria-label", p.name);
  $(TICK).dataset.h = p.h;
  const price = $(".money"), foot = $(".lb-spc-details-btm");
  let v = p.v[0];
  const show = () => { price.textContent = v[3]; $(TICK).dataset.id = v[0]; };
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

/* An app's row as its product: by handle, which the app keeps on the row's own element; by the store's words and the picture
   in case it stops doing so. */
const productOf = (r) => { const i = r.querySelector("img"); return { handle: r.querySelector("lb-product-card")?.product?.handle, name: storeWords(r.querySelector(".lb-spc-details-name")), img: i?.src }; };

/** The button, and our rows. They are chosen when it is first pressed: the app fills its rows some time after it has put them there
    (12-22: read too early, three of its products came up a second time). */
function swapAddons(box, picks) {
  const theirs = () => [...box.querySelectorAll(`${ROW}:not(.os26-pick)`)];
  const list = document.createElement("div");
  list.className = "os26-picks";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "os26-swap";
  btn.innerHTML = `${SWAP_ICON}<span>Show others</span>`;
  box.append(list, btn);
  let rows = null, rounds = 1;
  const choose = () => {
    const pool = poolOf(picks, theirs().map(productOf));
    rows = pool.map(rowOf);
    rows.forEach((r) => r.classList.add(OFF));
    list.append(...rows);
    rounds = Math.ceil(pool.length / PER_PAGE) + 1; // the app's own rows are one of them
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
    const seen = [...box.querySelectorAll(`${ROW}:not(.${OFF})`)];
    box.classList.toggle("os26-picks-on", rows.some((r) => !r.classList.contains(OFF)));
    [...theirs(), ...rows].forEach((r) => { r.classList.toggle("os26-first", r === seen[0]); r.classList.toggle("os26-last", r === seen[seen.length - 1]); });
  });
}

/* Ours go in first, one after the other, each looked after by the store's add (cart.js: a lost answer never puts one in
   twice, a refused one says why); then the button that was pressed goes on with the app's ticks and the machine. One that
   does not go in stops it: the machine is not sent without what was ticked. */
const BUY = '#spb__pre-order-button, product-form button[name="add"], .os26-bar-buy';
export function withPicks(add, root = document) {
  let on = false, through = false;
  root.addEventListener("click", async (e) => {
    const b = e.target.closest?.(BUY);
    if (!b || through) return;
    if (on) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const picked = [...root.querySelectorAll(`.os26-pick ${TICK}`)].filter((x) => x.checked);
    if (!picked.length || b.disabled || (b.id !== "spb__pre-order-button" && b.getAttribute("aria-disabled") === "true")) return;
    e.preventDefault(); e.stopImmediatePropagation();
    on = true;
    let all = true;
    for (const x of picked) {
      const ok = await Promise.resolve(add(x.dataset.h, Number(x.dataset.id), 1, true)).catch(() => null);
      if (ok !== true) { all = false; break; }
      x.checked = false; // it is in the cart: pressing again must not put it in twice
    }
    on = false;
    if (!all) { root.dispatchEvent(new CustomEvent("os26:add-stopped")); return; }
    through = true;
    try { b.click(); } finally { through = false; }
  }, true);
}

export function swaps(add) {
  swapPairs();
  let picks = null;
  try { picks = JSON.parse(document.getElementById("os26-picks")?.textContent || "null"); } catch { /* the app's rows stay as they are */ }
  if (!picks?.length) return;
  withPicks(add);
  const ready = () => { const row = document.querySelector(`.os26-pdp ${ROW}`), box = row?.closest(".selleasy-block-product-addon"); if (box) swapAddons(box, picks); return !!box; };
  if (ready()) return;
  const mo = new MutationObserver(() => { if (ready()) mo.disconnect(); }); // the app draws its rows when it is loaded
  mo.observe(document.querySelector(".os26-pdp") || document.body, { childList: true, subtree: true });
  setTimeout(() => mo.disconnect(), 60000);
}
