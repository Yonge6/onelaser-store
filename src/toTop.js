/* When "Back to top" shows (components/Chrome.jsx). On a phone it comes only on the way back up: reading down, it lay over prices and
   Add buttons (the user, 12-23). The way counts from where the page last turned by more than a few pixels, not from the last scroll
   event: a slow finger moves 4 px an event (gpt-review 12-23). Kept by scripts/check-hover-play.mjs. */
const FAR = 700, TURN = 6;
/** Call it on every scroll: true shows the button, false hides it, null leaves it. */
export function toTopRule(start = 0) {
  let last = start;
  return (y, phone) => {
    if (y <= FAR || !phone) { last = y; return y > FAR; }
    if (Math.abs(y - last) <= TURN) return null;
    const up = y < last;
    last = y;
    return up;
  };
}
