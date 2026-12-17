/* Machine product pages of the old theme: the sheet (popup) that shows the team's own sections, the buy bar and the
   add-ons row. Plain script, loaded by snippets/os26-chrome.liquid; styles in pdp.css.
   A section is never copied: it is moved into the sheet while the sheet is open and put back when it closes, so its
   tabs, sliders and calculators keep working and the team keeps editing one section in one place. */
(() => {
  const box = document.querySelector(".os26-pdp .product__info-container");
  if (window.Shopify && window.Shopify.designMode) return;
  if (!box || typeof HTMLDialogElement !== "function") return document.documentElement.classList.add("os26-pdp-off");
  const $ = (sel, root = document) => root.querySelector(sel);
  const seen = (el) => !!el && el.getClientRects().length > 0;

  /* ---------- sheet ---------- */
  const sheet = document.createElement("dialog");
  sheet.className = "os26-sheet";
  sheet.innerHTML = '<div class="os26-sheet-head"><p id="os26-sheet-title"></p><button type="button" class="os26-sheet-x" aria-label="Close">×</button></div><div class="os26-sheet-body" tabindex="-1"></div>';
  sheet.setAttribute("aria-labelledby", "os26-sheet-title");
  document.body.append(sheet);
  const body = $(".os26-sheet-body", sheet);
  let homes = [];
  // "key" of a section in the template ("one_tab_feature_TD6JhT") → its element on the page
  const section = (key) => document.querySelector(`.shopify-section[id$="__${CSS.escape(key)}"]`);
  const byAnchor = (id) => document.getElementById(id)?.closest(".shopify-section");

  function open(title, sections, part) {
    const list = sections.filter(Boolean);
    if (!list.length) return false;
    $("#os26-sheet-title", sheet).textContent = title;
    homes = list.map((el) => { const mark = document.createComment("os26-sheet"); el.before(mark); body.append(el); return [mark, el]; });
    sheet.showModal();
    document.documentElement.classList.add("os26-sheet-open");
    body.scrollTop = 0;
    body.focus({ preventScroll: true });
    // sliders and tabs measured themselves while hidden
    window.dispatchEvent(new Event("resize"));
    for (const s of body.querySelectorAll(".swiper, .swiper-container")) s.swiper?.update();
    const target = part && part(body);
    if (target) body.scrollTop = target.getBoundingClientRect().top - body.getBoundingClientRect().top - 16;
    return true;
  }
  sheet.addEventListener("close", () => {
    for (const v of body.querySelectorAll("video")) v.pause();
    for (const [mark, el] of homes) mark.replaceWith(el); // an embedded player stops by itself when it is moved
    homes = [];
    document.documentElement.classList.remove("os26-sheet-open");
  });
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet || e.target.closest(".os26-sheet-x")) sheet.close();
  });

  const keys = (el) => (el.dataset.os26Sections || "").split(",").map((s) => s.trim()).filter(Boolean);
  const openCard = (card) => open(card.dataset.os26Title, keys(card).map(section));
  document.addEventListener("click", (e) => {
    const card = e.target.closest("[data-os26-sections]");
    if (card && openCard(card)) return e.preventDefault();
    const row = e.target.closest("[data-os26-anchor]");
    if (row && !sheet.open) {
      const n = Number(row.dataset.os26Part);
      const part = (root) => (n >= 0 ? root.querySelectorAll(".one-block-item")[n] : null);
      if (open(row.dataset.os26Title, [byAnchor(row.dataset.os26Anchor)], part)) e.preventDefault();
    }
  });
  // a link to a part that lives behind a card ("#Speed & Motion") opens that card
  const hashCard = (hash) => {
    let id = "";
    try { id = decodeURIComponent(hash.slice(1)); } catch { return false; } // "#50%"
    const home = id && byAnchor(id);
    if (!home || seen(home) || sheet.open) return false;
    const card = [...document.querySelectorAll("[data-os26-sections]")].find((c) => keys(c).some((k) => section(k) === home));
    return !!card && open(card.dataset.os26Title, keys(card).map(section), () => document.getElementById(id));
  };
  window.addEventListener("hashchange", () => hashCard(location.hash));
  // the same link a second time changes no address, so the click itself counts
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link && hashCard(link.getAttribute("href"))) e.preventDefault();
  });
  hashCard(location.hash);

  /* ---------- add-ons: the app's list opens from one row ---------- */
  const addons = box.querySelector('[id*="selleasy_lb_upsell"]');
  const addonsRow = $("[data-os26-addons]", box);
  if (addons && addonsRow) {
    const count = $("small", addonsRow);
    const refresh = () => {
      const cards = addons.querySelectorAll("lb-product-card").length;
      addonsRow.hidden = !cards;
      const picked = addons.querySelectorAll('input[type="checkbox"]:checked').length;
      count.textContent = picked ? `${picked} selected` : `${cards} popular add-ons`;
    };
    new MutationObserver(refresh).observe(addons, { childList: true, subtree: true });
    addons.addEventListener("change", refresh);
    addonsRow.addEventListener("click", () => {
      const on = addons.classList.toggle("os26-open");
      addonsRow.setAttribute("aria-expanded", String(on));
    });
    refresh();
  }

  /* ---------- the older pages' spec table: first rows, then a button ---------- */
  for (const table of document.querySelectorAll('.shopify-section[id*="__specs_"] .table__boix')) {
    const heads = [...(table.querySelector("tr")?.cells || [])];
    const plain = (s) => ` ${s.toLowerCase().replace(/onelaser|[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim()} `;
    const own = heads.findIndex((th, i) => i && plain($("h1", box).textContent).includes(plain(th.textContent)));
    if (heads.length > 3 && own > 0) {
      for (const tr of table.rows || table.querySelectorAll("tr")) {
        if (tr.cells.length === heads.length) [...tr.cells].forEach((td, i) => td.classList.toggle("os26-other", i > 0 && i !== own));
      }
    }
    if (table.scrollHeight < 900) continue;
    const more = document.createElement("button");
    more.type = "button";
    more.className = "os26-fold-btn";
    more.textContent = "See all specs";
    table.classList.add("os26-fold");
    table.after(more);
    more.addEventListener("click", () => { table.classList.remove("os26-fold"); more.remove(); table.focus({ preventScroll: true }); });
  }

  /* ---------- buy bar ---------- */
  const bar = $(".os26-bar");
  if (bar) {
    document.body.append(bar);
    const buy = $(".os26-bar-buy", bar);
    const price = $("b", bar);
    const name = $("span", bar);
    // the preorder app swaps the theme's button for its own; whichever the buyer can see is the real one
    const real = () => [$("#spb__pre-order-button", box), $('button[name="add"]', box)].find(seen);
    const refresh = () => {
      const now = box.querySelector('[id^="price-"] .price--on-sale .price-item--last') || box.querySelector('[id^="price-"] .price__regular .price-item');
      if (now) price.textContent = now.textContent.trim();
      const picked = box.querySelector("variant-selects input:checked");
      name.textContent = picked ? picked.value : bar.dataset.name;
      const b = real();
      const off = !b || b.disabled || b.getAttribute("aria-disabled") === "true";
      buy.disabled = off;
      const says = b ? b.textContent.trim() : "";
      buy.textContent = off && says ? says : /pre-?order/i.test(says) ? "Pre-order" : "Add to Cart";
    };
    buy.addEventListener("click", () => real()?.click());
    $(".os26-bar-text", bar).addEventListener("click", () => (box.querySelector("variant-selects") || box).scrollIntoView({ behavior: "smooth", block: "center" }));
    let timer = 0;
    new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(refresh, 120); }).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "class", "checked"] });
    box.addEventListener("change", () => setTimeout(refresh, 120));
    const place = () => {
      const b = real();
      const r = b && b.getBoundingClientRect();
      bar.classList.toggle("on", !!r && (r.bottom < 60 || r.top > window.innerHeight - 20));
    };
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    const settle = () => { refresh(); place(); };
    settle();
    for (const ms of [600, 1500, 3500]) setTimeout(settle, ms); // the preorder app draws its button late
  }
})();
