/* Bars that store apps pin to the bottom of the screen (the product page's sticky "Add to cart" of the upsell app) cover
   our floating buttons there: the assistant pill, its suggestion bubble, back-to-top. While such a bar shows, its
   visible height is kept in --os26-dock on <html>, and those buttons move up by that much (src/styles.css, "--os26-dock").
   The bar comes and goes as the page scrolls (it hides while the page's own buy button is in view), so it is measured
   again on every scroll, on resize, and whenever it changes size. */
const BARS = [".ewck-s-atc-w"]; // add the class of any other app bar pinned to the bottom

function covered() {
  const vh = window.innerHeight;
  let most = 0;
  for (const el of document.querySelectorAll(BARS.join(","))) {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    if (!r.height || s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) continue;
    if (r.bottom < vh - 24 || r.top >= vh) continue; // not at the bottom edge (the upsell bar floats 6px above it), or off screen
    most = Math.max(most, Math.round(vh - Math.max(r.top, 0)));
  }
  return Math.max(0, most);
}

export function liftOverAppBars() {
  const root = document.documentElement;
  let raf = 0, last = -1, settle = 0;
  const watched = new WeakSet();
  const ro = "ResizeObserver" in window ? new ResizeObserver(() => check()) : null;
  function measure() {
    raf = 0;
    if (ro) for (const el of document.querySelectorAll(BARS.join(","))) if (!watched.has(el)) { watched.add(el); ro.observe(el); }
    const h = covered();
    if (h !== last) { last = h; root.style.setProperty("--os26-dock", `${h}px`); }
  }
  function check() {
    if (!raf) raf = requestAnimationFrame(measure);
    clearTimeout(settle);
    settle = setTimeout(measure, 450); // once the bar's own slide in or out has finished
  }
  window.addEventListener("scroll", check, { passive: true });
  window.addEventListener("resize", check);
  /* The app adds its bar some time after the page loads. */
  let n = 0;
  const look = setInterval(() => { check(); if (++n >= 20) clearInterval(look); }, 500);
  check();
}
