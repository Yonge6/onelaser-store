import { useSyncExternalStore } from "react";
import es from "./locales/es.js";
import fr from "./locales/fr.js";
import de from "./locales/de.js";
import zh from "./locales/zh.js";
import ja from "./locales/ja.js";
import { loadDict } from "./shopify/lang.js";

/* Interface language. English strings are the keys; a missing entry falls back to English.
   Product names, descriptions, specs and the long product stories come from 1laser.com in English and are not translated here.
   The selector follows insta360.com's "Choose Your Country or Region" dialog. */
export const LANGS = [
  { code: "en", region: "United States", label: "English" },
  { code: "es", region: "España", label: "Español" },
  { code: "fr", region: "France", label: "Français" },
  { code: "de", region: "Deutschland", label: "Deutsch" },
  { code: "zh", region: "中国大陆", label: "简体中文" },
  { code: "ja", region: "日本", label: "日本語" },
];
const DICT = { es, fr, de, zh, ja };
const KEY = "onelaser-store-lang-v1";
const listeners = new Set();
const read = () => {
  try {
    const v = localStorage.getItem(KEY);
    return LANGS.some((l) => l.code === v) ? v : "en";
  } catch {
    return "en";
  }
};
/* Inside the 1laser.com theme the dictionaries are not part of the page script (the imports above are empty there):
   each language is fetched when it is first needed (shopify/lang.js). The page starts in English and langReady()
   switches to the visitor's saved language as soon as its dictionary is there. */
const THEME = typeof __OS26_SHOP__ !== "undefined";
const have = (code) => code === "en" || Object.keys(DICT[code] || {}).length > 0;
const tag = (code) => (code === "zh" ? "zh-CN" : code);
let lang = THEME ? "en" : read();
if (typeof document !== "undefined" && !THEME) document.documentElement.lang = tag(lang);
/** Theme only: switches to the visitor's saved language once its dictionary has arrived (if it cannot be fetched, English stays).
    The page is taken over in English first, so it works at once however long the dictionary takes. One fetch, shared:
    a message the page shows by itself on arrival (cart.js) waits for it, so it is not said in English. */
let switching = null;
export const langReady = () => switching || (switching = (() => {
  const code = read();
  if (!THEME || code === "en") return Promise.resolve();
  return loadDict(code).then((d) => { DICT[code] = d; lang = code; document.documentElement.lang = tag(code); listeners.forEach((fn) => fn()); }, () => {});
})());

export const getLang = () => lang;
export function setLang(code) {
  if (!LANGS.some((l) => l.code === code) || code === lang) return;
  if (!have(code)) { loadDict(code).then((d) => { DICT[code] = d; setLang(code); }, () => {}); return; } // theme: fetch it first
  lang = code;
  try { localStorage.setItem(KEY, code); } catch { /* private mode: keep it for this visit only */ }
  document.documentElement.lang = tag(code);
  listeners.forEach((fn) => fn());
}
/** Calls fn after every change of language (the old theme's pages translate their own text: shopify/pagetext.js). */
export const onLang = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const useLang = () => useSyncExternalStore((fn) => (listeners.add(fn), () => listeners.delete(fn)), getLang);
/** "1,200 mm/s" reads as 1.2 in German, Spanish and French, and "1.200" beside "0.07 mm" is no clearer: figures are written
    2000 and 30 000 there (a space that does not break). Prices keep the store's own way of writing ($8,399; 3.500 $). */
const SIGN = "(?:[A-Z]{1,3})?\\p{Sc}";
/** The currency codes our prices can carry. */
export const CODE = "(?:(?:US|CA|AU|NZ|SG|HK)D|EUR|GBP|JPY|CNY|CHF|MXN|INR|BRL|SEK|NOK|DKK|PLN)";
/** Every currency code there is (ISO 4217): other three capitals ("XRF 1,200 mm/s") are no currency, whatever space follows. */
export const ISO = `(?:${CODE}|AED|AFN|ALL|AMD|ANG|AOA|ARS|AWG|AZN|BAM|BBD|BDT|BGN|BHD|BIF|BMD|BND|BOB|BSD|BTN|BWP|BYN|BZD|CDF|CLP|COP|CRC|CUP|CVE|CZK|DJF|DOP|DZD|EGP|ERN|ETB|FJD|FKP|GEL|GHS|GIP|GMD|GNF|GTQ|GYD|HNL|HTG|HUF|IDR|ILS|IQD|IRR|ISK|JMD|JOD|KES|KGS|KHR|KMF|KPW|KRW|KWD|KYD|KZT|LAK|LBP|LKR|LRD|LSL|LYD|MAD|MDL|MGA|MKD|MMK|MNT|MOP|MRU|MUR|MVR|MWK|MYR|MZN|NAD|NGN|NIO|NPR|OMR|PAB|PEN|PGK|PHP|PKR|PYG|QAR|RON|RSD|RUB|RWF|SAR|SBD|SCR|SDG|SHP|SLE|SOS|SRD|SSP|STN|SVC|SYP|SZL|THB|TJS|TMT|TND|TOP|TRY|TTD|TWD|TZS|UAH|UGX|UYU|UZS|VES|VND|VUV|WST|XAF|XCD|XOF|XPF|YER|ZAR|ZMW|ZWG)`;
const N = "\\d+(?:[.,\\u00a0]\\d+)*k?";
/** The units a figure can have on our pages. */
export const UNIT = "(?:[mck]?m|in|ft|DPI|PPI|dpi|ppi|[km]?W|watts?|kg|lbs?|h|hrs?|hours?|min|[kM]?Hz|CFM|RPM|rpm|dB|psi|VA)(?![A-Za-z])";
const TO = "(?:\\s?[–—-]\\s?|\\s(?:to|or|and|bis|oder|und|à|ou|et|a|o|y|hasta)\\s)";
/* "$3,000–5,000 in the US": "in" before a word is no inch. */
/** A price or a range of prices, whole: "$8,399", "₹12,345", "$3,000–$5,000", "$3,000 to 5,000", "3,500–5,000 $", "CAD 8,399",
    "8,399 CAD". A code with a space that does not break is how money() writes a currency without a sign ("SEK 12,345"). */
export const PRICE = `(?:${SIGN}\\s?|(?<![A-Za-z])(?:${CODE}\\s|${ISO}\\u00a0))${N}(?:${TO}(?:${SIGN}\\s?)?${N}(?![.,]?\\d|\\s?(?!in\\s+\\p{L})${UNIT}))?|(?<![\\d.,])${N}(?:${TO}${N})?\\s?(?:${SIGN}|${CODE}(?![A-Za-z]))`;
const FIGURE = new RegExp(`(${PRICE})|(?<![\\d.,])([1-9]\\d{0,2}(?:,\\d{3})+)(\\.\\d+)?(?![.,]?\\d)`, "gu");
export const figure = (s, code = lang) => (!/^(de|es|fr)$/.test(code) || typeof s !== "string" ? s : s.replace(FIGURE, (_, price, whole, part = "") => price || plain(whole.replace(/,/g, "")) + part));
/** The same for everything a block of page text holds (src/components/Story.jsx); addresses of pictures and videos stay. */
export const figures = (x, code = lang) => (typeof x === "string" ? (/^(https?:)?\/\//.test(x) ? x : figure(x, code)) : Array.isArray(x) ? x.map((y) => figures(y, code)) : x && typeof x === "object" && !x.$$typeof ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, figures(y, code)])) : x);
const plain = (digits) => (digits.length < 5 ? digits : digits.replace(/\B(?=(\d{3})+$)/g, "\u00a0"));

/** Translate an interface string. Non-strings and unknown strings pass through unchanged. */
export const missing = new Set(); // strings asked for but not in the current dictionary (dev aid: window.__i18nMissing)
if (typeof window !== "undefined") window.__i18nMissing = missing;
export const t = (s) => {
  if (lang === "en" || typeof s !== "string") return s;
  const hit = DICT[lang]?.[s];
  if (hit == null) missing.add(s);
  return figure(hit ?? s);
};

/** Translate a sentence with {name} slots, so word order can differ per language: tf("Total over {n} months", { n: 24 }). */
export const tf = (s, { q, ...vars } = {}) => {
  const out = figure(Object.entries(vars).reduce((o, [k, v]) => o.split(`{${k}}`).join(v), t(s))); // the whole sentence: in "${min}" the $ stands outside the slot
  return q === undefined ? out : out.split("{q}").join(q); // {q} is what the customer typed: shown exactly as typed
};

/** Like tf, but slots may be elements (links, bold prices): tx("See the {policy} for conditions.", { policy: <a …/> }).
    Returns an array of children, so each language places the slot where its grammar needs it. */
export const tx = (s, vars = {}) => t(s).split(/(\{\w+\})/).filter((part) => part !== "").map((part) => { const m = /^\{(\w+)\}$/.exec(part); return m && m[1] in vars ? vars[m[1]] : part; });

/** BCP 47 tag of the page language, for dates. Figures are written by figure() above. */
const TAGS = { en: "en-US", zh: "zh-CN", ja: "ja-JP", es: "es-ES", fr: "fr-FR", de: "de-DE" };
export const localeTag = () => TAGS[lang] || "en-US";
