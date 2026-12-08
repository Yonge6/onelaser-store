/* Languages inside the 1laser.com theme. The page script carries English only; every other language is a file of its
   own (assets/os26-locale-<code>.js, written by scripts/shopify-theme.mjs), fetched when that language is first needed.
   The store itself is English: product names, prices and the store's other pages stay as the store has them. */
import { shopData } from "./shop.js";

const got = () => (typeof window !== "undefined" && window.__OS26_LOCALE__) || {};
/** The dictionary of a language (English text → translation). Rejects when it cannot be fetched; the page then stays as it is. */
export const loadDict = (code) => new Promise((resolve, reject) => {
  if (got()[code]) { resolve(got()[code]); return; }
  const src = shopData().files?.[`os26-locale-${code}.js`];
  if (!src) { reject(new Error(`no dictionary for ${code}`)); return; }
  const s = document.createElement("script");
  s.src = src;
  s.onload = () => (got()[code] ? resolve(got()[code]) : reject(new Error(`empty dictionary for ${code}`)));
  s.onerror = () => reject(new Error(`dictionary for ${code} did not load`));
  document.head.append(s);
});
