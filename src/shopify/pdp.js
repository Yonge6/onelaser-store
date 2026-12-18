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
  let moved = []; // parts of a section a card put first, with the mark of their place
  // "key" of a section in the template ("one_tab_feature_TD6JhT") → its element on the page
  const section = (key) => document.querySelector(`.shopify-section[id$="__${CSS.escape(key)}"]`);
  const byAnchor = (id) => document.getElementById(id)?.closest(".shopify-section");

  // put every moved section back and drop the popups' own content; on close, and again before each opening, because the
  // close event comes late (or, in a tab in the background, not at all) and a quick second tap must not find the old one
  function restore() {
    for (const [mark, el] of moved.reverse()) mark.replaceWith(el);
    moved = [];
    for (const [mark, el] of homes) mark.replaceWith(el); // an embedded player stops by itself when it is moved
    homes = [];
    for (const el of document.querySelectorAll(".os26-doc, .os26-zoom-big, .os26-answer")) el.remove();

  }
  /* A card's popup answers first: its sentence and key facts (settings "lead" and "facts" of the card), then only the
     part of the team's section the card is about; the rest of that section folds away behind one button. */
  const answer = (card) => {
    const lead = card?.dataset.os26Lead;
    const facts = (card?.dataset.os26Facts || "").split("|").map((s) => s.trim()).filter(Boolean);
    if (!lead && !facts.length) return null;
    const box = document.createElement("div");
    box.className = "os26-answer";
    if (lead) { const p = document.createElement("p"); p.className = "os26-answer-lead"; p.textContent = lead; box.append(p); }
    if (facts.length) {
      const ul = document.createElement("ul");
      ul.className = "os26-answer-facts";
      for (const f of facts) { const li = document.createElement("li"); li.textContent = f; ul.append(li); }
      box.append(ul);
    }
    return box;
  };
  // the part alone: every sibling on the way from the part up to its section folds away
  const FOLDABLE = ".tech-showcase__card, .tech-showcase__video-block, .tech-showcase__banner, .tech-showcase__bottom-wrapper";
  /* The whole section shows, open (the user, 12-17: "展开"), with the part the card is about first: on the way up from
     the part to its section, each piece moves to the front of its row, still inside the section (so it keeps its
     look), and goes back to its place when the popup closes. */
  const focusOn = (target) => {
    const sec = target.closest(".shopify-section");
    if (!sec || !target.matches(FOLDABLE)) return false;
    for (let el = target; el && el !== sec; el = el.parentElement) {
      const first = [...el.parentElement.children].find((c) => !c.matches("style, script, link"));
      if (!first || first === el) continue;
      const mark = document.createComment("os26-part");
      el.before(mark);
      moved.push([mark, el]);
      el.parentElement.insertBefore(el, first);
    }
    return true;
  };
  /* Each popup has the size of what it shows (the user, 12-17: "popups are rough, they must fit the page"): the
     page's own sections wide, a policy or story at reading width, the support choices as a small card, a form tall. */
  function open(title, sections, part, card, size = "") {
    const list = sections.filter(Boolean);
    if (!list.length) return false;
    if (sheet.open) sheet.close();
    restore();
    $("#os26-sheet-title", sheet).textContent = title;
    sheet.dataset.size = size;
    const head = answer(card);
    if (head) body.append(head);
    // a section of the page goes back to its place on close; a popup's own content (not on the page yet) is just shown
    homes = list.flatMap((el) => {
      if (!el.isConnected) return body.append(el), [];
      const mark = document.createComment("os26-sheet");
      el.before(mark);
      body.append(el);
      return [[mark, el]];
    });
    sheet.showModal();
    // everything in an open popup loads at once, not only as it is scrolled to
    for (const img of body.querySelectorAll('img[loading="lazy"]')) img.loading = "eager";
    document.documentElement.classList.add("os26-sheet-open");
    body.scrollTop = 0;
    body.focus({ preventScroll: true });
    // sliders and tabs measured themselves while hidden
    window.dispatchEvent(new Event("resize"));
    for (const s of body.querySelectorAll(".swiper, .swiper-container")) s.swiper?.update();
    // pictures above the part load late and push it down: hold it in place until the reader moves
    const target = part && part(body);
    // with an answer on top, the part shows alone right under it; without one, the popup scrolls to the part
    if (target && head && (focusOn(target) || target.matches(".tab-item, .main-tab-header"))) return true;
    if (target) {
      const hold = () => { body.scrollTop += target.getBoundingClientRect().top - body.getBoundingClientRect().top - 16; };
      hold();
      const watch = new ResizeObserver(hold);
      for (const el of body.children) watch.observe(el);
      const stop = () => watch.disconnect();
      for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) sheet.addEventListener(type, stop, { once: true, passive: true });
      sheet.addEventListener("close", stop, { once: true });
      setTimeout(stop, 4000);
    }
    return true;
  }
  sheet.addEventListener("close", () => {
    for (const v of body.querySelectorAll("video")) v.pause();
    restore();
    document.documentElement.classList.remove("os26-sheet-open");
  });
  sheet.addEventListener("cancel", (e) => { if (sheet.dataset.os26Busy) e.preventDefault(); }); // Esc while adding to the cart
  sheet.addEventListener("click", (e) => {
    if (sheet.dataset.os26Busy) return; // adding to the cart: the popup stays until it is done
    if (e.target === sheet || e.target.closest(".os26-sheet-x")) {
      sheet.close();
      restore(); // at once: the close event may come later
    }
  });

  const keys = (el) => (el.dataset.os26Sections || "").split(",").map((s) => s.trim()).filter(Boolean);
  // a card about one part of a section names that part's own heading; a part on a tab gets its tab opened
  const PARTS = ".tech-showcase__card, .tech-showcase__video-block, .tech-showcase__banner, .tech-showcase__bottom-wrapper, .main-tab-header";
  const partOf = (words) => words && ((root) => {
    // a translated page keeps each heading's English words (data-os26-en, src/shopify/pagetext.js)
    const has = (el) => (el.dataset.os26En || el.textContent).replace(/\s+/g, " ").trim().startsWith(words);
    const hit = [...root.querySelectorAll(".tab-item, h2, h3, h4, .tech-showcase__badge")].find(has);
    if (hit?.matches(".tab-item")) hit.click();
    return hit && (hit.closest(PARTS) || hit);
  });
  // sections that are on the page already (the core selling points) are not taken off it: the reader is taken there
  const onPage = (list) => list.length > 0 && list.every((el) => el && seen(el) && !body.contains(el));
  const goTo = (list, part) => {
    const target = (part && list.map(part).find(Boolean)) || list[0];
    // pictures above it load late and push it down: jump, then hold it in place until the reader moves (as in the sheet)
    const hold = () => window.scrollBy(0, target.getBoundingClientRect().top - 140);
    hold();
    const watch = new ResizeObserver(hold);
    watch.observe(document.getElementById("MainContent") || document.body);
    const stop = () => watch.disconnect();
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(type, stop, { once: true, passive: true });
    setTimeout(stop, 4000);
    return true;
  };
  const show = (title, list, part, card) => (onPage(list) ? goTo(list, part) : open(title, list, part, card));
  const openCard = (card) => show(card.dataset.os26Title, keys(card).map(section), partOf(card.dataset.os26Part), card);
  // a core tile's video loads only when the tile comes near, plays while it is in view, and not at all for readers who
  // asked their device for less motion (they see the picture under it)
  const clips = [...document.querySelectorAll("video[data-os26-src]")];
  if (clips.length && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const look = new IntersectionObserver((seenNow) => {
      for (const { target: v, isIntersecting } of seenNow) {
        if (isIntersecting) {
          if (!v.src) v.src = v.dataset.os26Src;
          v.play().then(() => v.classList.add("os26-on"), () => {});
        } else v.pause();
      }
    }, { rootMargin: "200px 0px" });
    clips.forEach((v) => look.observe(v));
  }
  document.addEventListener("click", (e) => {
    const card = e.target.closest("[data-os26-sections]");
    if (card && openCard(card)) return e.preventDefault();
    const row = e.target.closest("[data-os26-anchor]");
    if (row && !sheet.open) {
      const n = Number(row.dataset.os26Part);
      const part = (root) => (n >= 0 ? root.querySelectorAll(".one-block-item")[n] : null);
      if (show(row.dataset.os26Title, [byAnchor(row.dataset.os26Anchor)], part)) e.preventDefault();
    }
  });
  // a link to a part that lives behind a card ("#Speed & Motion") opens that card
  const hashCard = (hash) => {
    let id = "";
    try { id = decodeURIComponent(hash.slice(1)); } catch { return false; } // "#50%"
    const home = id && byAnchor(id);
    if (!home || seen(home) || sheet.open) return false;
    const card = [...document.querySelectorAll("[data-os26-sections]")].find((c) => keys(c).some((k) => section(k) === home));
    return !!card && open(card.dataset.os26Title, keys(card).map(section), () => document.getElementById(id), null);
  };
  window.addEventListener("hashchange", () => hashCard(location.hash));
  // the same link a second time changes no address, so the click itself counts
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link && hashCard(link.getAttribute("href"))) e.preventDefault();
  });
  hashCard(location.hash);

  /* ---------- the features picture: its words are small on a phone, so a tap shows it large ---------- */
  const zoomKeys = [...document.querySelectorAll(".os26-hl[data-zoom]")].flatMap((hl) => hl.dataset.zoom.split(",")).map((s) => s.trim()).filter(Boolean);
  for (const key of zoomKeys) {
    const box = $(".main-combination-images", section(key) || undefined);
    const pics = box ? [...box.querySelectorAll("img")] : [];
    const pic = pics.find(seen) || pics.at(-1);
    if (!pic) continue;
    const spot = document.createElement("button");
    spot.type = "button";
    spot.className = "os26-zoom";
    spot.innerHTML = "<span>Tap to zoom in</span>";
    box.classList.add("os26-zoomable");
    box.append(spot);
    spot.addEventListener("click", () => {
      const big = document.createElement("div");
      big.className = "os26-zoom-big";
      const img = new Image();
      img.alt = pic.alt;
      img.src = pic.src.replace(/([?&]width=)\d+/, "$12000");
      big.append(img);
      if (!open("All features at a glance", [big])) big.remove();
    });
  }

  /* ---------- returns, warranty, support: one popup each ---------- */
  // returns and warranty show the official pages' own words, read on the tap, so they always say what the policy says
  const pages = new Map();
  const readPage = (url, sel) => {
    if (!pages.has(url)) pages.set(url, fetch(url, { credentials: "same-origin" }).then((r) => (r.ok ? r.text() : Promise.reject(r.status))));
    return pages.get(url).then((html) => {
      const part = new DOMParser().parseFromString(html, "text/html").querySelector(sel);
      if (!part || !part.textContent.trim()) throw new Error("no text");
      part.querySelectorAll("script, style, iframe, form, noscript").forEach((el) => el.remove());
      // a whole page's content keeps no id of its own: the product page has a #MainContent already
      if (part.id) { part.removeAttribute("id"); part.classList.add("os26-doc-page"); }
      return document.importNode(part, true);
    });
  };
  const openPanel = (title, panel, size) => {
    if (!open(title, [panel], null, null, size)) return panel.remove(), false;
    return true;
  };
  document.addEventListener("click", (e) => {
    const row = e.target.closest("[data-os26-doc], [data-os26-help]");
    if (!row || sheet.open || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const panel = document.createElement("div");
    panel.className = "os26-doc";
    if (row.hasAttribute("data-os26-help")) {
      const tpl = $("template.os26-help", box);
      if (!tpl) return;
      panel.append(tpl.content.cloneNode(true));
    } else {
      panel.innerHTML = '<div class="os26-doc-wait" role="status" aria-label="Loading…"><i></i><i></i><i></i><i></i><i></i></div>';
      readPage(row.href, row.dataset.os26Doc).then(
        (part) => panel.replaceChildren(part, more(row)),
        () => { if (sheet.open) location.href = row.href; } // the page could not be read: go to it instead
      );
    }
    if (openPanel(row.dataset.os26Title, panel, row.hasAttribute("data-os26-help") ? "compact" : "read")) e.preventDefault();
  });
  const more = (row) => {
    const a = document.createElement("a");
    a.className = "os26-doc-more";
    a.href = row.href;
    a.textContent = "Open the full page";
    return a;
  };

  /* ---------- the page's other links to our own pages open in a popup too, never a new tab (the user, 12-17) ---------- */
  const POLICY = { doc: ".shopify-policy__body", warranty: ".shopify-section[id$='__main'] .rte" };
  const asDoc = (a, title, sel) => { a.dataset.os26Doc = sel; a.dataset.os26Title = title; a.removeAttribute("target"); };
  const asHelp = (a, title) => { a.setAttribute("data-os26-help", ""); a.dataset.os26Title = title; a.removeAttribute("target"); };
  const asFrame = (a, title) => { a.setAttribute("data-os26-frame", ""); a.dataset.os26Title = title; a.removeAttribute("target"); };
  // a call with an engineer: the site's own booking popup with its live calendar (src/shopify/entry.jsx, "book")
  const asBook = (a) => { a.setAttribute("data-os26-book", ""); a.removeAttribute("target"); };
  const isCall = (a) => /\/pages\/sales-consultation/.test(a.getAttribute("href"));
  const words = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();
  // "Choose the next step": a call with an engineer opens the booking popup; customer stories show that page's own
  // content (its videos play in the popup). The shop forbids its pages inside a frame (frame-ancestors 'none').
  for (const card of document.querySelectorAll(".decision-card")) {
    card.querySelectorAll('a[href^="/pages/"]').forEach((a) => (isCall(a) ? asBook(a) : asDoc(a, words(card.querySelector(".decision-card__title")), "#MainContent")));
  }
  // the four lines under the pictures: the call page in a frame, support and warranty like the buy box's own lines
  for (const a of document.querySelectorAll(".icontext__item a[href]")) {
    const href = a.getAttribute("href");
    if (isCall(a)) asBook(a);
    else if (/\/pages\/warranty-policy/.test(href)) asDoc(a, words(a), POLICY.warranty);
    else if (/\/pages\/contact-us/.test(href)) asHelp(a, words(a));
    else if (/^https?:/.test(href) && !href.includes(location.hostname)) asFrame(a, words(a)); // the brochure form, another site
  }
  /* ---------- the total to get running, and what the machine needs on day one ----------
     From marketing's page (the user, 12-17: "三点都加"). The total adds the price and the freight the page itself shows,
     so it follows the chosen option; "What you need to run it" lists the rest with the store's live prices (Hydra Gen2:
     the facts below are the Hydra Gen2 ones). */
  const usdIn = (el) => { const m = (el?.textContent || "").match(/\$\s?([\d,]+(?:\.\d+)?)/); return m ? Number(m[1].replace(/,/g, "")) : null; };
  const usd = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const priceShown = () => [...box.querySelectorAll('[id^="price-"] .price-item--last, [id^="price-"] .price__regular .price-item')].find(seen);
  const freightShown = () => box.querySelector(".ol-shipping-cost__value");
  // the list itself: the store's prices, read when it opens (Hydra Gen2)
  const PARTS_OF = {
    chiller: "onelaser-industrial-chiller-for-hydra-laser-engraver",
    filter: "filtrabox-micro",
    rotary: "multi-function-rotary-axis-57-motor",
    lightburn: "lightburn-software-pro-license-key",
  };
  // a part's price and the variant to put in the cart (the first one in stock; none when it is sold out)
  const infoOf = (handle) => fetch("/products/" + handle + ".js").then((r) => (r.ok ? r.json() : null)).then((p) => {
    if (!p) return null;
    const v = (p.variants || []).find((x) => x.available);
    return { price: (v || p).price / 100, id: v?.id || null };
  }, () => null);
  const priceOf = (handle) => infoOf(handle).then((i) => (i ? i.price : null));
  /* <cart-math> Plain functions, run on their own by scripts/check-needs-cart.mjs (gpt-review 12-18, blocked twice).
     pickVariant: the variant the ticked options name, in their order (or the form's, while nothing is ticked); null when
       none matches, and then nothing is counted or drawn again until the choice changes.
     stillToAdd: what of a purchase is not in the cart yet, from the cart before it started and the cart now, so a
       second try after a failed or unanswered one adds only what is missing, never the same part twice. */
  const pickVariant = (variants, picked, formId) => (variants || []).find((x) => picked.length && picked.length === (x.options || []).length && picked.every((p, i) => x.options[i] === p))
    || (picked.length ? null : (variants || []).find((x) => String(x.id) === String(formId))) || null;
  const stillToAdd = (want, before, now) => want.map((w) => ({ id: w.id, quantity: w.qty - Math.max(0, (now[w.id] || 0) - (before[w.id] || 0)) })).filter((x) => x.quantity > 0);
  /* The cart before an unfinished purchase, kept per item: an item already counted keeps its first "before" when the
     buyer ticks something else and tries again (or reloads the page), a new item is counted from the cart now. */
  const mergeBefore = (before, ids, now) => { const b = { ...(before || {}) }; for (const id of ids) if (!(id in b)) b[id] = now[id] || 0; return b; };
  /* One try of a purchase. io: before (kept from an unfinished try, or null), cart() -> { variantId: qty } or null,
     addParts(items) -> "ok" | "unknown" | "failed", buyMachine(qty) -> true when the page's own button was pressed for
     exactly qty machines, save(before or null). Answers what happened; nothing is sent when the cart cannot be read. */
  const runPurchase = async (plan, io) => {
    const now = await io.cart();
    if (!now) return "no-cart";
    const before = mergeBefore(io.before, [plan.machine.id, ...plan.parts.map((p) => p.id)], now);
    io.save(before);
    const parts = stillToAdd(plan.parts, before, now);
    if (parts.length) {
      const r = await io.addParts(parts);
      if (r !== "ok") return r;
    }
    const machine = stillToAdd([plan.machine], before, now)[0]?.quantity || 0;
    if (!machine) { io.save(null); return "done"; }
    return (await io.buyMachine(machine)) ? "machine" : "page-changed";
  };
  /* </cart-math> */
  const deliveryBox = box.querySelector(".ol-delivery");
  const hydraGen2 = /\/products\/hydra-\d+-gen-2/.test(location.pathname);
  /* One count for the box and the list (gpt-review 12-18): the machine's price comes from the store by the variant the
     form will add (never the price on screen, which lags a moment behind a switch), times the quantity; a Hybrid's
     chiller is required, one per machine. A price the store has not given yet (still loading, or failed) is no price:
     no subtotal is shown until it is known, and a failed one is asked for again. Freight is the page's own flat rate for
     one machine; for more than one it is left to checkout. */
  const variantId = () => box.querySelector('form[action*="/cart/add"] input[name="id"]')?.value || "";
  const quantity = () => Math.max(1, parseInt(box.querySelector('input[name="quantity"]')?.value, 10) || 1);
  let product = null; // the store's own record of this product: variants with id, title and price
  const productOnce = (() => { let p; return () => (p ||= fetch(location.pathname.replace(/\/$/, "") + ".js").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => { product = j; if (!j) p = null; return j; })); })();
  // the cart before a purchase started from the "what you need" list, until the cart shows all of it; kept in the tab
  // so a reload and a new try still add only what is missing
  const BEFORE_KEY = "os26-needs-before:" + location.pathname;
  const needsBefore = () => { try { const k = JSON.parse(sessionStorage.getItem(BEFORE_KEY) || "null"); return k && Date.now() - k.at < 36e5 ? k.before : null; } catch { return null; } };
  const keepBefore = (before) => { try { if (before) sessionStorage.setItem(BEFORE_KEY, JSON.stringify({ before, at: Date.now() })); else sessionStorage.removeItem(BEFORE_KEY); } catch { /* private mode: kept for this page only */ } };
  const known = {}; // part handle -> price, once the store gave it
  const asking = {};
  const tries = {};
  const ask = (handle, then) => {
    if (handle in known || asking[handle]) return;
    tries[handle] = (tries[handle] || 0) + 1;
    asking[handle] = priceOf(handle).then((n) => {
      if (n != null) { known[handle] = n; delete asking[handle]; then(); return; }
      // failed: asked again a few times; after that the box stays hidden until the list is opened (which asks again)
      if (tries[handle] < 3) setTimeout(() => { delete asking[handle]; ask(handle, then); }, 4000);
      else delete asking[handle];
    });
  };
  const count = (then) => {
    // the options ticked right now (they change on the click; the form's variant id follows a moment later)
    const picked = [...box.querySelectorAll("variant-selects input:checked")].map((i) => i.value);
    // not loaded yet: load, then count again; loaded but no variant matches: nothing, until the choice changes
    if (!product) { productOnce().then((j) => j && then()); return null; }
    const v = pickVariant(product.variants, picked, variantId());
    if (!v) return null;
    const qty = quantity();
    const hybrid = /hybrid/i.test(v.title || "");
    const chiller = hydraGen2 && hybrid ? (PARTS_OF.chiller in known ? known[PARTS_OF.chiller] : (ask(PARTS_OF.chiller, then), null)) : 0;
    const sEl = freightShown();
    const s = sEl ? (usdIn(sEl) ?? (/free/i.test(sEl.textContent) ? 0 : null)) : null;
    const machine = (v.price / 100) * qty;
    const ready = chiller != null && s != null;
    return { id: v.id, title: v.title === "Default Title" ? "" : v.title, qty, hybrid, machine, chiller: chiller == null ? null : chiller * qty, freight: qty > 1 ? null : s, ready,
      sum: ready ? machine + chiller * qty + (qty > 1 ? 0 : s) : null };
  };
  if (deliveryBox && freightShown()) {
    const total = document.createElement("div");
    total.className = "os26-total";
    total.hidden = true;
    total.innerHTML = '<p class="os26-total-head">Cost to get up and running</p>'
      + '<p class="os26-total-row"><span>Machine</span><b data-k="m"></b></p>'
      + '<p class="os26-total-row"><span>Freight shipping</span><b data-k="s"></b></p>'
      + '<p class="os26-total-row" data-row="c" hidden><span>Water chiller (Hybrid)</span><b data-k="c"></b></p>'
      + '<p class="os26-total-row os26-total-sum"><span data-k="tl">Subtotal</span><b data-k="t"></b></p>'
      + '<p class="os26-total-note"><span>Tax is calculated at checkout.</span></p>';
    if (hydraGen2) {
      const more = document.createElement("button");
      more.type = "button";
      more.className = "os26-total-more";
      more.textContent = "See what you need to run it";
      total.querySelector(".os26-total-note").append(more);
    }
    const paint = () => {
      const c = count(paint);
      // nothing shown until every required price is known: never a subtotal that is short
      total.hidden = !c || !c.ready;
      if (total.hidden) return;
      const put = (k, v) => { const b = total.querySelector('[data-k="' + k + '"]'); if (b.textContent !== v) b.textContent = v; };
      put("m", (c.qty > 1 ? c.qty + " × " : "") + usd(c.machine / c.qty));
      put("s", c.freight == null ? "Calculated at checkout" : c.freight ? usd(c.freight) : "Free");
      total.querySelector('[data-row="c"]').hidden = !c.chiller;
      if (c.chiller) put("c", usd(c.chiller));
      put("tl", c.freight == null ? "Subtotal before freight" : "Subtotal");
      put("t", usd(c.sum));
    };
    deliveryBox.after(total);
    paint();
    const later = () => requestAnimationFrame(paint);
    const watch = new MutationObserver(later);
    for (const el of [box.querySelector('[id^="price-"]'), deliveryBox]) if (el) watch.observe(el, { subtree: true, childList: true, characterData: true });
    // the variant id and the quantity are form values: a change to them is not a change to the page
    box.addEventListener("change", later);
    box.addEventListener("input", later);
    box.addEventListener("click", (e) => { if (e.target.closest("quantity-input button, variant-selects")) setTimeout(paint, 60); });
  }
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest(".os26-total-more");
    if (!btn || sheet.open || btn.disabled) return;
    btn.disabled = true;
    try {
      await productOnce();
      const [chillerInfo, ...others] = await Promise.all([PARTS_OF.chiller, PARTS_OF.filter, PARTS_OF.rotary, PARTS_OF.lightburn].map(infoOf));
      if (chillerInfo) known[PARTS_OF.chiller] = chillerInfo.price;
      let c = count(() => {});
      if (c?.hybrid && c.chiller == null) c = count(() => {});
      const noChiller = c?.hybrid && !chillerInfo?.id; // required, but it cannot be put in the cart from here now
      if (!c || sheet.open) return;
      const [filterInfo, rotaryInfo, lightburnInfo] = others;
      const [filter, rotary, lightburn] = others.map((i) => i?.price ?? null);
      // what can go into the cart from here (the user, 12-18: "在这里就可以加购物车"): the machine always, a Hybrid's
      // chiller ticked (one per machine; an owner who has one unticks it), the optional parts when ticked. The FiltraBox
      // stays out: which model fits is a question for us.
      const pick = (info, on, qty) => (info?.id ? { id: info.id, price: info.price, on, qty } : null);
      const panel = document.createElement("div");
      panel.className = "os26-doc os26-needs";
      const rows = [
        [c.title || words($("h1", box)), c.qty > 1 ? "Your selected machine × " + c.qty + "." : "Your selected machine.", usd(c.machine), "Required", { machine: true }],
        c.hybrid
          ? ["Cooling", "The glass CO₂ tube requires a water chiller, sold separately. OneLaser chiller:", c.chiller != null ? usd(c.chiller) : "", "Required", pick(chillerInfo, true, c.qty)]
          : ["Cooling", "The RF tube is air-cooled. Nothing to add.", "$0", "Built in"],
        ["Ventilation", "An exhaust fan and duct come with the machine for venting outdoors.", "$0", "Included"],
        ["Indoor filtration", "Can't vent outdoors? Filter fumes indoors with a FiltraBox.", filter ? "FiltraBox from " + usd(filter) : "", "Optional"],
        ["Rotary", "For tumblers, cups, and bottles via the 4-pin rotary port.", rotary ? usd(rotary) : "", "Optional", pick(rotaryInfo, false, 1)],
        ["Software", "Works with LightBurn, RDWorks, and MakerBoost AI. LightBurn Pro license.", lightburn ? usd(lightburn) : "", "Optional", pick(lightburnInfo, false, 1)],
        ["Freight shipping", "Flat-rate crated delivery within the contiguous U.S.", c.freight == null ? "Calculated at checkout" : c.freight ? usd(c.freight) : "Free", "Required"],
      ];
      panel.innerHTML = '<p class="os26-needs-lead">Everything this machine needs on day one, priced upfront so there are no surprises.</p><ul class="os26-needs-list"></ul>'
        + '<p class="os26-needs-sum"><span></span><b></b></p><p class="os26-needs-note">Optional items cost extra. Tax is calculated at checkout.</p>'
        + '<div class="os26-needs-buy"><span class="os26-needs-buy-sum"><small>Adds to your cart</small><b></b></span><button type="button" class="os26-needs-add">Add to cart</button><p class="os26-needs-err" role="alert" hidden></p></div>';
      const ul = panel.querySelector("ul");
      const picks = [];
      for (const [title, text, price, tag, buy] of rows) {
        const li = document.createElement("li");
        li.innerHTML = '<span class="os26-needs-tick"></span><span class="os26-needs-what"><b></b><small></small></span><span class="os26-needs-price"><b></b><em></em></span>';
        if (buy) {
          const box2 = document.createElement("input");
          box2.type = "checkbox";
          box2.checked = !!(buy.machine || buy.on);
          box2.disabled = !!buy.machine; // the machine is what is bought
          box2.setAttribute("aria-label", title);
          li.querySelector(".os26-needs-tick").append(box2);
          if (!buy.machine) picks.push({ ...buy, box: box2 });
          li.classList.add("os26-needs-can");
          li.addEventListener("click", (ev) => { if (!buy.machine && !box2.disabled && ev.target !== box2 && !ev.target.closest("a")) { box2.checked = !box2.checked; box2.dispatchEvent(new Event("change", { bubbles: true })); } });
        }
        li.querySelector(".os26-needs-what b").textContent = title;
        li.querySelector(".os26-needs-what small").textContent = text;
        li.querySelector(".os26-needs-price b").textContent = price;
        const em = li.querySelector(".os26-needs-price em");
        em.textContent = tag;
        em.dataset.tag = tag.toLowerCase().replace(/\s+/g, "-");
        ul.append(li);
      }
      const sum = panel.querySelector(".os26-needs-sum");
      if (c.ready) {
        sum.querySelector("span").textContent = c.freight == null ? "Subtotal before freight (machine and required items)" : "Subtotal (machine, required items and freight)";
        sum.querySelector("b").textContent = usd(c.sum);
      } else {
        // a required price did not load: no total rather than a short one
        sum.querySelector("span").textContent = "The chiller price didn't load. Close this and try again, or ask us.";
        sum.querySelector("b").remove();
      }
      // the cart: the ticked parts go in first, then the machine through the page's own Add to Cart, which keeps the
      // store's gift offer and opens the cart drawer with everything in it
      const addBtn = panel.querySelector(".os26-needs-add"), err = panel.querySelector(".os26-needs-err");
      const adds = () => picks.filter((x) => x.box.checked);
      const paintBuy = () => { panel.querySelector(".os26-needs-buy-sum b").textContent = usd(c.machine + adds().reduce((n, x) => n + x.price * x.qty, 0)); };
      panel.addEventListener("change", paintBuy);
      paintBuy();
      // the page's own buy button, the one the buyer can see (the preorder app swaps in its own)
      const buyButton = () => [$("#spb__pre-order-button", box), $('button[name="add"]', box)].find(seen);
      const canBuy = () => { const b = buyButton(); return b && !b.disabled && b.getAttribute("aria-disabled") !== "true"; };
      if (!canBuy()) addBtn.closest(".os26-needs-buy").hidden = true; // sold out
      const say = (line, detail = "") => {
        err.innerHTML = "<span></span> <small></small>"; // the fixed line and the store's own words apart: the line is translated
        err.firstChild.textContent = line;
        err.lastChild.textContent = detail;
        err.hidden = false;
      };
      if (noChiller) { addBtn.disabled = true; say(chillerInfo ? "The chiller is sold out right now. Ask us when it will be back." : "The chiller price didn't load. Close this and try again, or ask us."); }
      const root = window.Shopify?.routes?.root || "/";
      // every request gives up after 10 s, so the popup never stays locked
      const fetchT = (url, opts = {}) => { const ac = new AbortController(); const id = setTimeout(() => ac.abort(), 10000); return fetch(url, { ...opts, signal: ac.signal }).finally(() => clearTimeout(id)); };
      const cartNow = () => fetchT(root + "cart.js", { headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : null)).then((j) => {
        if (!j) return null;
        const n = {};
        for (const l of j.items || []) n[l.variant_id] = (n[l.variant_id] || 0) + l.quantity;
        return n;
      }, () => null);
      const lock = (on) => {
        if (on) sheet.dataset.os26Busy = "1"; else delete sheet.dataset.os26Busy;
        panel.classList.toggle("os26-needs-busy", on);
        for (const x of picks) x.box.disabled = on; // what is being bought cannot change while it is added
      };
      addBtn.addEventListener("click", async () => {
        if (sheet.dataset.os26Busy || noChiller) return;
        // what was confirmed here, fixed now
        const plan = { machine: { id: c.id, qty: c.qty }, parts: adds().map((x) => ({ id: x.id, qty: x.qty })) };
        lock(true);
        addBtn.disabled = true;
        err.hidden = true;
        const label = addBtn.textContent;
        addBtn.textContent = "Adding…";
        let leave = false;
        try {
          const r = await runPurchase(plan, {
            before: needsBefore(),
            cart: cartNow,
            save: keepBefore,
            addParts: async (items) => {
              let res = null;
              try { res = await fetchT(root + "cart/add.js", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ items }) }); } catch { res = null; }
              if (!res || res.status >= 500) return "unknown";
              if (!res.ok) { say("We couldn't add that to your cart. Try again, or ask us.", (await res.json().catch(() => ({}))).description || ""); return "failed"; }
              return "ok";
            },
            // the machine through the page's own button (the store's gift offer, the cart drawer): only the variant
            // confirmed here, and only as many as the cart is still missing
            buyMachine: async (qty) => {
              const form = box.querySelector('product-form form[action*="/cart/add"]');
              if (String(form?.querySelector('input[name="id"]')?.value) !== String(plan.machine.id) || !canBuy()) return false;
              const q = box.querySelector('input[name="quantity"]');
              if (quantity() !== qty) {
                if (!q) return false;
                q.value = String(qty);
                q.dispatchEvent(new Event("change", { bubbles: true }));
              }
              if (quantity() !== qty) return false;
              leave = true;
              lock(false);
              sheet.close();
              restore();
              buyButton().click();
              // done once the cart shows the machines; until then a new try adds only what is missing
              setTimeout(async () => { const after = await cartNow(); const b = needsBefore(); if (after && b && !stillToAdd([plan.machine], b, after).length) keepBefore(null); }, 4000);
              return true;
            },
          });
          if (r === "done") { leave = true; location.assign(root + "cart"); }
          else if (r === "no-cart") say("We couldn't check your cart. Check it before trying again.");
          else if (r === "unknown") {
            say("We couldn't confirm the parts were added. Wait a moment, then try again: only what's missing will be added.");
            await new Promise((ok) => setTimeout(ok, 5000)); // a late answer lands before the next try reads the cart
          }
          else if (r === "page-changed") say("The machine or quantity on the page changed. Check it and try again.");
        } finally {
          if (!leave) { lock(false); addBtn.disabled = false; addBtn.textContent = label; }
        }
      });
      openPanel("What you need to run it", panel, "read");
    } finally { btn.disabled = false; }
  });

  /* ---------- one block instead of two that repeat each other (the user, 12-17) ----------
     The team's four lines under the pictures (call, brochure, support, warranty) and the buy box's three lines
     (returns, warranty, support) become one block: the two things to do as buttons, the three promises as cards.
     Under the pictures on a computer; on a phone, where the pictures have no room for it, under the buttons. */
  const tileList = document.querySelector("media-gallery .icontext__list");
  const rowList = document.querySelector(".os26-pdp .os26-pdp-rows");
  if (tileList && rowList) {
    const tileLink = (re) => [...tileList.querySelectorAll(".icontext__item a[href]")].find((a) => re.test(a.getAttribute("href")));
    const rowLink = (re) => [...rowList.querySelectorAll("a.os26-pdp-row")].find((a) => re.test(a.getAttribute("href")));
    const own = (el) => [...(el?.childNodes || [])].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join(" ").replace(/\s+/g, " ").trim();
    const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    const block = document.createElement("div");
    block.className = "os26-assure";
    const acts = document.createElement("div");
    acts.className = "os26-assure-acts";
    const act = (a, cls, icon) => {
      if (!a) return;
      const b = a.cloneNode(false); // keeps what it opens (booking popup, brochure form)
      b.className = `os26-assure-btn ${cls}`;
      b.removeAttribute("title");
      b.innerHTML = `${svg(icon)}<span></span>`;
      b.querySelector("span").textContent = words(a);
      acts.append(b);
    };
    act(tileLink(/sales-consultation/), "os26-assure-btn--main", "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2");
    act(tileLink(/pipedrive|brochure/), "", "M12 4v11m0 0-4-4m4 4 4-4M5 19h14");
    const list = document.createElement("div");
    list.className = "os26-assure-list";
    const card = (a, title, sub) => {
      if (!a) return;
      const c = a.cloneNode(false); // keeps its popup (policy text, warranty page, support card)
      c.className = "os26-assure-item";
      c.innerHTML = '<span class="os26-assure-ic"></span><b></b><small></small>';
      const icon = a.querySelector("svg:not(.os26-pdp-go)");
      if (icon) c.firstChild.append(icon.cloneNode(true));
      c.querySelector("b").textContent = title;
      c.querySelector("small").textContent = sub;
      list.append(c);
    };
    const returns = rowLink(/refund-policy/), warranty = rowLink(/warranty/), support = rowLink(/contact-us/);
    card(returns, own(returns?.querySelector("span")), words(returns?.querySelector("small")));
    card(warranty, words(tileLink(/warranty/)) || own(warranty?.querySelector("span")), words(warranty?.querySelector("small")));
    card(support, own(support?.querySelector("span")), "Lifetime support · (626) 800-4130");
    block.append(acts, list);
    const phone = matchMedia("(max-width: 749px)");
    const place = () => (phone.matches ? rowList.before(block) : tileList.before(block));
    place();
    phone.addEventListener("change", place);
    document.documentElement.classList.add("os26-assured");
  }

  // the guarantee cards: a short line on the page (the template), the official page's words in the popup
  for (const card of document.querySelectorAll("#FAQS .feature-card-inner")) {
    const title = words(card.querySelector(".feature-card-title"));
    const a = document.createElement("a");
    a.className = "os26-card-more";
    a.textContent = "Details";
    if (/money-back|return/i.test(title)) { a.href = "/policies/refund-policy"; asDoc(a, title, POLICY.doc); }
    else if (/warranty/i.test(title)) { a.href = "/pages/warranty-policy"; asDoc(a, title, POLICY.warranty); }
    else if (/support|engineer/i.test(title)) { a.href = "/pages/contact-us"; asHelp(a, title); }
    else continue;
    card.classList.add("os26-card-link");
    (card.querySelector(".feature-card-content") || card).append(a);
  }
  // another site's form (the brochure) in a frame: the shop's own pages may not be framed, that site's form may
  document.addEventListener("click", (e) => {
    const call = e.target.closest("[data-os26-book]");
    // without the site's script (class os26-on) the link goes to the booking page as before
    if (!call || e.metaKey || e.ctrlKey || e.shiftKey || !document.documentElement.classList.contains("os26-on")) return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("onelaser:popup", { detail: { kind: "book" } }));
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-os26-frame]");
    if (!a || sheet.open || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const panel = document.createElement("div");
    panel.className = "os26-doc os26-doc--frame";
    const frame = document.createElement("iframe");
    frame.title = a.dataset.os26Title;
    frame.src = a.href;
    frame.addEventListener("load", () => panel.classList.add("os26-ready"));
    const out = document.createElement("a");
    out.className = "os26-doc-more os26-frame-out";
    out.href = a.href;
    out.target = "_blank";
    out.rel = "noopener";
    out.textContent = "Open the form in a new tab";
    panel.append(frame, out);
    if (openPanel(a.dataset.os26Title, panel, "form")) e.preventDefault();
  });

  /* ---------- popups open with their content already there (the user, 12-17: "all popups load slowly") ----------
     The moment a reader points at, touches or tabs to a card or link, what its popup shows starts loading: the
     pictures of a card's sections (hidden sections keep their lazy pictures unloaded until shown) and the page a
     returns / warranty / stories link reads. The few pages of this page's links are also read once the page is idle,
     and the first pictures of the five core tiles' popups loaded, so the first tap rarely waits. */
  const eager = (root, max = Infinity) => {
    let n = 0;
    for (const img of root.querySelectorAll('img[loading="lazy"]')) { if (n++ >= max) break; img.loading = "eager"; }
  };
  const warm = (el) => {
    const card = el.closest?.("[data-os26-sections]");
    if (card) return keys(card).map(section).forEach((s) => s && eager(s));
    const doc = el.closest?.("[data-os26-doc]");
    if (doc) return readPage(doc.href, doc.dataset.os26Doc).catch(() => {});
    if (el.closest?.("[data-os26-frame]") && !document.querySelector("link[data-os26-pre]")) {
      const l = document.createElement("link");
      l.rel = "preconnect"; l.href = new URL(el.closest("[data-os26-frame]").href).origin; l.dataset.os26Pre = "";
      document.head.append(l);
    }
  };
  for (const type of ["pointerover", "touchstart", "focusin"]) document.addEventListener(type, (e) => warm(e.target), { passive: true });
  const idle = (fn) => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 2500));
  const afterLoad = (fn) => (document.readyState === "complete" ? idle(fn) : window.addEventListener("load", () => idle(fn), { once: true }));
  afterLoad(() => {
    const seenUrl = new Set();
    for (const a of document.querySelectorAll("[data-os26-doc]")) {
      if (seenUrl.has(a.href)) continue;
      seenUrl.add(a.href);
      readPage(a.href, a.dataset.os26Doc).catch(() => {});
    }
    for (const card of document.querySelectorAll(".os26-hl-core [data-os26-sections]")) keys(card).map(section).forEach((s) => s && eager(s, 2));
  });

  /* ---------- a sideways swipe on a trackpad moves a slider (the user, 12-17: "I use a trackpad") ----------
     The team's sliders (Swiper) only follow a drag; a two-finger sideways swipe now turns them one step, once per swipe. */
  const sideways = (el, go) => {
    let sum = 0, quiet = 0;
    el.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2) return;
      e.preventDefault(); // not the browser's back / forward
      const now = performance.now();
      if (now - quiet < 450) { quiet = now; return; } // the rest of the same swipe
      sum += e.deltaX;
      if (Math.abs(sum) > 40) { go(sum > 0 ? 1 : -1); sum = 0; quiet = now; }
    }, { passive: false });
  };
  const hookSwipers = (root = document) => {
    for (const s of root.querySelectorAll(".swiper, .swiper-container")) {
      if (s.dataset.os26Wheel || !s.swiper) continue;
      s.dataset.os26Wheel = "1";
      sideways(s, (d) => (d > 0 ? s.swiper.slideNext() : s.swiper.slidePrev()));
    }
  };
  afterLoad(() => hookSwipers());
  setTimeout(hookSwipers, 4000); // sliders the team's scripts start late

  /* ---------- the feature cards' row: arrows on a computer (a trackpad or a swipe scrolls it too) ---------- */
  const row = document.querySelector("#More-features .os26-hl-list");
  const rowHead = document.querySelector("#More-features .os26-hl-head");
  if (row && rowHead) {
    const nav = document.createElement("div");
    nav.className = "os26-row-arrows";
    const svg = (d) => `<svg viewBox="0 0 256 256" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
    const mk = (dir, label, d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", label);
      b.innerHTML = svg(d);
      b.addEventListener("click", () => row.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: "smooth" }));
      return b;
    };
    const prev = mk(-1, "Previous", "M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z");
    const next = mk(1, "Next", "M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z");
    const paint = () => { prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 4; };
    nav.append(prev, next);
    rowHead.append(nav);
    row.addEventListener("scroll", paint, { passive: true });
    window.addEventListener("resize", paint);
    paint();
  }

  /* ---------- the feature cards by buyer question: one tab at a time (the user, 12-18) ---------- */
  const qtabs = document.querySelector("#More-features .os26-hl-tabs");
  if (qtabs && row) {
    // "All" (the user, 12-18: "前面加一个 所有") has an empty group and shows every card in the sideways row
    const pickQ = (g) => {
      for (const b of qtabs.children) b.setAttribute("aria-selected", String(b.dataset.os26Group === g));
      for (const li of row.children) li.hidden = !!g && li.dataset.os26Group !== g;
      row.dataset.q = g ? "one" : "all";
      row.scrollLeft = 0;
      row.dispatchEvent(new Event("scroll")); // the arrows look again
    };
    qtabs.addEventListener("click", (e) => { const b = e.target.closest("[data-os26-group]"); if (b) pickQ(b.dataset.os26Group); });
    qtabs.hidden = false;
    pickQ("");
  }

  /* ---------- a core tile's proof: the owner reviews, or the test video in the team's own player ---------- */
  document.addEventListener("click", (e) => {
    const p = e.target.closest(".os26-hl-proof");
    if (!p) return;
    const id = p.dataset.os26ProofVideo;
    const play = id && [...document.querySelectorAll(".video-popup-trigger[data-video-src]")].find((v) => v.dataset.videoSrc.includes(id));
    if (play) { play.click(); return; }
    (document.querySelector("#os26-revs .irv") || document.getElementById("os26-revs"))?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* ---------- test videos and owner stories: one block, two tabs (the page plan, 12-17) ---------- */
  const reels = [...document.querySelectorAll('#MainContent > .shopify-section[id*="__slide_introduction_imgs_"]')].filter(seen);
  if (reels.length === 2 && reels[0].nextElementSibling === reels[1]) {
    const bar = document.createElement("div");
    bar.className = "os26-reel-tabs";
    bar.setAttribute("role", "tablist");
    const names = ["Tests & reviews", "Owner stories"];
    const pick = (n) => {
      reels.forEach((s, i) => s.classList.toggle("os26-reel-off", i !== n));
      [...bar.children].forEach((b, i) => b.setAttribute("aria-selected", String(i === n)));
      reels[n].querySelectorAll(".swiper, .swiper-container").forEach((s) => s.swiper?.update());
    };
    names.forEach((label, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.textContent = label;
      b.addEventListener("click", () => pick(i));
      bar.append(b);
    });
    reels[0].before(bar);
    pick(0);
    // a link to the owner stories (#Owner-stories) opens their tab
    const toStories = () => { if (location.hash === "#Owner-stories") { pick(1); bar.scrollIntoView({ block: "start" }); } };
    document.addEventListener("click", (e) => { if (e.target.closest('a[href="#Reviews"], [data-target="Reviews"]')) pick(0); }, true);
    window.addEventListener("hashchange", toStories);
    toStories();
  }
  // the spec groups start closed on these pages: the buy box shows the key figures, a tap opens a group
  if (document.getElementById("More-features")) {
    for (const d of document.querySelectorAll('.shopify-section[id*="__product_specs_accordion_"] details[open]')) d.open = false;
  }

  /* ---------- the big picture: arrows and a count, as in the design draft (desktop; phones swipe) ---------- */
  const gallery = $("media-gallery");
  const thumbs = gallery ? [...gallery.querySelectorAll(".thumbnail-list__item button.thumbnail")] : [];
  const viewer = gallery && $("slider-component[id^='GalleryViewer']", gallery);
  if (viewer && thumbs.length > 1) {
    const rail = thumbs[0].closest("ul");
    const at = () => Math.max(0, thumbs.findIndex((b) => b.hasAttribute("aria-current")));
    const pad = (n) => String(n).padStart(2, "0");
    const count = document.createElement("span");
    count.className = "os26-media-count";
    const paint = () => { count.textContent = `${pad(at() + 1)} / ${pad(thumbs.length)}`; };
    const step = (d) => {
      const b = thumbs[(at() + d + thumbs.length) % thumbs.length];
      b.click();
      rail?.scrollTo({ left: b.parentElement.offsetLeft - rail.offsetLeft - 80, behavior: "smooth" });
    };
    const arrow = (d, label, path) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `os26-media-arrow os26-media-arrow--${d < 0 ? "prev" : "next"}`;
      b.setAttribute("aria-label", label);
      b.innerHTML = `<svg viewBox="0 0 256 256" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`;
      b.addEventListener("click", () => step(d));
      return b;
    };
    viewer.classList.add("os26-viewer");
    viewer.append(count,
      arrow(-1, "Previous picture", "M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z"),
      arrow(1, "Next picture", "M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z"));
    new MutationObserver(paint).observe(rail || gallery, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    paint();
  }

  /* ---------- a tap on the big picture shows it full screen (the user, 12-17): arrows, swipe, a tap to look closer ---------- */
  const shots = gallery ? [...gallery.querySelectorAll(".product__media-list .product__media-item")].filter((li) => li.querySelector("img")) : [];
  if (shots.length) {
    const full = (li) => {
      const img = li.querySelector("img");
      const best = (img.getAttribute("srcset") || "").split(",").map((s) => s.trim().split(/\s+/)).filter((x) => x[1]).sort((a, b) => parseInt(b[1]) - parseInt(a[1]))[0];
      return { src: best ? best[0] : img.currentSrc || img.src, alt: img.alt || "" };
    };
    const box = document.createElement("dialog");
    box.className = "os26-lightbox";
    box.setAttribute("aria-label", "Pictures");
    box.innerHTML = '<span class="os26-lb-count"></span><button type="button" class="os26-lb-x" aria-label="Close">×</button>'
      + '<div class="os26-lb-stage"><img alt="" draggable="false"></div>'
      + '<button type="button" class="os26-lb-arrow os26-lb-prev" aria-label="Previous picture"><svg viewBox="0 0 256 256" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z"/></svg></button>'
      + '<button type="button" class="os26-lb-arrow os26-lb-next" aria-label="Next picture"><svg viewBox="0 0 256 256" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z"/></svg></button>';
    document.body.append(box);
    const stage = $(".os26-lb-stage", box);
    const pic = $("img", box);
    let at = 0;
    const pad = (n) => String(n).padStart(2, "0");
    const show = (i) => {
      at = (i + shots.length) % shots.length;
      const { src, alt } = full(shots[at]);
      stage.classList.remove("os26-lb-zoomed");
      pic.style.transformOrigin = "";
      pic.src = src;
      pic.alt = alt;
      $(".os26-lb-count", box).textContent = `${pad(at + 1)} / ${pad(shots.length)}`;
      // the next and previous pictures load while this one is looked at
      for (const d of [1, -1]) new Image().src = full(shots[(at + d + shots.length) % shots.length]).src;
    };
    const step = (d) => show(at + d);
    $(".os26-lb-prev", box).addEventListener("click", () => step(-1));
    $(".os26-lb-next", box).addEventListener("click", () => step(1));
    $(".os26-lb-x", box).addEventListener("click", () => box.close());
    box.addEventListener("click", (e) => { if (e.target === box || e.target === stage) box.close(); });
    box.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
    sideways(box, (d) => !stage.classList.contains("os26-lb-zoomed") && step(d));
    box.addEventListener("close", () => document.documentElement.classList.remove("os26-sheet-open"));
    // a tap on the picture looks closer, at the spot tapped; moving the mouse looks around; another tap steps back
    const aim = (e) => {
      const r = pic.getBoundingClientRect();
      pic.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    };
    pic.addEventListener("click", (e) => {
      if (moved) return;
      const on = !stage.classList.contains("os26-lb-zoomed");
      if (on) aim(e);
      stage.classList.toggle("os26-lb-zoomed", on);
    });
    pic.addEventListener("mousemove", (e) => stage.classList.contains("os26-lb-zoomed") && aim(e));
    // swipe to the next picture (not while looking closer)
    let x0 = null, moved = false;
    stage.addEventListener("touchstart", (e) => { moved = false; x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    stage.addEventListener("touchmove", (e) => {
      if (x0 === null) return;
      const dx = e.touches[0].clientX - x0;
      if (Math.abs(dx) > 50 && !stage.classList.contains("os26-lb-zoomed")) { moved = true; x0 = null; step(dx < 0 ? 1 : -1); }
    }, { passive: true });
    stage.addEventListener("touchend", () => setTimeout(() => (moved = false), 50));
    const openAt = (i) => {
      if (box.open) return;
      show(i);
      box.showModal();
      document.documentElement.classList.add("os26-sheet-open");
    };
    // the big picture on the page: a click (not the end of a swipe through the pictures) opens it
    let downX = 0;
    gallery.addEventListener("pointerdown", (e) => { downX = e.clientX; }, { passive: true });
    gallery.addEventListener("click", (e) => {
      const li = e.target.closest(".product__media-list .product__media-item");
      if (!li || e.target.closest("button, a, video, deferred-media, .os26-media-arrow") || Math.abs(e.clientX - downX) > 8) return;
      const i = shots.indexOf(li);
      if (i < 0) return;
      e.preventDefault();
      e.stopPropagation();
      openAt(i);
    }, true);
    for (const li of shots) {
      li.classList.add("os26-zoom-in");
      const hint = document.createElement("span");
      hint.className = "os26-media-zoom";
      hint.setAttribute("aria-hidden", "true");
      hint.innerHTML = '<svg viewBox="0 0 256 256" width="20" height="20" fill="currentColor"><path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Zm112,0a8,8,0,0,1-8,8H120v24a8,8,0,0,1-16,0V120H80a8,8,0,0,1,0-16h24V80a8,8,0,0,1,16,0v24h24A8,8,0,0,1,152,112Z"/></svg>';
      (li.querySelector(".product-media-container") || li).append(hint);
    }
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
    const own = buy.textContent.trim(); // "Add to Cart" in the store's language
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
      // the preorder app's button is told by its id: its words change with the store's language
      const pre = b?.id === "spb__pre-order-button" || /pre-?order/i.test(says);
      buy.textContent = !says ? own : off ? says : pre ? (/pre-?order/i.test(says) ? "Pre-order" : says) : own;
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
