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
  // the options ticked now, in the page's order, whether the theme draws them as buttons or as a list (its "picker_type")
  const chosen = () => [...box.querySelectorAll("variant-selects input:checked, variant-selects option:checked")].map((i) => i.value);

  /* ---------- sheet ---------- */
  const sheet = document.createElement("dialog");
  sheet.className = "os26-sheet";
  sheet.innerHTML = '<div class="os26-sheet-head"><p id="os26-sheet-title"></p><button type="button" class="os26-sheet-x" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="os26-sheet-body" tabindex="-1"></div>';
  sheet.setAttribute("aria-labelledby", "os26-sheet-title");
  document.body.append(sheet);
  const body = $(".os26-sheet-body", sheet);
  const LENS = '<span class="os26-media-zoom" aria-hidden="true"><svg viewBox="0 0 256 256" width="20" height="20" fill="currentColor"><path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Zm112,0a8,8,0,0,1-8,8H120v24a8,8,0,0,1-16,0V120H80a8,8,0,0,1,0-16h24V80a8,8,0,0,1,16,0v24h24A8,8,0,0,1,152,112Z"/></svg></span>'; // "this picture opens large"
  let buying = false; // the needs list is adding to the cart: the popup stays until the answer is here
  let homes = [];
  let moved = []; // parts of a section a card put first, with the mark of their place
  // "key" of a section in the template ("one_tab_feature_TD6JhT") → its element on the page
  const section = (key) => document.querySelector(`.shopify-section[id$="__${CSS.escape(key)}"]`);
  const byAnchor = (id) => document.getElementById(id)?.closest(".shopify-section");

  const reviewList = () => [...document.querySelectorAll("#MainContent .jdgm-review-widget, #MainContent #judgeme_product_reviews")].find(seen);
  // is there anything to lead to? A page may leave its owners' reviews out (hide_owners, sections/os26-pdp-highlights.liquid)
  const hasOwners = () => !!(document.getElementById("os26-revs") || reviewList());
  /* To what owners say: our own block once it stands, until then the review app's list (entry.jsx hides that one only when ours is
     there). With neither on the page yet, as soon as ours has come. */
  function toOwners() {
    const to = document.querySelector("#os26-revs > *") || reviewList();
    if (to) to.scrollIntoView({ behavior: "smooth", block: "start" });
    else { const at = Date.now(); window.addEventListener("onelaser:reviews-here", () => Date.now() - at < 10000 && document.getElementById("os26-revs")?.scrollIntoView({ behavior: "smooth", block: "start" }), { once: true }); }
  }

  // put every moved section back and drop the popups' own content; on close, and again before each opening, because the
  // close event comes late (or, in a tab in the background, not at all) and a quick second tap must not find the old one
  function restore() {
    for (const [mark, el] of moved.reverse()) mark.replaceWith(el);
    moved = [];
    for (const [mark, el] of homes) mark.replaceWith(el); // an embedded player stops by itself when it is moved
    homes = [];
    for (const el of body.querySelectorAll(".os26-doc, .os26-group, .os26-zoom-big, .os26-answer")) el.remove(); // this sheet's only: the form waits in its own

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
    const said = proof(card);
    if (said) box.append(said);
    return box;
  };
  /* The proof of a core point, in its popup (the user, 12-20: off the tiles): an owner's words with the way to all the
     reviews, or one of the page's test videos, played right here (the team's player would open under the popup). */
  const proof = (card) => {
    const { os26Proof: text, os26ProofBy: by, os26ProofVideo: id } = card?.dataset || {};
    if (!text) return null;
    const fig = document.createElement(id ? "button" : "figure");
    fig.className = `os26-proof os26-proof--${id ? "video" : "words"}`;
    fig.innerHTML = id
      ? '<span class="os26-proof-pic"><img alt=""><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span><span class="os26-proof-text"><b></b><small></small></span>'
      : '<span class="os26-proof-text"><b></b><small></small></span>' + (hasOwners() ? '<button type="button" class="os26-proof-all">See all owner reviews</button>' : "");
    $("b", fig).textContent = text;
    $("small", fig).textContent = by || "";
    if (id) {
      const own = [...document.querySelectorAll(".video-popup-trigger[data-video-src]")].find((v) => v.dataset.videoSrc.includes(id));
      const pic = own?.querySelector("img");
      $("img", fig).src = pic?.currentSrc || pic?.src || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      fig.type = "button";
      fig.addEventListener("click", () => {
        const film = document.createElement("iframe");
        film.className = "os26-proof-film";
        film.title = text;
        film.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        film.allowFullscreen = true;
        film.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
        fig.replaceWith(film);
        body.focus({ preventScroll: true });
      });
    } else {
      $("button", fig)?.addEventListener("click", () => {
        sheet.close();
        restore();
        document.documentElement.classList.remove("os26-sheet-open");
        toOwners();
      });
    }
    return fig;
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
  /* Cards with a picture and its words: the picture sets the height (src/shopify/pdp.css). In a section where the words
     of any tab do not fit beside their picture, all its cards take the words under the picture: no gap, no jump from tab
     to tab. The tabs that are out of sight are shown for the measuring and hidden again before anything is painted. */
  const fitCards = (root) => {
    if (matchMedia("(max-width: 749px)").matches) return;
    for (const sec of root.matches?.(".shopify-section") ? [root] : root.querySelectorAll(".shopify-section")) {
      const texts = [...sec.querySelectorAll(".main-content-grid > .main-background-image + .main-background-text")];
      if (!texts.length || !sec.getClientRects().length) continue;
      sec.classList.remove("os26-under");
      const wraps = [...sec.querySelectorAll(".main-content-grid-wrap")].filter((w) => !w.getClientRects().length).map((w) => [w, w.getAttribute("style")]);
      for (const [w] of wraps) w.style.setProperty("display", "block", "important");
      const over = texts.some((el) => {
        const pic = el.previousElementSibling.getBoundingClientRect(), own = el.getBoundingClientRect();
        // side by side, and the words need more than the picture's height
        return own.left >= pic.right - 2 && pic.height > 40 && own.height > pic.height + 1;
      });
      for (const [w, was] of wraps) was === null ? w.removeAttribute("style") : w.setAttribute("style", was);
      sec.classList.toggle("os26-under", over);
    }
  };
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
    // a popup with a film opens on the film, whole: under the answer it began below the edge of the screen (12-27)
    const film = body.querySelector(".os26-group-film > .os26-hl-film-pic");
    if (film && head) head.prepend(film);
    sheet.showModal();
    eager(body); // everything in an open popup loads at once, not only as it is scrolled to
    document.documentElement.classList.add("os26-sheet-open");
    body.scrollTop = 0;
    body.focus({ preventScroll: true });
    fitCards(body);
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
      sheet.addEventListener("close", () => { if (!sheet.open) stop(); }, { once: true }); // not for an earlier close's late event
      setTimeout(stop, 4000);
    }
    return true;
  }
  sheet.addEventListener("close", () => {
    if (sheet.open) return; // the event of an earlier close, late: another popup is open already and keeps its content
    for (const v of body.querySelectorAll("video")) v.pause();
    restore();
    document.documentElement.classList.remove("os26-sheet-open");
  });
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet || e.target.closest(".os26-sheet-x")) {
      if (buying) return; // an add is on its way: see needsPanel
      for (const v of body.querySelectorAll("video")) v.pause();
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
  // a card's own group of features (setting "items"): a copy of what waits beside the card
  const groupSrc = (card) => card.parentElement?.querySelector(":scope > .os26-group-src");
  const groupOf = (card) => {
    const src = groupSrc(card);
    if (!src) return [];
    const box = document.createElement("div");
    box.className = "os26-group";
    box.append(...[...src.children].map((el) => el.cloneNode(true)));
    // the player itself is the film's box, not the feature around it: open() takes it to the top, and its keys must still count as inside it
    for (const film of box.querySelectorAll(".os26-group-film > .os26-hl-film-pic")) runFilm(film);
    // Several pictures: each opens in the page's full-screen viewer, by click or by key. One picture only: it is large
    // enough as it is, no magnifier, two thirds as high with its words beside it (the user, 12-21; pdp.css).
    const pics = box.querySelectorAll(".os26-group-pic");
    box.classList.toggle("os26-group--one", pics.length === 1);
    if (pics.length > 1) for (const pic of pics) {
      pic.tabIndex = 0;
      pic.setAttribute("role", "button");
      pic.setAttribute("aria-label", "Tap to zoom in");
      pic.insertAdjacentHTML("beforeend", LENS);
    }
    return [box];
  };
  const contents = (card) => [...keys(card).map(section), ...groupOf(card)];
  const openCard = (card) => show(card.dataset.os26Title, contents(card), partOf(card.dataset.os26Part), card);
  // a core tile's video loads only when the tile comes near, plays while it is in view, and not at all for readers who
  // asked their device for less motion (they see the picture under it)
  const films = [...document.querySelectorAll("video[data-os26-src]")];
  const turns = films.filter((v) => v.closest(".os26-hl-worded")), clips = films.filter((v) => !turns.includes(v));
  if (films.length && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const look = new IntersectionObserver((seenNow) => {
      for (const { target: v, isIntersecting } of seenNow) {
        if (isIntersecting) {
          if (!v.src) v.src = v.dataset.os26Src;
          v.play().then(() => v.classList.add("os26-on"), () => {});
        } else v.pause();
      }
    }, { rootMargin: "200px 0px" });
    clips.forEach((v) => look.observe(v));
    // a picture with words of its own (the XRF speed comparison) is read first: it stands 3.5 seconds once half of it is in
    // view, then the film plays through once, and the picture comes back
    const COVER_MS = 3500;
    for (const v of turns) {
      let timer = 0, near = false;
      const pic = v.parentElement.querySelector("img");
      const cover = () => {
        clearTimeout(timer);
        v.classList.remove("os26-on");
        if (near && pic && !pic.complete) return pic.addEventListener("load", cover, { once: true }); // the time counts from when it can be read
        if (near) timer = setTimeout(() => { v.play().then(() => v.classList.add("os26-on"), () => {}); }, COVER_MS);
      };
      v.addEventListener("ended", cover);
      new IntersectionObserver(([e]) => {
        near = e.isIntersecting && e.intersectionRatio >= 0.5; // isIntersecting alone is true for a sliver of it
        if (near && !v.src) { v.preload = "auto"; v.src = v.dataset.os26Src; }
        if (!near) { v.pause(); v.currentTime = 0; }
        cover();
      }, { threshold: 0.5 }).observe(v.closest(".os26-hl-card"));
    }
  }
  // The film of the machine: it starts at its beginning once it is in view (the other clips start a little before), the part
  // it shows lights up beside it with a line that fills, and a click on a part jumps there. Readers who asked for less
  // motion see the still picture until they click a part. Phones get the smaller file.
  /* Its sound (the user, 12-23) is off until the reader presses the button, and never follows them: it goes off again when the
     film leaves the view, the tab is left, or anything else on the page is pressed (a popup with a video of its own). Every film is
     kept to this, also one without the button: on the whole screen the browser's own controls can turn any film up. */
  function filmSound(v, button, inside, play, doc) {
    const hush = () => { v.muted = true; };
    const heard = () => !v.muted && v.volume > 0 && !v.paused; // on the whole screen the reader can also turn it down to nothing, or stop it
    const show = () => button?.classList.toggle("os26-loud", heard());
    let volume = 1;
    v.addEventListener("volumechange", () => { if (v.volume > 0) volume = v.volume; show(); });
    v.addEventListener("play", show);
    v.addEventListener("pause", show);
    button?.addEventListener("click", () => { if (heard()) return hush(); if (!v.volume) v.volume = volume; v.muted = false; play(); });
    // a popup's film is a copy that goes when the popup closes: its ears on the page go with it
    const gone = () => { if (v.isConnected !== false) return false; hush(); doc.removeEventListener("click", away, true); doc.removeEventListener("visibilitychange", left); return true; };
    const away = (e) => { if (!gone() && !inside(e.target)) hush(); };
    const left = () => { if (!gone() && doc.hidden) hush(); };
    doc.addEventListener("click", away, true);
    doc.addEventListener("visibilitychange", left);
    v.addEventListener("error", hush); // a film that did not load is not heard
    if (button) button.hidden = false;
    return hush;
  }
  /* The film on the whole screen (the user, 12-23), with the browser's own controls while it lasts. An iPhone has its own way for that,
     only for a video whose beginning has arrived, and stops the film when the reader leaves. A film stopped there, by the reader or by
     the iPhone (the page cannot tell which), stays stopped until it is started or leaves the view (whole.stopped). "back": the page
     looks again whether the film is in view. Gives: is it on the whole screen now? */
  function filmFull(v, button, load, play, doc, back) {
    const whole = () => (doc.fullscreenElement || doc.webkitFullscreenElement) === v || !!v.webkitDisplayingFullscreen;
    const ask = v.requestFullscreen || v.webkitRequestFullscreen;
    if (!ask && !v.webkitEnterFullscreen) return whole; // the button stays away
    const enter = () => { try { Promise.resolve(ask ? ask.call(v) : v.webkitEnterFullscreen()).catch(() => {}); } catch { /* refused: the film runs on in its place */ } };
    button.addEventListener("click", () => {
      load();
      if (ask || v.readyState) enter(); else v.addEventListener("loadedmetadata", enter, { once: true });
      play();
    });
    v.addEventListener("pause", () => { if (whole()) whole.stopped = true; });
    v.addEventListener("play", () => { whole.stopped = false; });
    const turned = () => {
      const on = whole();
      v.controls = on;
      if (on) return v.removeAttribute("aria-hidden");
      v.setAttribute("aria-hidden", "true");
      back();
    };
    for (const k of ["fullscreenchange", "webkitfullscreenchange", "webkitbeginfullscreen", "webkitendfullscreen"]) v.addEventListener(k, turned);
    button.hidden = false;
    return whole;
  }
  function runFilm(box) {
    const v = box.querySelector("video[data-os26-film]");
    const rows = [...box.querySelectorAll("[data-os26-span]")].map((el) => { const [from, to] = el.dataset.os26Span.split("-").map(Number); return { el, from, to }; });
    if (!v) return;
    const load = () => { if (!v.src) v.src = (matchMedia("(max-width: 767px)").matches && v.dataset.os26Small) || v.dataset.os26Film; };
    // a browser that refuses to start it with sound gets it without
    const play = () => { load(); v.play().then(() => v.classList.add("os26-on"), (e) => { if (e.name === "NotAllowedError" && !v.muted) { v.muted = true; play(); } }); };
    const button = box.querySelector(".os26-hl-sound");
    const hush = filmSound(v, button, (el) => box.contains(el), play, document);
    const wide = box.querySelector(".os26-hl-full");
    let watch; // looks again whether the film is in view, once it is back in the page
    const whole = wide ? filmFull(v, wide, load, play, document, () => { if (watch) { watch.unobserve(v); watch.observe(v); } }) : () => false;
    const mark = () => {
      for (const { el, from, to } of rows) {
        const on = v.currentTime >= from && v.currentTime < to;
        if (on) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
        el.style.setProperty("--done", on ? Math.min(1, (v.currentTime - from) / (to - from)).toFixed(3) : 0);
      }
    };
    v.addEventListener("timeupdate", mark);
    v.addEventListener("seeked", mark);
    for (const { el, from } of rows) el.addEventListener("click", () => {
      load();
      const go = () => { v.currentTime = from + 0.05; };
      if (v.readyState) go(); else v.addEventListener("loadedmetadata", go, { once: true });
      play();
    });
    if (!("IntersectionObserver" in window)) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) new IntersectionObserver(([e], self) => { if (e.isIntersecting) { v.preload = "auto"; load(); self.disconnect(); } }, { rootMargin: "400px 0px" }).observe(v);
    watch = new IntersectionObserver((seen) => {
      const e = seen[seen.length - 1];
      if (whole()) return;
      if (!e.isIntersecting) { v.pause(); hush(); whole.stopped = false; } else if (e.intersectionRatio >= 0.4 && !calm && !whole.stopped) play();
    }, { threshold: [0, 0.4] });
    watch.observe(v);
  }
  for (const box of document.querySelectorAll(".os26-hl-film")) runFilm(box);
  document.addEventListener("click", (e) => {
    const card = e.target.closest("[data-os26-sections]");
    if (card && openCard(card)) return e.preventDefault();
    const row = e.target.closest("[data-os26-anchor]");
    if (row && !sheet.open) {
      const n = Number(row.dataset.os26Part);
      const part = (root) => (n >= 0 ? root.querySelectorAll(".one-block-item")[n] : null);
      const home = byAnchor(row.dataset.os26Anchor);
      // "Pro or Hybrid? See the difference" opens all there is on it, as the tile on the same subject does: the answer,
      // the table, both setups and the cut test (the user, 12-20), not the table alone
      const card = home && !(n >= 0) && [...document.querySelectorAll(".os26-hl-card[data-os26-sections]")].find((c) => keys(c).some((k) => section(k) === home));
      if (card ? show(row.dataset.os26Title, contents(card), partOf(card.dataset.os26Part), card) : show(row.dataset.os26Title, [home], part)) e.preventDefault();
    }
  });
  // a link to a part that lives behind a card ("#Speed & Motion") opens that card
  const hashCard = (hash) => {
    let id = "";
    try { id = decodeURIComponent(hash.slice(1)); } catch { return false; } // "#50%"
    const home = id && byAnchor(id);
    if (!home || seen(home) || sheet.open) return false;
    const card = [...document.querySelectorAll("[data-os26-sections]")].find((c) => keys(c).some((k) => section(k) === home));
    return !!card && open(card.dataset.os26Title, contents(card), () => document.getElementById(id), null);
  };
  window.addEventListener("hashchange", () => hashCard(location.hash));
  // the same link a second time changes no address, so the click itself counts
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link && hashCard(link.getAttribute("href"))) e.preventDefault();
  });

  // the power note in the specs (it stood above the buy buttons until 12-23) leads to the calculator
  {
    const note = document.getElementById("real-power") && [...document.querySelectorAll(".spec-value-note")].find((n) => /beam expander/.test(n.textContent));
    if (note) { const a = document.createElement("a"); a.href = "#real-power"; a.className = "os26-spec-link"; a.textContent = "See real power ↓"; note.append(" ", a); }
  }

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
        (part) => panel.replaceChildren(...note(row), part, more(row)),
        () => { if (sheet.open) location.href = row.href; } // the page could not be read: go to it instead
      );
    }
    if (openPanel(row.dataset.os26Title, panel, row.hasAttribute("data-os26-help") ? "compact" : "read")) e.preventDefault();
  });
  // a machine the warranty page does not list yet says so before that page's words (os26-pdp.liquid): under "Cobra Series:
  // 1-Year" the Cobra Galvo's visitor took those terms for its own
  const note = (row) => {
    const text = /warranty/.test(row.dataset.os26Doc + row.getAttribute("href")) && box.querySelector("[data-os26-note]")?.dataset.os26Note;
    if (!text) return [];
    const p = document.createElement("p");
    p.className = "os26-doc-note";
    p.textContent = text;
    return [p];
  };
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
    else if (/^https?:/.test(href) && !/\.pdf(\?|$)/i.test(href) && !href.includes(location.hostname)) asFrame(a, words(a)); // the brochure form, another site (a PDF opens on its own)
  }
  // the same two things wherever else a machine's page links to them (the user, 12-20: "用弹窗"): the shop's forms (brochure,
  // advice) and the free call. The lenders' application pages stay links: a bank's site may not be framed.
  for (const a of document.querySelectorAll('#MainContent a[href*="webforms.pipedrive.com"]')) {
    if (!a.hasAttribute("data-os26-frame")) asFrame(a, words($("span", a)) || words(a) || "Contact us");
    const arrow = a.matches(".spec-download-btn") && $("svg path", a); // "↗" said a new page opens; it downloads
    if (arrow) arrow.setAttribute("d", "M7 1.5v7.5M7 9 3.8 5.8M7 9l3.2-3.2M2 12.5h10");
  }
  for (const a of document.querySelectorAll('#MainContent a[href*="/pages/sales-consultation"]')) {
    if (!a.hasAttribute("data-os26-book")) asBook(a);
    a.removeAttribute("target");
  }
  /* ---------- the total to get running, and what the machine needs on day one ----------
     From marketing's page (the user, 12-17: "三点都加"). The total adds the price and the freight the page itself shows,
     so it follows the chosen option; "What you need to run it" lists the rest with the store's live prices (Hydra Gen2:
     the facts below are the Hydra Gen2 ones). */
  const usdIn = (el) => { const m = (el?.textContent || "").match(/\$\s?([\d,]+(?:\.\d+)?)/); return m ? Number(m[1].replace(/,/g, "")) : null; };
  const usd = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const priceShown = () => [...box.querySelectorAll('[id^="price-"] .price-item--last, [id^="price-"] .price__regular .price-item')].find(seen);
  const FREE = /free|免费|免运费|包邮|無料|kostenlos|gratis|gratuit|offert/i; // "Free" as the page's five languages say it (scripts/check-needs-cart.mjs)
  const freightShown = () => box.querySelector(".ol-shipping-cost__value");
  /* What each machine needs on day one, from its own page and spec table (scripts/pdp-plans.py; the user, 12-21: every machine
     page after the Hydra one, the XT left as it was). "glass": a water-cooled glass tube without a chiller of its own ("hybrid": only that option
     has one). No entry: no list, only the cost box. */
  const NEEDS = [
    [/^hydra-\d+-gen-2/, { glass: "hybrid", vent: ["An exhaust fan and duct come with the machine for venting outdoors.", "$0", "Included"], soft: "Works with LightBurn, RDWorks, and MakerBoost AI." }],
    [/^onelaser-hydra-(9|16)-/, { glass: "always", vent: ["Vent outdoors through the exhaust port, or filter indoors.", "", "Plan ahead"], soft: "Works with LightBurn and RDWorks." }],
    [/^cobra-(8|10|14)-/, { glass: "always", vent: ["Vent outdoors with an exhaust fan (not included), or filter indoors.", "", "Plan ahead"], soft: "Works with LightBurn and RDWorks." }],
    [/^(onelaser-xrf-desktop|xrf-gen2)-/, { desk: true, vent: ["An exhaust fan is built in. Run its duct outdoors.", "$0", "Built in"], riser: true, soft: "Works with LightBurn, RDWorks, and MakerBoost AI." }],
    [/^vertigo-/, { desk: true, vent: ["Smoke extraction is built in, and a 4 in exhaust hose comes with it.", "$0", "Included"], round: true, soft: "Works with LightBurn, RDWorks, and MakerBoost." }],
    [/^cobra-galvo-/, { desk: true, cool: "The fiber laser is air-cooled. Nothing to add.", vent: ["Marking metal makes fine dust and fumes. Vent them outdoors, or filter indoors.", "", "Plan ahead"], goggles: "Everyone in the room needs laser goggles rated for a 1064 nm fiber laser.", turn: "For tumblers, cups, and rings. Ask us which model fits before you order one.", soft: "Works with LightBurn and BSL." }],
  ];
  // as in handle.js (this is a plain script and imports nothing): a draft product is previewed at /products_preview, its address stands in the canonical link
  const pageAt = (path) => (String(path || "").match(/\/products\/([^/?#]+)/) || [])[1] || "";
  const handleNow = decodeURIComponent(/\/products_preview\/?$/.test(location.pathname) ? pageAt(document.querySelector('link[rel="canonical"]')?.href) || pageAt(document.querySelector("product-info[data-url]")?.dataset.url) : pageAt(location.pathname));
  const needs = (NEEDS.find(([re]) => re.test(handleNow)) || [])[1] || null;
  const glassTube = (title) => needs?.glass === "always" || (needs?.glass === "hybrid" && /hybrid/i.test(title || ""));
  // the filter each unit's own page names for the size (FILTRA_FOR, src/data/supplies.js): the Micro is for desktop lasers
  const hydraSize = Number((handleNow.match(/hydra-(\d+)-/) || [])[1] || 0);
  const PARTS_OF = {
    chiller: needs?.glass ? "onelaser-industrial-chiller-for-hydra-laser-engraver" : "",
    filter: needs?.desk ? "filtrabox-micro" : hydraSize > 9 ? "filtrabox-expand-x-2" : "filtrabox-compact-x",
    rotary: needs?.round ? "" : needs?.turn ? "piburn-galvo-grip-a-chuck-rotary-for-onelaser" : "multi-function-rotary-axis-57-motor",
    lightburn: "lightburn-software-pro-license-key",
  };
  const FILTER_NAME = { "filtrabox-micro": "FiltraBox Micro", "filtrabox-compact-x": "FiltraBox Compact X", "filtrabox-expand-x-2": "FiltraBox Expand X-2" };
  // a part's price, and whether it can be bought now (id: the first variant in stock; none when it is sold out)
  const infos = new Map(); // handle -> its answer, read once (a failed one is asked again)
  const infoOf = (handle) => {
    if (!handle) return Promise.resolve(null); // this machine has no such part
    if (!infos.has(handle)) infos.set(handle, readInfo(handle).then((i) => { if (!i) infos.delete(handle); return i; }));
    return infos.get(handle);
  };
  const small = (src) => { try { const u = new URL(src || "", "https://cdn.shopify.com"); if (!src) return ""; u.searchParams.set("width", "192"); return u.href; } catch { return ""; } }; // a 64px picture, sharp on a phone
  const readInfo = (handle) => fetch("/products/" + handle + ".js").then((r) => (r.ok ? r.json() : null)).then((p) => {
    if (!p) return null;
    const v = (p.variants || []).find((x) => x.available);
    return { price: (v || p).price / 100, id: v?.id || null, pic: small(p.featured_image) };
  }, () => null);
  const priceOf = (handle) => infoOf(handle).then((i) => (i ? i.price : null));
  /* <cart-math> Plain function, run on its own by scripts/check-needs-cart.mjs (gpt-review 12-18).
     pickVariant: the variant the ticked options name, in their order (or the form's, while nothing is ticked); null when
       none matches, and then nothing is counted or drawn again until the choice changes.
     toAdd: what the cart lacks of a list. buyOnce: one purchase of the list. It reads the cart, stops when that is not what
       the list was drawn with, and then asks the store ONE time for everything together; whatever comes back, it never asks
       again (three review rounds in December were lost to retry rules). answerOf: what the store's answer means. */
  /* heldFrom: what the cart holds, by variant, for a purchase of one machine. A chiller cools one glass tube: those that
     belong to the cart's other glass machines (another size's Hybrid, a first-generation Hydra, a Cobra) are not free. The
     CW-5200 does the same work ("for CO2 glass laser tubes", up to 150W) and counts as one (gpt-review 12-20). */
  const heldFrom = (items, chillerId, machineId) => {
    const held = {};
    let others = 0, coolers = 0;
    for (const i of items || []) {
      if (i.variant_id === chillerId || i.handle === "cw-5200-industrial-water-chiller") coolers += i.quantity;
      held[i.variant_id] = (held[i.variant_id] || 0) + i.quantity;
      const glass = /^cobra-\d|^onelaser-hydra-(9|16)-/.test(i.handle || "") || (/^hydra-\d+-gen-2/.test(i.handle || "") && /hybrid/i.test(i.variant_title || ""));
      if (glass && i.variant_id !== machineId) others += i.quantity;
    }
    if (chillerId) held[chillerId] = Math.max(0, coolers - others);
    return held;
  };
  /* coolerCost: what the chillers for this purchase come to. Those in the cart already keep the price they are in the cart
     with (the cart's other glass machines take theirs first); only the missing ones are counted at the store's price
     (gpt-review 12-21, blocked: a cheaper CW-5200 in the cart was counted as a new OneLaser chiller). */
  const coolerCost = (items, chillerId, machineId, need, price) => {
    const units = (items || []).filter((i) => i.variant_id === chillerId || i.handle === "cw-5200-industrial-water-chiller").flatMap((i) => Array(i.quantity).fill((i.final_price ?? i.price ?? price * 100) / 100));
    const free = units.slice(units.length - Math.min(units.length, heldFrom(items, chillerId, machineId)[chillerId] || 0)).slice(0, need);
    return free.reduce((n, x) => n + x, 0) + (need - free.length) * price;
  };
  /* partCost: the same for any other part of a list: units in the cart at the cart's price, the missing ones at the store's
     (gpt-review 12-21, blocked: a discounted LightBurn in the cart was counted at its full price). */
  const partCost = (items, id, need, price) => {
    const units = (items || []).filter((i) => i.variant_id === id).flatMap((i) => Array(i.quantity).fill((i.final_price ?? i.price ?? price * 100) / 100)).slice(0, need);
    return units.reduce((n, x) => n + x, 0) + (need - units.length) * price;
  };
  const toAdd = (want, held) => want.map((w) => ({ ...w, quantity: w.quantity - (held[w.id] || 0) })).filter((w) => w.quantity > 0);
  const buyOnce = async (want, drawnWith, io) => {
    const held = await io.cart();
    if (!held) return "no-cart";
    const items = toAdd(want, held);
    if (JSON.stringify(items) !== JSON.stringify(toAdd(want, drawnWith))) return "changed";
    if (!items.length) return "nothing";
    return io.add(items);
  };
  const answerOf = (status, body) => (status >= 500 || !body ? "unknown" : status >= 400 || body.status || body.errors ? "refused" : "ok");
  const pickVariant = (variants, picked, formId) => (variants || []).find((x) => picked.length && picked.length === (x.options || []).length && picked.every((p, i) => x.options[i] === p))
    || (picked.length ? null : (variants || []).find((x) => String(x.id) === String(formId))) || null;
  /* </cart-math> */
  const deliveryBox = box.querySelector(".ol-delivery");
  /* One count for the box and the list (gpt-review 12-18): the machine's price comes from the store by the variant the
     form will add (never the price on screen, which lags a moment behind a switch), times the quantity; a Hybrid's
     chiller is required, one per machine. A price the store has not given yet (still loading, or failed) is no price:
     no subtotal is shown until it is known, and a failed one is asked for again. Freight is the page's own flat rate for
     one machine; for more than one it is left to checkout. */
  const variantId = () => box.querySelector('form[action*="/cart/add"] input[name="id"]')?.value || "";
  const quantity = () => Math.max(1, parseInt(box.querySelector('input[name="quantity"]')?.value, 10) || 1);
  let product = null; // the store's own record of this product: variants with id, title and price
  const productOnce = (() => { let p; return () => (p ||= fetch(location.pathname.replace(/\/$/, "") + ".js").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => { product = j; if (!j) p = null; return j; })); })();
  const known = {}; // part handle -> price, once the store gave it
  /* What the cart holds, for the cost box: the box and the list count a chiller that is there already the same way
     (gpt-review 12-21, blocked: they disagreed). Read once, and again after something was added on this page. */
  let cartHeld = null, coolerId = 0, reading = null;
  const readCart = () => (reading ||= Promise.all([cartItems(), infoOf(PARTS_OF.chiller)]).then(([list, info]) => { cartHeld = list || []; coolerId = info?.id || 0; reading = null; }));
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
    const picked = chosen();
    // not loaded yet: load, then count again; loaded but no variant matches: nothing, until the choice changes
    if (!product) { productOnce().then((j) => j && then()); return null; }
    const v = pickVariant(product.variants, picked, variantId());
    if (!v) return null;
    const qty = quantity();
    const hybrid = glassTube(v.title); // its glass tube is water-cooled
    const each = hybrid ? (PARTS_OF.chiller in known ? known[PARTS_OF.chiller] : (ask(PARTS_OF.chiller, then), null)) : 0;
    // the chillers of this purchase, all together: one in the cart that is free for it keeps the cart's price
    const chiller = each == null ? null : !hybrid ? 0 : cartHeld === null ? (readCart().then(then), null) : coolerCost(cartHeld, coolerId, v.id, qty, each);
    const sEl = freightShown();
    const s = sEl ? (usdIn(sEl) ?? (FREE.test(sEl.textContent) ? 0 : null)) : null;
    const machine = (v.price / 100) * qty;
    const ready = chiller != null && s != null;
    return { id: v.id, title: v.title === "Default Title" ? "" : v.title, qty, hybrid, machine, chiller, freight: qty > 1 ? null : s, ready,
      sum: ready ? machine + chiller + (qty > 1 ? 0 : s) : null };
  };
  // the needs list's prices, asked for before the list is opened
  const load = (src) => { if (src) new Image().src = src; };
  const machinePic = () => { const c = count(() => {}); const v = (product?.variants || []).find((x) => x.id === c?.id); return small(v?.featured_image?.src || product?.featured_image); };
  /* A machine without a price yet (snippets/os26-pdp.liquid, os26_draft: in the draft theme only): the same list, with x for the numbers the team
     still owes and nothing to buy. The store does not give a draft product's record, so its version and picture are read from the page. */
  const unpriced = () => !!document.getElementById("price-os26-draft");
  const draftCount = () => ({ title: chosen().join(" / "), qty: quantity(), hybrid: false, machine: 0, chiller: 0, freight: 0, ready: false, sum: null, unpriced: true });
  const draftPic = () => small([...document.querySelectorAll(".os26-pdp .product__media-list img")].find(seen)?.src);
  const needsReady = () => { if (unpriced()) { load(draftPic()); Object.values(PARTS_OF).forEach((h) => infoOf(h).then((i) => load(i?.pic))); return; } if (document.querySelector(".os26-total-more")) { productOnce().then(() => load(machinePic())); Object.values(PARTS_OF).forEach((h) => infoOf(h).then((i) => load(i?.pic))); } };
  if (deliveryBox && freightShown()) {
    const total = document.createElement("div");
    total.className = "os26-total";
    total.hidden = true;
    total.innerHTML = '<p class="os26-total-head">Cost to get up and running</p>'
      + '<p class="os26-total-row"><span>Machine</span><b data-k="m"></b></p>'
      + '<p class="os26-total-row"><span>Freight shipping <small>lower 48 states</small></span><b data-k="s"></b></p>'
      + '<p class="os26-total-row" data-row="c" hidden><span>' + (needs?.glass === "always" ? "Water chiller" : "Water chiller (Hybrid)") + '</span><b data-k="c"></b></p>'
      + '<p class="os26-total-row"><span>Sales tax <small>varies by state</small></span><b class="os26-total-later">Added at checkout</b></p>'
      + '<p class="os26-total-row os26-total-sum"><span data-k="tl">Total before tax</span><b data-k="t"></b></p>'
      + '<p class="os26-total-note"></p>';
    if (needs) {
      const more = document.createElement("button");
      more.type = "button";
      more.className = "os26-total-more";
      more.textContent = "See what you need to run it";
      total.querySelector(".os26-total-note").append(more);
    }
    const paint = () => {
      const c = count(paint), card = freightShown();
      card?.classList.toggle("os26-free", FREE.test(card.textContent)); // free shipping is said in green, wherever it stands (the user, 12-23)
      // nothing shown until every required price is known: never a subtotal that is short
      total.hidden = !c || !c.ready;
      // the freight is said once: with the total under it, the delivery card keeps only where it goes (12-21)
      deliveryBox.classList.toggle("os26-freight-below", !total.hidden);
      const where = deliveryBox.querySelector(".ol-shipping-cost__note");
      if (where?.firstChild?.nodeType === 3 && where.querySelector(":scope > br")) { // "Per machine · Contiguous U.S." belongs to the price above it
        const s = document.createElement("span");
        s.className = "os26-freight-where";
        where.prepend(s);
        s.append(s.nextSibling, where.querySelector(":scope > br"));
      }
      if (total.hidden) return;
      const put = (k, v) => { const b = total.querySelector('[data-k="' + k + '"]'); if (b.textContent !== v) b.textContent = v; };
      put("m", (c.qty > 1 ? c.qty + " × " : "") + usd(c.machine / c.qty));
      put("s", c.freight == null ? "Calculated at checkout" : c.freight ? usd(c.freight) : "Free");
      total.querySelector('[data-k="s"]').classList.toggle("os26-free", c.freight === 0);
      total.querySelector('[data-row="c"]').hidden = !c.chiller;
      if (c.chiller) put("c", usd(c.chiller));
      put("tl", c.freight == null ? "Total before freight and tax" : "Total before tax");
      put("t", usd(c.sum));
    };
    deliveryBox.after(total);
    paint();
    const later = () => requestAnimationFrame(paint);
    if (needs?.glass) {
      const again = () => readCart().then(paint);
      document.addEventListener("os26:cart-added", again);
      window.addEventListener("pageshow", (e) => e.persisted && again());
      window.addEventListener("focus", again); // the cart may have changed in another tab
    }
    const watch = new MutationObserver(later);
    for (const el of [box.querySelector('[id^="price-"]'), deliveryBox]) if (el) watch.observe(el, { subtree: true, childList: true, characterData: true });
    // the variant id and the quantity are form values: a change to them is not a change to the page
    box.addEventListener("change", later);
    box.addEventListener("input", later);
    box.addEventListener("click", (e) => { if (e.target.closest("quantity-input button, variant-selects")) setTimeout(paint, 60); });
  }
  /* The list buys, too (the user, 12-20: "做一键全部加购，可选配件默认不勾"): one button adds the machine, what it requires and
     the extras ticked, in one request, and opens the cart. An extra is never ticked beforehand. What the cart holds
     already is marked and not added again. A failed or unanswered request is not repeated: the button becomes the way to
     the cart, where the truth is (buyOnce above; scripts/check-needs-cart.mjs). */
  const ROOT = window.Shopify?.routes?.root || "/";
  const cartItems = () => Promise.race([
    fetch(ROOT + "cart.js", { cache: "no-store", headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : null)).then((c) => (c ? c.items || [] : null)),
    new Promise((done) => setTimeout(done, 8000, null)),
  ]).catch(() => null);
  // through the team's own gift rules when they are there; the pre-order note is put on by the theme's guard, and here too
  const addAll = (items) => (unsure(true), Promise.race([
    Promise.resolve().then(() => (window.OneLaserGiftCart?.mutate || window.fetch.bind(window))(ROOT + "cart/add.js", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ items: items.map((i) => { const note = window.OneLaserPreorderNote?.(i.id); return note ? { ...i, properties: { "Pre-order": note } } : i; }) }),
    })).then(async (r) => answerOf(r.status, await r.json().catch(() => null))),
    new Promise((done) => setTimeout(done, 25000, "unknown")),
  ]).catch(() => "unknown").then((end) => { if (end !== "unknown") unsure(false); return end; }));
  // no answer came: for two minutes, on any page of this tab, the list only leads to the cart (the add may still arrive)
  const WAIT = "os26-needs-unsure";
  // The mark is set before the request leaves and taken off only when the answer is here, so a page reloaded in between
  // cannot buy the same machine a second time (gpt-review 12-20)
  const unsure = (on) => { try { if (on) sessionStorage.setItem(WAIT, String(Date.now())); if (on === false) sessionStorage.removeItem(WAIT); return Date.now() - Number(sessionStorage.getItem(WAIT) || 0) < 120000; } catch { return on; } };
  const SAY = {
    refused: "We couldn't add everything. Please check your cart.",
    unknown: "We couldn't confirm what was added. Please check your cart before trying again.",
    none: "Nothing was added. Try again with fewer add-ons. Outside the lower 48 states? Call (626) 800-4130.",
    "no-cart": "We couldn't load your cart. Please try again.",
    changed: "Your cart changed, so we updated this list. Please check it and try again.",
  };
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest(".os26-total-more");
    if (!btn || !needs || sheet.open || btn.disabled || buying) return;
    btn.disabled = true;
    try {
      const [, first, chillerInfo, filter, rotary, lightburn] = await Promise.all([unpriced() ? null : productOnce(), cartItems(), ...[PARTS_OF.chiller, PARTS_OF.filter, PARTS_OF.rotary, PARTS_OF.lightburn].map(infoOf)]);
      if (chillerInfo) known[PARTS_OF.chiller] = chillerInfo.price;
      if (first) { cartHeld = first; coolerId = chillerInfo?.id || 0; } // the box and the list from the same cart
      const c = unpriced() ? draftCount() : count(() => {});
      if (!c || sheet.open) return;
      const panel = document.createElement("div");
      panel.className = "os26-doc os26-needs";
      needsPanel(panel, c, { chillerInfo, filter, rotary, lightburn }, first || [], new Set(), "");
      openPanel("What you need to run it", panel, "read");
    } finally { btn.disabled = false; }
  });
  /* Until an answer is here the popup stays open, over the whole page, so nothing else can add the same machine meanwhile
     (gpt-review 12-20); and while an unanswered add may still arrive, the page's own buy buttons lead to the cart too. */
  sheet.addEventListener("cancel", (e) => { if (buying) e.preventDefault(); });
  const BUY = '#spb__pre-order-button, button[name="add"], .shopify-payment-button__button, .shopify-payment-button__more-options, .os26-bar-buy';
  for (const type of ["click", "submit"]) document.addEventListener(type, (e) => {
    if (!(type === "click" ? e.target.closest?.(BUY) : e.target.matches?.('form[action*="/cart/add"]')) || !unsure()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    location.assign(ROOT + "cart");
  }, true);
  /* "Get a PDF quote" under the buy buttons (snippets/os26-quote-row.liquid): the option and number chosen now, and the chiller a
     glass tube cannot run without, so the quote is never short of what the machine needs. The popup is src/components/Quote.jsx. */
  document.addEventListener("click", (e) => {
    const row = e.target.closest?.('[data-os26-quote="product"]');
    if (!row || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    // the option ticked now, as in count(): the form's own id follows a moment after the click
    productOnce().then(() => {
      const v = pickVariant(product?.variants, chosen(), variantId());
      if (!v) return (location.href = row.href); // the store did not give the product, or has no such option: ask the team
      const qty = quantity(), items = [{ handle: handleNow, id: v.id, qty }];
      if (glassTube(v.title) && PARTS_OF.chiller) items.push({ handle: PARTS_OF.chiller, qty });
      window.dispatchEvent(new CustomEvent("onelaser:popup", { detail: { kind: "quote", from: "product", items } }));
    });
  });
  function needsPanel(panel, c, { chillerInfo, filter, rotary, lightburn }, items, ticked, message) {
    const heldIn = (list) => heldFrom(list, chillerInfo?.id, c.id);
    const held = heldIn(items);
    const inCart = (id, n) => (held[id] || 0) >= n;
    const cooling = !c.hybrid || c.chiller == null || !chillerInfo?.id ? c.chiller : coolerCost(items, chillerInfo.id, c.id, c.qty, chillerInfo.price);
    const part = (info) => info?.id && { id: info.id, quantity: 1, each: partCost(items, info.id, 1, info.price) };
    const machine = { id: c.id, quantity: c.qty };
    const chiller = c.hybrid && chillerInfo?.id ? { id: chillerInfo.id, quantity: c.qty } : null;
    const ship = window.OneLaserPreorderShip?.[c.id];
    // a row: title, text, price, tag, picture (the product's own, or a drawing for what is no product of ours), what it buys
    const COOL = "M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5", AIR = "M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2", FREIGHT = "M2.5 6.5h11v10h-11zM13.5 10h4l3.5 3.5v3h-7.5M6.5 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM17 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z";
    const rows = [
      [c.title || words($("h1", box)), c.qty > 1 ? "Your selected machine × " + c.qty + "." : "Your selected machine.", c.unpriced ? "$x,xxx" : usd(c.machine), "Required", c.unpriced ? draftPic() : machinePic(), machine],
      c.hybrid
        ? ["Cooling", chillerInfo && !chillerInfo.id ? "The glass CO₂ tube requires a water chiller, sold separately. The OneLaser chiller is sold out right now: ask us when it's back." : "The glass CO₂ tube requires a water chiller, sold separately. OneLaser chiller:", cooling != null ? usd(cooling) : "", "Required", chillerInfo?.pic || COOL, chiller]
        : ["Cooling", needs.cool || "The RF tube is air-cooled. Nothing to add.", "$0", "Built in", COOL],
      ["Ventilation", ...needs.vent, AIR],
      ...(needs.goggles ? [["Laser goggles", needs.goggles, "", "Required", "M3 10h7v4a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM14 10h7v4a3 3 0 0 1-3 3h-1a3 3 0 0 1-3-3zM10 11.5c1-1 3-1 4 0"]] : []),
      ["Indoor filtration", "Can't vent outdoors? The " + FILTER_NAME[PARTS_OF.filter] + " filters fumes indoors.", filter ? usd(filter.price) : "", "Optional", filter?.pic || AIR, part(filter)],
      needs.round
        ? ["Rotary", "The rotary is part of the machine. Nothing to add.", "$0", "Built in", "M6 4h12M8 4v13a4 4 0 0 0 8 0V4M4 21h16"]
        : ["Rotary", needs.turn || (needs.riser ? "For tumblers, cups, and bottles. Use it with the Riser Base." : "For tumblers, cups, and bottles via the 4-pin rotary port."), rotary ? usd(rotary.price) : "", "Optional", rotary?.pic || "", part(rotary)],
      ["Software", needs.soft + " LightBurn Pro license, final sale.", lightburn ? usd(lightburn.price) : "", "Optional", lightburn?.pic || "", part(lightburn)],
      ["Freight shipping", c.unpriced ? "Within the lower 48 states." : "Flat-rate crated delivery within the contiguous U.S.", c.unpriced ? "$xxx" : c.freight == null ? "Calculated at checkout" : c.freight ? usd(c.freight) : "Free", "Required", FREIGHT],
    ];
    panel.innerHTML = '<p class="os26-needs-lead">Everything this machine needs on day one, priced upfront so there are no surprises.</p><ul class="os26-needs-list"></ul>'
      + '<div class="os26-needs-foot"><p class="os26-needs-sum"><span></span><b></b></p><p class="os26-needs-note">Select any add-ons you want. Tax and shipping for add-ons are calculated at checkout.</p><p class="os26-needs-say" role="status"></p></div>';
    const ul = panel.querySelector("ul");
    const extras = []; // { buy, input }
    for (const [title, text, price, tag, pic, buy] of rows) {
      const li = document.createElement("li");
      const pickable = tag === "Optional" && buy && !c.unpriced && !inCart(buy.id, buy.quantity);
      const row = document.createElement(pickable ? "label" : "div");
      row.className = "os26-needs-row";
      row.innerHTML = '<span class="os26-needs-pic"></span><span class="os26-needs-what"><b></b><small></small></span><span class="os26-needs-price"><b></b><em></em></span>';
      const spot = row.querySelector(".os26-needs-pic");
      if (/^https:/.test(pic)) {
        const img = document.createElement("img");
        img.src = pic;
        img.alt = ""; // the row's title says it
        img.width = img.height = 64;
        spot.append(img);
      } else if (pic) {
        spot.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg>';
        spot.querySelector("path").setAttribute("d", pic);
      }
      row.querySelector(".os26-needs-what b").textContent = title;
      row.querySelector(".os26-needs-what small").textContent = text;
      if (buy === machine && ship) { // bought here, so said here: a pre-order and when it ships
        const when = document.createElement("small");
        const day = /^\d{4}-\d\d-\d\dT/.test(ship) ? new Date(ship) : null;
        when.className = "os26-needs-when";
        when.textContent = "Pre-order. " + (!day ? ship.replace(/\.$/, "") + "." : day > new Date() ? "Ships by " + day.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", year: "numeric" }) + "." : "");
        row.querySelector(".os26-needs-what").append(when);
      }
      row.querySelector(".os26-needs-price b").textContent = tag === "Optional" && buy ? usd(buy.each) : price;
      if (price === "Free") row.querySelector(".os26-needs-price b").classList.add("os26-free");
      const em = row.querySelector("em");
      if (pickable) {
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = ticked.has(buy.id);
        const word = document.createElement("span");
        em.className = "os26-needs-pick";
        em.append(input, word);
        const paint = () => { word.textContent = input.checked ? "Selected" : "Select"; };
        input.addEventListener("change", () => { ticked[input.checked ? "add" : "delete"](buy.id); paint(); total(); });
        paint();
        extras.push({ buy, input });
      } else {
        const says = buy && inCart(buy.id, buy.quantity) ? "In cart" : tag === "Optional" && price && !buy ? "Sold out" : tag; // no price: it did not load, which is not the same
        em.textContent = says;
        em.dataset.tag = says.toLowerCase().replace(/\s+/g, "-");
        if (says === "In cart" && tag === "Optional") extras.push({ buy, input: null });
      }
      li.append(row);
      ul.append(li);
    }
    const foot = panel.querySelector(".os26-needs-foot"), sum = panel.querySelector(".os26-needs-sum"), say = panel.querySelector(".os26-needs-say");
    const chosen = () => extras.filter((x) => !x.input || x.input.checked);
    const total = () => {
      if (!c.ready) return;
      sum.querySelector("span").textContent = c.freight == null ? "Subtotal before freight (selected items)" : "Subtotal (selected items + freight)";
      sum.querySelector("b").textContent = usd(c.sum - c.chiller + cooling + chosen().reduce((n, x) => n + x.buy.each, 0));
    };
    if (c.unpriced) {
      sum.querySelector("span").textContent = "Total before tax";
      sum.querySelector("b").textContent = "$x,xxx";
      panel.querySelector(".os26-needs-note").textContent = "Pricing will be posted here before this machine goes on sale.";
    } else if (c.ready) total();
    else { // a required price did not load: no total rather than a short one, and nothing to buy here
      sum.querySelector("span").textContent = "The chiller price didn't load. Close this and try again, or ask us.";
      sum.querySelector("b").remove();
    }
    const toCart = () => {
      const a = document.createElement("a");
      a.className = "os26-needs-cart";
      a.href = ROOT + "cart";
      a.textContent = "View cart";
      return a;
    };
    const tell = (what) => { say.textContent = SAY[what] || ""; };
    if (message) tell(message);
    // what the machine cannot run without must be for sale too, or the page's own Add to Cart is the way
    if (!c.ready || !(product?.variants || []).find((v) => v.id === c.id)?.available || (c.hybrid && !chiller)) return;
    if (unsure()) { tell("unknown"); foot.append(toCart()); return; }
    const add = document.createElement("button");
    add.type = "button";
    add.className = "os26-needs-add";
    add.textContent = "Add selected to cart";
    foot.append(add);
    add.addEventListener("click", async () => {
      if (buying) return;
      buying = true;
      add.disabled = true;
      add.textContent = "Adding…";
      tell("");
      for (const x of extras) if (x.input) x.input.disabled = true;
      const want = [machine, chiller, ...chosen().map((x) => x.buy)].filter(Boolean).map(({ id, quantity }) => ({ id, quantity }));
      const end = await buyOnce(want, held, { cart: () => cartItems().then((l) => l && heldIn(l)), add: addAll });
      if (end === "ok" || end === "nothing") { location.assign(ROOT + "cart"); return; } // "buying" stays on until the page is left
      buying = false;
      if (end === "changed") {
        needsPanel(panel, c, { chillerInfo, filter, rotary, lightburn }, (await cartItems()) || items, ticked, "changed");
        return;
      }
      /* The store said no and the cart holds nothing of it: the way on is this list, not an empty cart (the user, 12-21) */
      const now = end === "refused" ? await cartItems() : null, holds = now && heldIn(now);
      const none = !!holds && want.every((w) => (holds[w.id] || 0) <= (held[w.id] || 0));
      tell(none ? "none" : end);
      if (end === "no-cart" || none) { // nothing was sent, or nothing went in: the button may be pressed again
        for (const x of extras) if (x.input) x.input.disabled = false;
        add.disabled = false;
        add.textContent = "Add selected to cart";
      } else add.replaceWith(toCart());
    });
  }
  // back from the cart with the browser's Back button: the list was drawn for the cart of before
  window.addEventListener("pageshow", (e) => { if (!e.persisted) return; buying = false; if (sheet.open && sheet.querySelector(".os26-needs")) sheet.close(); });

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
    const papers = tileLink(/pipedrive|brochure|manual/i);
    act(papers || tileLink(/#Specs$/), "", papers ? "M12 4v11m0 0-4-4m4 4 4-4M5 19h14" : "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"); // a machine without a brochure yet leads to its specs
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
    card(support, own(support?.querySelector("span")), "Lifetime support\u00a0· (626) 800-4130"); // the dot stays on the first line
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
    (card.closest(".one-block-inner") || card).classList.add("os26-card-link"); // the white card itself, not the words inside it: all of it moves and all of it opens
    (card.querySelector(".feature-card-content") || card).append(a);
  }
  // "Frequently bought together" (Selleasy app): a click anywhere on a row ticks it, not only on the small box. The app's
  // own picture and name (its product popup), choice, number and box keep their own clicks.
  document.addEventListener("click", (e) => {
    const row = e.target.closest?.(".os26-pdp .lb-upsell-ppa-card-product");
    if (!row || e.defaultPrevented || e.target.closest("input, select, option, label, a, button, .lb-spc-image-cont, .lb-spc-details-name, .lb-spc-details-btm")) return;
    row.querySelector("input.lb-spc-details-checkbox:not(:disabled)")?.click();
  });
  // the page's section bar marks the part being read. The section's own script marks a part only while its top crosses a thin
  // band, so a quick swipe skipped parts (the questions and the footer still said "Specs", every machine page, 12-24):
  // counted from where the page stands instead, and once more when it has come to rest, after that script has spoken.
  // scripts/check-pdp.mjs runs partTop and barMark as they stand here.
  // Where a part begins: one of the two video blocks is hidden behind the other's tab and stands where the other does; a part hidden any other way is nowhere.
  const partTop = (part) => {
    const at = seen(part) ? part : part.closest(".os26-reel-off") && document.querySelector(".os26-reel-tabs")?.closest(".shopify-section");
    return at && seen(at) ? at.getBoundingClientRect().top : Infinity;
  };
  // The last part whose top has passed the line is marked; above the first one (the buy area) none is, and the count is back at the start.
  const barMark = (bar, parts, topOf, lineAt) => () => {
    const line = lineAt(), now = parts.reduce((n, x, i) => (topOf(x.part) <= line ? i : n), -1), at = bar.querySelector(".js-current-index");
    parts.forEach(({ tab }, i) => {
      if (tab.classList.contains("is-active") !== (i === now)) tab.classList.toggle("is-active", i === now);
      if (i === now) tab.setAttribute("aria-current", "true"); else tab.removeAttribute("aria-current");
    });
    const count = parts[Math.max(now, 0)].tab.dataset.index;
    if (at && at.textContent !== count) at.textContent = count;
  };
  {
    const bar = document.querySelector(".sticky-tab-nav");
    const parts = [...(bar?.querySelectorAll(".sticky-tab-nav__item") || [])].map((tab) => ({ tab, part: document.getElementById(tab.dataset.target) })).filter((x) => x.part);
    if (parts.length) {
      let rest = 0;
      const now = barMark(bar, parts, partTop, () => window.innerHeight * 0.4), mark = () => { if (!sheet.open) now(); }; // a section may stand in the popup
      const moved = () => { mark(); clearTimeout(rest); rest = setTimeout(mark, 140); };
      window.addEventListener("scroll", moved, { passive: true });
      window.addEventListener("resize", moved);
      sheet.addEventListener("close", moved); // what changed under an open popup (a phone turned round); its sections are back in place by now: that listener stands above
      new ResizeObserver(moved).observe(document.body); // a video tab, an opened answer or a late app changes where the parts stand
      mark();
    }
  }
  // a video's card plays it wherever it is clicked, its words too, not only the picture
  document.addEventListener("click", (e) => {
    const words = !e.defaultPrevented && !e.target.closest("a, button") && e.target.closest("#MainContent .Slide-introduction-footenote");
    if (words) words.closest(".swiper-slide")?.querySelector(".video-popup-trigger")?.click();
  });
  // the team's own video popup closes with Escape too, as every other popup here does
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const film = [...document.querySelectorAll('[class^="video-modal-"]')].find((m) => m.style.display === "block");
    film?.querySelector(".modal-close")?.click();
  });
  // another site's form (the brochure) in a frame: the shop's own pages may not be framed, that site's form may
  document.addEventListener("click", (e) => {
    const call = e.target.closest("[data-os26-book]");
    // without the site's script (class os26-on) the link goes to the booking page as before
    if (!call || e.metaKey || e.ctrlKey || e.shiftKey || !document.documentElement.classList.contains("os26-on")) return;
    e.preventDefault();
    if (sheet.open) { sheet.close(); restore(); } // the call's popup would open under this one
    window.dispatchEvent(new CustomEvent("onelaser:popup", { detail: { kind: "book" } }));
  });
  /* The form comes from another site and is slow to draw itself, so its popup is a dialog of its own, made ahead with
     the form in it (a frame that is moved starts over) and kept: a click only shows it, with whatever was typed. */
  const forms = new Map(); // form address -> its dialog
  const formSheet = (a) => {
    if (forms.has(a.href)) return forms.get(a.href);
    const d = document.createElement("dialog");
    d.className = "os26-sheet os26-form-sheet";
    d.dataset.size = "form";
    d.setAttribute("aria-label", a.dataset.os26Title);
    d.append($(".os26-sheet-head", sheet).cloneNode(true), document.createElement("div"));
    const title = $("p", d), inside = d.lastChild;
    title.removeAttribute("id");
    title.textContent = a.dataset.os26Title;
    inside.className = "os26-sheet-body";
    inside.tabIndex = -1;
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
    inside.append(panel);
    d.inert = true; // drawn but out of sight and out of reach until it is opened (src/shopify/pdp.css)
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest(".os26-sheet-x")) d.close(); });
    d.addEventListener("close", () => {
      if (d.open) return;
      d.inert = true;
      if (!sheet.open) document.documentElement.classList.remove("os26-sheet-open");
    });
    document.body.append(d);
    forms.set(a.href, d);
    return d;
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-os26-frame]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const d = formSheet(a); // from inside another popup it opens over it, and that one is there again after
    if (d.open) return;
    d.inert = false;
    d.showModal();
    d.lastChild.focus({ preventScroll: true }); // as the other popups: the content, not the cross
    document.documentElement.classList.add("os26-sheet-open");
  });

  /* ---------- popups open with their content already there (the user, 12-17: "all popups load slowly") ----------
     The moment a reader points at, touches or tabs to a card or link, what its popup shows starts loading: the
     pictures of a card's sections (hidden sections keep their lazy pictures unloaded until shown) and the page a
     returns / warranty / stories link reads.
     And before that (the user, 12-20: "所有弹窗预加载，静默加载"): once the page itself is up and idle, everything a
     popup can show is fetched quietly, one thing after another so it never competes with the page: the policy pages, the
     prices of the needs list, the brochure form, then each card's pictures from the top of the page down. A visitor who
     asked for less data, or is on a very slow line, keeps loading on the tap only. */
  const net = navigator.connection;
  const frugal = !!net && (net.saveData || /(^|-)2g$/.test(net.effectiveType || ""));
  // a popup is 1120px wide at most: its pictures are asked for at that size, not at the whole screen's
  const popupSize = (img) => { if (img.srcset && /^(|auto|100vw)$/.test(img.sizes.trim())) img.sizes = "(max-width: 749px) 100vw, 1000px"; };
  const eager = (root) => { for (const img of root.querySelectorAll('img[loading="lazy"]')) { popupSize(img); img.loading = "eager"; } };
  const warm = (el) => {
    const card = el.closest?.("[data-os26-sections]");
    if (card) [...keys(card).map(section), groupSrc(card)].forEach((s) => s && eager(s));
    const doc = el.closest?.("[data-os26-doc]");
    if (doc) return readPage(doc.href, doc.dataset.os26Doc).catch(() => {});
    const form = el.closest?.("[data-os26-frame]");
    if (form) return void formSheet(form);
    if (el.closest?.(".os26-total-more")) return needsReady();
    // a video plays in the team's own player: be connected to it before the click
    if (el.closest?.(".video-popup-trigger, .Slide-introduction-absolute, [data-os26-proof-video], .os26-proof--video") && !document.querySelector("link[data-os26-pre]")) {
      for (const href of ["https://www.youtube.com", "https://i.ytimg.com", "https://www.google.com"]) {
        const l = document.createElement("link");
        l.rel = "preconnect"; l.href = href; l.dataset.os26Pre = "";
        document.head.append(l);
      }
    }
  };
  for (const type of frugal ? ["touchstart"] : ["pointerover", "touchstart", "focusin"]) document.addEventListener(type, (e) => warm(e.target), { passive: true });
  const idle = (fn) => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 2500));
  const afterLoad = (fn) => (document.readyState === "complete" ? idle(fn) : window.addEventListener("load", () => idle(fn), { once: true }));
  // a picture that is asked for now, at the lowest priority; done when it is here and ready to paint, or after 8 s
  const fetchPic = (img) => {
    if (img.complete && img.naturalWidth) return Promise.resolve();
    popupSize(img);
    img.fetchPriority = "low";
    img.loading = "eager";
    return Promise.race([img.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 8000))]);
  };
  afterLoad(async () => {
    if (frugal) return;
    const phone = matchMedia("(max-width: 749px)").matches;
    const step = () => new Promise((ok) => idle(ok));
    const read = new Set();
    for (const a of document.querySelectorAll("[data-os26-doc]")) {
      if (read.has(a.href)) continue;
      read.add(a.href);
      readPage(a.href, a.dataset.os26Doc).catch(() => {});
    }
    needsReady();
    await step();
    document.querySelectorAll("[data-os26-frame]").forEach(formSheet);
    for (const card of document.querySelectorAll(".os26-hl-card[data-os26-sections]")) {
      await step();
      // many pictures come twice, one for phones and one for computers: only this screen's
      const all = [...keys(card).map(section), groupSrc(card)].filter(Boolean).flatMap((s) => [...s.querySelectorAll('img[loading="lazy"]')]).filter((i) => {
        const other = i.closest(phone ? ".hide-phone" : ".hide-pc");
        return !other || !other.parentElement.querySelector(phone ? ".hide-pc" : ".hide-phone");
      });
      const pics = phone ? all.slice(0, 3) : all; // on a phone what the popup opens on; the rest once the card is touched
      for (let i = 0; i < pics.length; i += 3) await Promise.all(pics.slice(i, i + 3).map(fetchPic)); // three at a time
    }
  });

  // the same cards on the page itself, and when the window or the language changes
  const fitAll = () => { fitCards(document.getElementById("MainContent")); if (sheet.open) fitCards(body); };
  afterLoad(fitAll);
  let fitting = 0;
  window.addEventListener("resize", (e) => { if (!e.isTrusted) return; clearTimeout(fitting); fitting = setTimeout(fitAll, 150); });
  new MutationObserver(() => { clearTimeout(fitting); fitting = setTimeout(fitAll, 400); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  /* ---------- a sideways swipe on a trackpad moves a slider (the user, 12-17: "I use a trackpad") ----------
     The team's sliders (Swiper) only follow a drag; a two-finger sideways swipe now turns them one step, once per swipe. */
  const sideways = (el, go) => {
    let sum = 0, seen = -Infinity, turned = false; // the rule of src/swipe.js: a pause ends a swipe, one step each
    el.addEventListener("wheel", (e) => {
      const across = Math.abs(e.deltaX) > Math.abs(e.deltaY), now = performance.now();
      if (across) e.preventDefault(); // not the browser's back / forward
      if (now - seen > 200) { sum = 0; turned = false; }
      seen = now;
      if (turned || !across) return; // the rest of the same swipe, or up and down
      sum += e.deltaX;
      if (Math.abs(sum) > 40) { turned = true; go(sum > 0 ? 1 : -1); }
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

  /* ---------- the quantity: the number slides in from the side it was changed from ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".os26-pdp quantity-input button");
    const n = b?.closest("quantity-input").querySelector("input");
    if (!n || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const was = n.value;
    requestAnimationFrame(() => {
      if (n.value === was) return; // already at the least or the most
      n.animate([{ transform: `translateY(${b.name === "plus" ? 10 : -10}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 220, easing: "cubic-bezier(.2, .8, .2, 1)" });
    });
  }, true);

  /* ---------- the stars under the title lead to the owners' reviews (src/components/PdpReviews.jsx) ----------
     The review app's own list is hidden on the page while that block is there (html.os26-revs-on, pdp.css). */
  document.addEventListener("click", (e) => {
    if (!document.documentElement.classList.contains("os26-revs-on") || !e.target.closest('.os26-pdp [id*="judge_me_reviews"]')) return;
    e.preventDefault();
    e.stopPropagation();
    document.getElementById("os26-revs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, true);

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

  /* ---------- test videos and owner stories: one block, two tabs (the page plan, 12-17) ---------- */
  const reels = [...document.querySelectorAll('#MainContent > .shopify-section[id*="__slide_introduction_imgs_"]')].filter(seen);
  if (reels.length === 2 && reels[0].nextElementSibling === reels[1]) {
    const bar = document.createElement("div");
    bar.className = "os26-reel-tabs";
    bar.setAttribute("role", "tablist");
    const names = ["Tests & reviews", reels[1].querySelector("#How-to") ? "Setup & how-to" : "Owner stories"];
    const pick = (n, byTab) => {
      // the tabs stand inside the block they switch, under its heading and on its colour (the user, 12-20), and stay
      // where they are on the screen when the other block's heading is longer or shorter
      const was = byTab && bar.getBoundingClientRect().top;
      const held = bar.contains(document.activeElement) ? document.activeElement : null;
      reels.forEach((s, i) => s.classList.toggle("os26-reel-off", i !== n));
      const head = reels[n].querySelector(".Slide-introduction--heading-wrapper");
      if (head) head.after(bar); else reels[n].prepend(bar);
      held?.focus({ preventScroll: true });
      if (byTab) window.scrollBy({ top: bar.getBoundingClientRect().top - was, behavior: "instant" });
      [...bar.children].forEach((b, i) => b.setAttribute("aria-selected", String(i === n)));
      reels[n].querySelectorAll(".swiper, .swiper-container").forEach((s) => s.swiper?.update());
    };
    names.forEach((label, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.textContent = label;
      b.addEventListener("click", () => pick(i, true));
      bar.append(b);
    });
    pick(0);
    // a link to the owner stories (#Owner-stories) opens their tab
    const toStories = () => { if (location.hash === "#Owner-stories") { pick(1); reels[1].scrollIntoView({ block: "start" }); } };
    document.addEventListener("click", (e) => { if (e.target.closest('a[href="#Reviews"], [data-target="Reviews"]')) pick(0); }, true);
    window.addEventListener("hashchange", toStories);
    toStories();
  }
  // the spec groups start closed on these pages: the buy box shows the key figures, a tap opens a group
  if (document.getElementById("More-features")) {
    for (const d of document.querySelectorAll('.shopify-section[id*="__product_specs_accordion_"] details')) {
      d.open = false;
      // a closed group shows its first figure, and the second when both are short: no brackets with the metric one
      const title = d.querySelector(".spec-group-title");
      if (!title || d.querySelector(".os26-spec-peek")) continue;
      const peek = document.createElement("span");
      peek.className = "os26-spec-peek";
      const told = [...d.querySelectorAll(".spec-value")].map((v) => (v.querySelector(".spec-value-main") || v).textContent.trim().split("\n")[0].trim().replace(/\s*\([^)]*mm\)/, ""));
      for (const v of told.slice(0, /^Up to [\d,]+ mm\/s$/.test(told[0] || "") || told[1] === "4G" ? 2 : 1)) { const s = document.createElement("span"); s.textContent = v; peek.append(s); }
      title.after(peek);
    }
  }

  /* ---------- the big picture: arrows and a count, as in the design draft (desktop; phones swipe) ---------- */
  const gallery = $("media-gallery");
  const shown = (li) => li.style.display !== "none"; // put away by spin.js (the other version's); not the computed value: on a desktop the theme itself hides all but the picture in view
  const thumbs = gallery ? [...gallery.querySelectorAll(".thumbnail-list__item button.thumbnail")] : [];
  const viewer = gallery && $("slider-component[id^='GalleryViewer']", gallery);
  if (viewer && thumbs.length > 1) {
    const rail = thumbs[0].closest("ul");
    const on = () => thumbs.filter((b) => shown(b.parentElement)); // a machine in two versions hides the other one's pictures (spin.js)
    const at = () => Math.max(0, on().findIndex((b) => b.hasAttribute("aria-current")));
    const pad = (n) => String(n).padStart(2, "0");
    const count = document.createElement("span");
    count.className = "os26-media-count";
    const paint = () => { for (const x of [count, ...viewer.querySelectorAll(".os26-media-arrow")]) x.hidden = on().length < 2; count.textContent = `${pad(at() + 1)} / ${pad(on().length)}`; };
    const step = (d) => {
      const list = on(), b = list[(at() + d + list.length) % list.length];
      if (!b) return;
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
    new MutationObserver(paint).observe(gallery, { attributes: true, attributeFilter: ["data-os26-version"] });
    paint();
  }

  /* ---------- a tap on the big picture shows it full screen (the user, 12-17): arrows, swipe, a tap to look closer ---------- */
  // asked anew each time: picking another option makes the theme put in a picture that was not there at the start
  const shots = () => (gallery ? [...gallery.querySelectorAll(".product__media-list .product__media-item")].filter((li) => li.querySelector("img")) : []);
  if (shots().length) {
    const full = (li) => {
      const img = li.querySelector("img");
      const best = (img.getAttribute("srcset") || "").split(",").map((s) => s.trim().split(/\s+/)).filter((x) => x[1]).sort((a, b) => parseInt(b[1]) - parseInt(a[1]))[0];
      return { src: best ? best[0] : img.currentSrc || img.src, alt: img.alt || "" };
    };
    const box = document.createElement("dialog");
    box.className = "os26-lightbox";
    box.setAttribute("aria-label", "Pictures");
    box.innerHTML = '<span class="os26-lb-count"></span><button type="button" class="os26-lb-x" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'
      + '<div class="os26-lb-stage"><img alt="" draggable="false"></div>'
      + '<button type="button" class="os26-lb-arrow os26-lb-prev" aria-label="Previous picture"><svg viewBox="0 0 256 256" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z"/></svg></button>'
      + '<button type="button" class="os26-lb-arrow os26-lb-next" aria-label="Next picture"><svg viewBox="0 0 256 256" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z"/></svg></button>';
    document.body.append(box);
    const stage = $(".os26-lb-stage", box);
    const pic = $("img", box);
    let at = 0, set = []; // the pictures it goes through: the machine's, or those of an open popup
    const pad = (n) => String(n).padStart(2, "0");
    const show = (i) => {
      at = (i + set.length) % set.length;
      const { src, alt } = full(set[at]);
      stage.classList.remove("os26-lb-zoomed");
      pic.style.transformOrigin = "";
      pic.removeAttribute("src"); // on a weak line the last picture would stay up as if the arrow had done nothing: the waiting block (waiting.js) shows instead
      pic.src = src;
      pic.alt = alt;
      $(".os26-lb-count", box).textContent = `${pad(at + 1)} / ${pad(set.length)}`;
      // the next and previous pictures load while this one is looked at
      for (const d of [1, -1]) new Image().src = full(set[(at + d + set.length) % set.length]).src;
    };
    const step = (d) => show(at + d);
    $(".os26-lb-prev", box).addEventListener("click", () => step(-1));
    $(".os26-lb-next", box).addEventListener("click", () => step(1));
    $(".os26-lb-x", box).addEventListener("click", () => box.close());
    box.addEventListener("click", (e) => { if (e.target === box || e.target === stage) box.close(); });
    box.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
    sideways(box, (d) => !stage.classList.contains("os26-lb-zoomed") && step(d));
    box.addEventListener("close", () => { if (!sheet.open) document.documentElement.classList.remove("os26-sheet-open"); }); // a popup may be under it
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
    const openAt = (i, list) => {
      if (box.open) return;
      set = list;
      box.classList.toggle("os26-lb-one", set.length < 2);
      show(i);
      box.showModal();
      document.documentElement.classList.add("os26-sheet-open");
    };
    // a feature popup's pictures
    const large = (e) => {
      const spot = e.target.closest?.(".os26-group:not(.os26-group--one) .os26-group-pic");
      if (!spot || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      const list = [...body.querySelectorAll(".os26-group-pic")];
      openAt(list.indexOf(spot), list);
    };
    body.addEventListener("click", large);
    body.addEventListener("keydown", large);
    // the big picture on the page: a click (not the end of a swipe through the pictures) opens it
    let downX = 0;
    gallery.addEventListener("pointerdown", (e) => { downX = e.clientX; }, { passive: true });
    gallery.addEventListener("click", (e) => {
      const li = e.target.closest(".product__media-list .product__media-item");
      if (!li || e.target.closest("button, a, video, deferred-media, .os26-media-arrow") || Math.abs(e.clientX - downX) > 8) return;
      const list = shots().filter(shown), i = list.indexOf(li);
      if (i < 0) return;
      e.preventDefault();
      e.stopPropagation();
      openAt(i, list);
    }, true);
    const dress = () => {
      for (const li of shots()) {
        if (li.classList.contains("os26-zoom-in")) continue;
        li.classList.add("os26-zoom-in");
        (li.querySelector(".product-media-container") || li).insertAdjacentHTML("beforeend", LENS);
      }
    };
    dress();
    new MutationObserver(dress).observe(gallery, { childList: true, subtree: true });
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

  /* ---------- what a pre-order means, before it is paid ----------
     From the store's own policy (/policies/shipping-policy, "Pre-order & Backorder"): charged in full at the purchase, no
     cancelling, but a full refund when the ship window is missed. Shown while the chosen option is on pre-order. */
  {
    const form = document.querySelector(".os26-pdp product-form");
    const note = document.createElement("p");
    note.className = "os26-pre-terms";
    note.hidden = true;
    note.innerHTML = '<span>Paid in full today. A pre-order can\'t be canceled, but if we miss the ship window you can cancel for a full refund.</span> <a href="/policies/shipping-policy#pre-order-backorder" target="_blank" rel="noopener">Pre-order policy</a>';
    const show = () => { const id = form?.querySelector('[name="id"]')?.value; note.hidden = !(id && window.OneLaserPreorderNote?.(id)); };
    if (form) {
      form.append(note);
      show();
      document.addEventListener("change", () => setTimeout(show, 80));
    }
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
    const real = () => [$("#spb__pre-order-button", box), $('button[name="add"]', box), $(".os26-soon-button", box)].find(seen);
    const refresh = () => {
      if (buy.classList.contains("os26-busy")) return; // "Adding…" is on it (cartux.js)
      const now = box.querySelector('[id^="price-"] .price--on-sale .price-item--last') || box.querySelector('[id^="price-"] .price__regular .price-item');
      if (now) price.textContent = now.textContent.trim();
      const picked = chosen()[0];
      name.textContent = picked || bar.dataset.name;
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
    const under = window.Shopify?.theme && window.Shopify.theme.role !== "main" ? 68 : 0; // a draft's own bar lies there (preview.js)
    const place = () => {
      const b = real();
      const r = b && b.getBoundingClientRect();
      bar.classList.toggle("on", !!r && (r.bottom < 60 || r.top > window.innerHeight - 20 - under));
    };
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    const settle = () => { refresh(); place(); };
    settle();
    for (const ms of [600, 1500, 3500]) setTimeout(settle, ms); // the preorder app draws its button late
  }

  // an old link to the reviews ("#judgeme_product_reviews") leads to the block that shows them now
  const toReviews = () => { if (location.hash === "#judgeme_product_reviews" && document.documentElement.classList.contains("os26-revs-on")) document.getElementById("os26-revs")?.scrollIntoView({ block: "start" }); };
  window.addEventListener("hashchange", toReviews);
  window.addEventListener("onelaser:reviews-on", toReviews); // that block has just taken the old list's place (src/shopify/entry.jsx)
  afterLoad(toReviews);

  // a link to a card's part ("#Speed & Motion") opens it on arrival: last, once everything a popup uses is there
  hashCard(location.hash);
})();
