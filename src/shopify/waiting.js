/* A picture that is still on its way shows as a block of colour with a light passing over it (waiting.css), then fades in (the user,
   12-23: "弱网预加载的时候先出色块", "色块也需要加载的动效"). Stands in <head> of every page (snippets/os26-waiting.liquid, written by
   scripts/shopify-theme.mjs), so it works before any other script and for whatever is drawn later. Plain code, no imports.
   data-os26-wait on an <img> or a <video poster>: "" on its way, "on" near the screen (only these move), "on dark" on a dark ground,
   "no" (or "no dark") when it could not be had: the block stays, still, instead of the browser's broken picture. Without this script nothing is marked,
   so a block can never stay behind a picture that is there. Checked by scripts/check-waiting.mjs. */
(function (w, d) {
  if (!w.MutationObserver || !w.IntersectionObserver) return;
  var KEY = "data-os26-wait", OURS = "#MainContent,#os26-page,#os26-header,#os26-footer,#os26-assistant,#os26-layer,cart-drawer,#os26-compare,.os26-bar,dialog.os26-sheet,dialog.os26-lightbox,dialog.lb";
  // other apps' parts stand among ours (offers, reviews): theirs is left alone, but not the rows we add to their list (swap.js)
  var APPS = '.shopify-app-block,[class*="selleasy"],[class*="lb-upsell"],[class*="jdgm"],#judgeme_product_reviews', ADDED = ".os26-pick";
  var since = new WeakMap(), watched = new WeakSet(); // not read from the mark: a copy of a picture (pdp.js puts copies in its popups) brings the mark along
  var state = function (el, v) { if (v === null) el.removeAttribute(KEY); else if (el.getAttribute(KEY) !== v) el.setAttribute(KEY, v); };
  var light = function (el) { var c = (w.getComputedStyle(el).color.match(/[\d.]+/g) || []).map(Number); return c.length > 2 && c[0] + c[1] + c[2] > 540; };
  // light words around a picture, or laid over it (beside it in the code), mean a dark ground: a light block there would swallow them
  var over = function (el, wide) {
    for (var x = el.nextElementSibling, i = 0; x && i < 3; x = x.nextElementSibling, i++)
      if (x.tagName !== "BUTTON" && x.textContent.trim() && x.offsetWidth > wide * 0.4 && w.getComputedStyle(x).position === "absolute" && light(x)) return true;
    return false;
  };
  var ground = function (el) { var up = el.parentElement; return up && (light(up) || over(el, el.offsetWidth) || over(up, el.offsetWidth)) ? " dark" : ""; };
  var ours = function (el) {
    var from = el.tagName === "VIDEO" ? el.poster : el.currentSrc || el.src;
    var home = el.closest(OURS), app = el.closest(APPS);
    return home && (!app || !home.contains(app) || el.closest(ADDED)) && !el.closest('[class*="os26-spin"]') && !/\.svg(\?|$)|^data:/.test(from || ""); // the turning machine has its own way of waiting (spin.css)
  };
  var drop = function (el) { near.unobserve(el); watched.delete(el); since.delete(el); };
  var near = new w.IntersectionObserver(function (list) {
    list.forEach(function (x) {
      var el = x.target, v = el.getAttribute(KEY);
      if (v === null || /^no/.test(v) || !el.isConnected) { drop(el); return; } // moved elsewhere: start() has it again there
      if (!x.isIntersecting) { since.delete(el); state(el, ""); return; }
      if (v === "" && w.getComputedStyle(el).animationName !== "none") { drop(el); state(el, null); return; } // it has a movement of its own (the finder's scenes)
      if (!since.has(el)) since.set(el, Date.now());
      state(el, "on" + ground(el));
    });
  }, { rootMargin: "200px" });
  var start = function (el) { if (watched.has(el)) return; state(el, ""); watched.add(el); near.observe(el); };
  var end = function (el, failed) {
    var was = el.getAttribute(KEY), at = since.get(el);
    drop(el);
    if (was === null) return;
    state(el, failed ? "no" + ground(el) : null);
    // seen as a block long enough: the picture comes in softly. One that is hidden, or moves by itself, is left alone.
    if (failed || !at || Date.now() - at < 150 || !el.animate || w.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var s = w.getComputedStyle(el);
    if (s.opacity === "1" && s.animationName === "none") el.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
  };
  var none = function (el) { if (watched.has(el) || el.hasAttribute(KEY)) { drop(el); state(el, null); } };
  var fail = function (el) { state(el, ""); end(el, true); };
  var look = function (el) {
    if (!ours(el)) { none(el); return; }
    if (el.tagName === "VIDEO") {
      if (!el.poster || el.readyState > 1) { el.__os26Poster = ""; end(el); return; }
      if (el.__os26Poster === el.poster && watched.has(el)) return;
      var pic = new w.Image(), from = el.__os26Poster = el.poster;
      pic.onload = pic.onerror = function (e) { if (el.__os26Poster === from) end(el, e.type === "error"); };
      pic.src = from; // the same address the video asks for: one request
      if (!pic.complete) start(el); else end(el);
    } else if (!el.complete) start(el);
    else if (el.naturalWidth) end(el);
    else if (el.getAttribute("src") || el.getAttribute("srcset")) fail(el); // it failed before it was put into the page
    else none(el); // its address was taken away: there is nothing to wait for
  };
  d.addEventListener("load", function (e) { if (e.target.tagName === "IMG") end(e.target); }, true);
  d.addEventListener("loadeddata", function (e) { if (e.target.tagName === "VIDEO") end(e.target); }, true);
  d.addEventListener("error", function (e) { var el = e.target; if (el.tagName === "IMG" && ours(el)) fail(el); }, true);
  var each = function (el, f) { if (el.nodeType !== 1) return; if (/^(IMG|VIDEO)$/.test(el.tagName)) f(el); else if (el.firstElementChild) el.querySelectorAll("img,video").forEach(f); };
  var all = function (el) { each(el, look); };
  var gone = function (el) { each(el, function (x) { if (!x.isConnected) { x.__os26Poster = ""; none(x); } }); }; // off the page (a list that was filtered): not watched on
  new w.MutationObserver(function (list) {
    list.forEach(function (m) {
      if (m.type !== "attributes") { m.removedNodes.forEach(gone); m.addedNodes.forEach(all); }
      else if (m.target.tagName === "SOURCE") { var up = m.target.parentElement; if (up && up.tagName === "PICTURE") all(up); }
      else all(m.target);
    });
  }).observe(d.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "srcset", "poster"] });
  all(d.documentElement);
})(window, document);
