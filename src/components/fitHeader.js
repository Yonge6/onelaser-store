/* The header's words differ in length by language ("Kostenloses Gespräch buchen" is twice "Book a free call") and a
   campaign adds a menu item, so no screen-width rule can know when the bar stops fitting. fitHeader() measures
   instead: it tightens the bar one step at a time until its last button is inside it. styles.css gives every step its
   look (.site-header-bar[data-fit="N"]); scripts/check-header-fit.mjs keeps the two in step.

   Steps, each on top of the one before:
     1  menu words, logo and buttons move a little closer (every word stays)
     2  "Book a free call" becomes its icon
     3  "Find my machine" becomes its icon
     4  everything as close as it goes, and the bar's side margins shrink
     5  the menu words go into the menu button (the phone drawer), so account, cart and language always stay in reach */
export const STEPS = 5;

/** True when everything in the bar is inside it. */
export const inside = (bar) => {
  const actions = bar.querySelector(".site-actions");
  if (!actions) return true;
  const edge = bar.getBoundingClientRect().right - (parseFloat(getComputedStyle(bar).paddingRight) || 0);
  return actions.getBoundingClientRect().right <= edge + 0.5;
};

/** Tightens the bar to the first step that fits and returns that step (0 = nothing changed). */
export function fitHeader(bar, fits = inside) {
  for (let step = 0; step <= STEPS; step++) {
    if (step) bar.setAttribute("data-fit", String(step)); else bar.removeAttribute("data-fit");
    if (step === STEPS || fits(bar)) return step;
  }
  return STEPS;
}
