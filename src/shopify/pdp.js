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

  // put every moved section back and drop the popups' own content; on close, and again before each opening, because the
  // close event comes late (or, in a tab in the background, not at all) and a quick second tap must not find the old one
  function restore() {
    for (const [mark, el] of homes) mark.replaceWith(el); // an embedded player stops by itself when it is moved
    homes = [];
    for (const el of document.querySelectorAll(".os26-doc, .os26-zoom-big")) el.remove();
  }
  function open(title, sections, part) {
    const list = sections.filter(Boolean);
    if (!list.length) return false;
    if (sheet.open) sheet.close();
    restore();
    $("#os26-sheet-title", sheet).textContent = title;
    // a section of the page goes back to its place on close; a popup's own content (not on the page yet) is just shown
    homes = list.flatMap((el) => {
      if (!el.isConnected) return body.append(el), [];
      const mark = document.createComment("os26-sheet");
      el.before(mark);
      body.append(el);
      return [[mark, el]];
    });
    sheet.showModal();
    document.documentElement.classList.add("os26-sheet-open");
    body.scrollTop = 0;
    body.focus({ preventScroll: true });
    // sliders and tabs measured themselves while hidden
    window.dispatchEvent(new Event("resize"));
    for (const s of body.querySelectorAll(".swiper, .swiper-container")) s.swiper?.update();
    // pictures above the part load late and push it down: hold it in place until the reader moves
    const target = part && part(body);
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
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet || e.target.closest(".os26-sheet-x")) {
      sheet.close();
      restore(); // at once: the close event may come later
    }
  });

  const keys = (el) => (el.dataset.os26Sections || "").split(",").map((s) => s.trim()).filter(Boolean);
  // a card about one part of a section names that part's own heading; a part on a tab gets its tab opened
  const PARTS = ".tech-showcase__card, .tech-showcase__video-block, .tech-showcase__banner, .tech-showcase__bottom-wrapper, .main-tab-header";
  const partOf = (words) => words && ((root) => {
    const has = (el) => el.textContent.replace(/\s+/g, " ").trim().startsWith(words);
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
  const show = (title, list, part) => (onPage(list) ? goTo(list, part) : open(title, list, part));
  const openCard = (card) => show(card.dataset.os26Title, keys(card).map(section), partOf(card.dataset.os26Part));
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
    return !!card && open(card.dataset.os26Title, keys(card).map(section), () => document.getElementById(id));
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
  const openPanel = (title, panel) => {
    if (!open(title, [panel])) return panel.remove(), false;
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
      panel.innerHTML = '<p class="os26-doc-wait">Loading…</p>';
      readPage(row.href, row.dataset.os26Doc).then(
        (part) => panel.replaceChildren(part, more(row)),
        () => { if (sheet.open) location.href = row.href; } // the page could not be read: go to it instead
      );
    }
    if (openPanel(row.dataset.os26Title, panel)) e.preventDefault();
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
    panel.append(frame);
    if (openPanel(a.dataset.os26Title, panel)) e.preventDefault();
  });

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
