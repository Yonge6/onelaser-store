/* The header's quick search. A plain "contains" found nothing for "hydra 9", because the name is "Hydra™ 9 Gen2" (12-22).
   Every word typed must begin a word of the product, in any order; signs like ™ and - do not count, and "hydra9" is
   "hydra 9". A number must be the whole number ("9" is not "90W"). words(p): more words for a product, e.g. its category in
   the visitor's language; there, and in languages written without spaces, a part of the text is enough.
   Order: found in the name first, machines before the rest. Checked by scripts/check-search.mjs. */
const plain = (s) => String(s || "").replace(/[™®©]/g, "").normalize("NFKC").toLowerCase();
const split = (s) => plain(s).replace(/([a-z])(\d)/g, "$1 $2").split(/[^\p{L}\p{N}.]+/u).map((w) => w.replace(/^\.+|\.+$/g, "")).filter(Boolean);
const NO_SPACES = /[\u3040-\u30ff\u3400-\u9fff]/;

export function findProducts(products, typed, words = () => "", most = 6) {
  const asked = split(typed);
  if (asked.join("").length < 2 && !NO_SPACES.test(asked.join(""))) return [];
  const has = (list, text, w) => (NO_SPACES.test(w) ? text.includes(w) : list.some((x) => (/^[\d.]+$/.test(w) ? x === w : x.startsWith(w))));
  const found = [];
  products.forEach((p, at) => {
    const versions = p.kind === "machine" ? (p.variants || []).map((v) => v.title).join(" ") : ""; // "70w" is a version of a machine, not in its name
    const more = `${p.name} ${p.title} ${p.series || ""} ${versions} ${words(p)}`, name = split(p.name), all = split(more), text = plain(more);
    if (!asked.length || !asked.every((w) => has(all, text, w))) return;
    found.push([asked.every((w) => has(name, plain(p.name), w)) ? 0 : 1, p.kind === "machine" ? 0 : 1, at, p]);
  });
  return found.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, most).map((x) => x[3]);
}
