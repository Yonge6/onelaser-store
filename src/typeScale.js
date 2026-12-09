/* The type scale of the store (docs/ui-spec.md): the sizes the home page is built on, and nothing in between.
   Shared by the stylesheet check (scripts/check-type-scale.mjs) and the old theme's pages (src/shopify/oldtype.js). */
export const SIZES = { 12: 16, 14: 20, 16: 24, 18: 26, 20: 28, 24: 32, 32: 40, 40: 48, 48: 56 }; // size → line height (px)
export const WEIGHTS = [400, 500, 600, 700];
export const FONT = '"Poppins", Roboto, system-ui, "Segoe UI", sans-serif';
/** The step of the scale a size belongs to: halfway goes up (13 → 14, 15 → 16, 19 → 20…), easier to read. */
export const nearest = (px) => {
  if (px <= 12) return 12;
  if (px >= 44) return 48;
  const steps = Object.keys(SIZES).map(Number);
  return steps.reduce((best, s) => (Math.abs(s - px) < Math.abs(best - px) || (Math.abs(s - px) === Math.abs(best - px) && s > best) ? s : best), steps[0]);
};
export const weight = (w) => (w <= 400 ? 400 : w >= 700 ? 700 : w);
