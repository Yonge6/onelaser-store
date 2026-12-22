/* A two-finger sideways swipe on a trackpad: many small wheel events that turn one step. Used by the pictures' full screen
   (src/components/Lightbox.jsx); src/shopify/pdp.js, a plain script that cannot import, has the same rule for its sliders.
   A pause ends a swipe, so what is left of one never counts towards the next. Every event counts, the 1 px ones and the
   slanted ones too: leaving them out made a gentle swipe do nothing and a slow middle look like a pause (gpt-review 12-22).
   Both are tried in scripts/check-buy-pages.mjs. */
const PAUSE = 200; // ms without an event: the next one starts a new swipe
const FAR = 40; // px that make a swipe
/** Give it each wheel event's deltaX, deltaY and time; it answers 1 or -1 once per swipe, otherwise 0. */
export function sideSwipe() {
  let sum = 0, seen = -Infinity, turned = false;
  return (dx, dy, now) => {
    if (now - seen > PAUSE) { sum = 0; turned = false; }
    seen = now;
    if (turned || Math.abs(dx) <= Math.abs(dy)) return 0; // the rest of the same swipe, or up and down
    sum += dx;
    if (Math.abs(sum) <= FAR) return 0;
    turned = true;
    return sum > 0 ? 1 : -1;
  };
}
