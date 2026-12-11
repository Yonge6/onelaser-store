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

/** A product page's own words in one language ("xrf-gen2", "zh"): English text → translation, from
    src/locales/pages/<page>/<code>.json (assets/os26-pagetext-<page>-<code>.js). Rejects when it cannot be fetched. */
export const loadPageDict = (page, code) => new Promise((resolve, reject) => {
  const id = `${page}:${code}`;
  const have = () => (typeof window !== "undefined" && window.__OS26_PAGETEXT__?.[id]) || null;
  if (have()) { resolve(have()); return; }
  const src = shopData().files?.[`os26-pagetext-${page}-${code}.js`];
  if (!src) { reject(new Error(`no page text for ${id}`)); return; }
  const s = document.createElement("script");
  s.src = src;
  s.onload = () => (have() ? resolve(have()) : reject(new Error(`empty page text for ${id}`)));
  s.onerror = () => reject(new Error(`page text for ${id} did not load`));
  document.head.append(s);
});
