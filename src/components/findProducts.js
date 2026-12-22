/* The header's quick search. A plain "contains" found nothing for "hydra 9", because the name is "Hydra™ 9 Gen2" (12-22).
   Every word typed must begin a word of the product, in any order; signs like ™ and - do not count, and "hydra9" is
   "hydra 9". A number is the whole number, with or without its unit: "70" and "70w" find 70W, "9" does not find 90W.
   A machine's versions are looked at one by one: "hydra 9 pro 100w" finds nothing, as the Pro is the 70W one.
   words(p): more words for a product, e.g. its category in the visitor's language; there, and in languages written without
   spaces, a part of the text is enough. Order: found in the name first, machines before the rest.
   Checked by scripts/check-search.mjs. */
const plain = (s) => String(s || "").replace(/[™®©]/g, "").normalize("NFKC").toLowerCase();
const split = (s) => plain(s).replace(/([a-z])(\d)/g, "$1 $2").split(/[^\p{L}\p{N}.]+/u).map((w) => w.replace(/^\.+|\.+$/g, "")).filter(Boolean);
const NO_SPACES = /[\u3040-\u30ff\u3400-\u9fff]/;
const number = (w) => /^\d+(\.\d+)?/.exec(w)?.[0];
const has = (text, w) => (NO_SPACES.test(w) ? plain(text).includes(w) : split(text).some((x) => (/^[\d.]+$/.test(w) ? number(x) === w : x.startsWith(w))));

export function findProducts(products, typed, words = () => "", most = 6) {
  const asked = split(typed);
  if (asked.join("").length < 2 && !NO_SPACES.test(asked.join(""))) return [];
  const all = (text) => asked.every((w) => has(text, w));
  const found = [];
  products.forEach((p, at) => {
    const common = `${p.name} ${p.title} ${p.series || ""} ${words(p)}`;
    const versions = p.kind === "machine" ? (p.variants || []).map((v) => v.title) : []; // "70w" is a version of a machine, not in its name
    if (all(common) || versions.some((v) => all(`${common} ${v}`))) found.push([all(p.name) ? 0 : 1, p.kind === "machine" ? 0 : 1, at, p]);
  });
  return found.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, most).map((x) => x[3]);
}
/** The words a product is also found by: what kind of thing it is, in English and in the visitor's language (t). */
export const kindWords = (collections, t) => (p) => { const c = collections[p.category]; return c ? `${c.title} ${t(c.title)}` : ""; };
