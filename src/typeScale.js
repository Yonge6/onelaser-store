/* The type scale of the store (docs/ui-spec.md): the sizes the home page is built on, and nothing in between.
   Shared by the stylesheet check (scripts/check-type-scale.mjs) and the old theme's pages (src/shopify/oldtype.js). */
export const SIZES = { 12: 16, 14: 20, 16: 24, 18: 26, 20: 28, 24: 32, 32: 40, 40: 48, 48: 56 }; // size → line height (px)
export const WEIGHTS = [400, 500, 600, 700];
export const FONT = '"Poppins", Roboto, system-ui, "Segoe UI", sans-serif';
/** The step of the scale a size belongs to. Halfway, text goes up (13 → 14, 15 → 16, 19 → 20: easier to read) and
    headings go down (22 → 20, 28 → 24, 36 → 32, 44 → 40: a bigger heading may no longer fit its column). */
export const nearest = (px) => {
  if (px <= 12) return 12;
  if (px >= 48) return 48;
  const steps = Object.keys(SIZES).map(Number);
  const up = px < 20;
  return steps.reduce((best, s) => {
    const d = Math.abs(s - px), b = Math.abs(best - px);
    return d < b || (d === b && (up ? s > best : s < best)) ? s : best;
  }, steps[0]);
};
/** The nearest of the four weights (450 → 500, 650 → 700; halfway goes up, bolder reads as meant). */
export const weight = (w) => WEIGHTS.reduce((best, s) => (Math.abs(s - w) < Math.abs(best - w) || (Math.abs(s - w) === Math.abs(best - w) && s > best) ? s : best), WEIGHTS[0]);
