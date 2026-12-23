/* The few lines that stand in the page itself (snippets/os26-script.liquid, written by scripts/shopify-theme.mjs), for what somebody
   does before the page script is there: seconds on a slow line. Plain code, no imports. Checked by scripts/check-early.mjs.
   - "Add to cart" on a drawn card (snippets/os26-add.liquid) shows at once that it was heard. The page script then does it as if tapped
     just now (entry.jsx, earlyAdd). When that takes over 9 s, the link leads to the product's page, where the store's own form works.
   - A popup asked for early opens when its listener is there (entry.jsx, Popups).
   - "Largest piece" and "Fits my machine" take one answer: the last tick counts, so that is the one carried over (carry.js). */
(function (w, d) {
  var ready = function () { return d.documentElement.classList.contains("os26-on"); };
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-os26-want]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    if (w.__os26Want) return;
    w.__os26Want = { handle: a.getAttribute("data-os26-want"), at: Date.now() };
    a.setAttribute("aria-busy", "true");
    var pic = a.querySelector("svg");
    if (pic) pic.outerHTML = '<i class="os26-ring" aria-hidden="true"></i>';
    setTimeout(function () { if (w.__os26Want && a.isConnected) { w.__os26Want = null; w.location.assign(a.href); } }, 9000);
  });
  d.addEventListener("change", function (e) {
    var one = e.target;
    if (ready() || !one.checked || !/^os26-(size|fit)$/.test(one.name)) return;
    d.querySelectorAll('input[name="' + one.name + '"]').forEach(function (x) { if (x !== one) x.checked = false; });
  });
  var hold = function (e) { if (!ready()) w.__os26Ask = e.type === "onelaser:popup" ? e.detail : { kind: "finder" }; };
  w.addEventListener("onelaser:popup", hold);
  w.addEventListener("onelaser:finder-open", hold);
})(window, document);
