/* The few lines that stand in the page itself (snippets/os26-script.liquid, written by scripts/shopify-theme.mjs), for what somebody
   does before the page script is there: seconds on a slow line. Plain code, no imports. Checked by scripts/check-early.mjs.
   - "Add to cart" on a drawn card (snippets/os26-add.liquid) shows at once that it was heard. The page script then does it as if tapped
     just now (entry.jsx, earlyAdd). When that takes over 9 s, the link leads to the product's page, where the store's own form works.
   - Any other button of ours that is only drawn yet (Filter, Find my machine, the phone's menu) looks pressed and is pressed again once it
     works (entry.jsx, replay). "Reset" clears the ticks at once.
   - A choice with a name (data-os26-tap: the laser settings' machines, lasers and materials) is kept in the order of the taps, all of
     them: the page works out what they come to when it starts (laserSettings.js, tapped).
   - A popup asked for early opens when its listener is there (entry.jsx, Popups).
   - "Largest piece" and "Fits my machine" take one answer: the last tick counts, so that is the one carried over (carry.js). */
(function (w, d) {
  var ready = function () { return d.documentElement.classList.contains("os26-on"); };
  var drawn = function (el) { return el.closest && el.closest("#os26-header:not([data-os26-live]),#os26-page:not([data-os26-live]),#os26-footer:not([data-os26-live])"); }; // entry.jsx, mount
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-os26-want]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    if (w.__os26Want) return;
    w.__os26Want = { handle: a.getAttribute("data-os26-want"), href: a.href, at: Date.now() };
    a.setAttribute("aria-busy", "true");
    var pic = a.querySelector("svg");
    if (pic) pic.outerHTML = '<i class="os26-ring" aria-hidden="true"></i>';
    setTimeout(function () { if (w.__os26Want && a.isConnected) { w.__os26Want = null; w.location.assign(a.href); } }, 9000);
  });
  d.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button"), root = b && drawn(b);
    if (!root || b.type === "submit" || b.hasAttribute("onclick") || b.closest("[data-os26-keep]")) return;
    if (b.hasAttribute("data-os26-reset")) { root.querySelectorAll('input[name^="os26-"]').forEach(function (x) { x.checked = false; }); return; }
    var name = b.getAttribute("data-os26-tap"), press = function () { b.setAttribute("aria-busy", "true"); b.style.opacity = ".55"; };
    var letGo = function () { b.removeAttribute("aria-busy"); b.style.opacity = ""; };
    if (name) { (w.__os26Picks = w.__os26Picks || []).push({ name: name, at: Date.now() }); press(); setTimeout(letGo, 12000); return; }
    var same = [].filter.call(root.querySelectorAll("button"), function (x) { return x.className === b.className; });
    var tap = w.__os26Tap = { root: root.id, look: b.className, n: same.indexOf(b), at: Date.now() };
    press();
    setTimeout(function () { letGo(); if (w.__os26Tap === tap) w.__os26Tap = null; }, 12000);
  });
  d.addEventListener("change", function (e) {
    var one = e.target;
    if (!drawn(one) || !one.checked || !/^os26-(size|fit)$/.test(one.name)) return;
    d.querySelectorAll('input[name="' + one.name + '"]').forEach(function (x) { if (x !== one) x.checked = false; });
  });
  var hold = function (e) { if (!ready()) w.__os26Ask = e.type === "onelaser:popup" ? e.detail : { kind: "finder" }; };
  w.addEventListener("onelaser:popup", hold);
  w.addEventListener("onelaser:finder-open", hold);
})(window, document);
