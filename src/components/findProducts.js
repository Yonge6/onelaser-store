/* What people type → products: the header's quick search and the preview site's result page. A plain "contains" found
   nothing for "hydra 9", because the name is "Hydra™ 9 Gen2" (12-22).
   - Every word typed must begin a word of the product, in any order; signs like ™ and - and accents do not count.
   - Letters and figures typed together stand together: "hydra9" is "Hydra 9", "x3" is "X-3" and not the "3X" of an "X Series" part.
   - A number is the whole number, with or without its unit: "70", "70w" and "70 W" find 70W, "9" does not find 90W.
   - A machine sold in versions is looked at one version at a time. A word only some versions have (Hybrid, Pro, 70W, glass)
     counts for those versions alone, wherever else the title or the specs say it: "hydra 9 hybrid 70w" finds nothing.
   Order: the words side by side in the name (a machine's kind too), all in the name or kind, in the title or version, only in
   the tagline or specs;
   machines before the rest. words(p): more words for a product (kindWords). Checked by scripts/check-search.mjs. */
const plain = (s) => String(s || "").replace(/[™®©]/g, "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").normalize("NFKC").toLowerCase()
  .replace(/(\d),(?=\d{3}(?!\d))/g, "$1").replace(/(\d)\s*[x×]\s*(?=\d)/g, "$1 ").replace(/(\d)\s+watts?(?![\p{L}\p{N}])/gu, "$1w").replace(/(\d)\s+(w|mm|cm|dpi|mp)(?![\p{L}\p{N}])/gu, "$1$2");
const split = (s) => plain(s).split(/[^\p{L}\p{N}.]+/u).map((w) => w.replace(/^\.+|\.+$/g, "")).filter(Boolean);
const runs = (w) => w.match(/\d+(?:\.\d+)?|[^\d.]+/g) || []; // "70w" → 70, w
const NO_SPACES = /[\u3040-\u30ff\u3400-\u9fff]/; // written without spaces: a part of the text is enough
const isNumber = (x) => /^\d/.test(x);
const GAP = "|"; // between two texts, and where a version's word was taken out: nothing stands "together" across it

/** A text ready to be searched: its runs of letters and of figures, without the words in "out". */
const read = (texts, out) => {
  const line = texts.flatMap((s) => [...split(s).flatMap((w) => (out?.has(w) ? [GAP] : runs(w))), GAP]);
  return { line, whole: texts.map((s) => plain(s).replace(/\s+/g, "")).join("|") };
};
const at = (line, i, parts) => parts.every((x, n) => { const y = line[i + n]; return y !== undefined && (isNumber(x) || n < parts.length - 1 ? y === x : y.startsWith(x) || (x.length > 3 && (x === `${y}s` || x === y.replace(/y$/, "ies")))); });
const has = ({ line, whole }, w) => (NO_SPACES.test(w) ? whole.includes(w) : line.some((_, i) => at(line, i, runs(w))));

/** A version's own words. The store writes a glass tube as "DC" there. */
const versionWords = (v) => split(v.title.replace(/\bDC\b/, "DC glass tube"));

export function findProducts(products, typed, words = () => "", most = 6) {
  const asked = split(typed);
  if (asked.join("").length < 2 && !NO_SPACES.test(asked.join(""))) return [];
  const found = [];
  products.forEach((p, n) => {
    const versions = p.kind === "machine" ? (p.variants || []).map(versionWords) : [];
    const own = new Set(versions.flat().filter((w) => !versions.every((v) => v.includes(w)))); // what tells the versions apart
    const kind = words(p), named = read([p.name, kind]), first = p.kind === "machine" ? named : read([p.name]); // "laser" means a machine before a part with "laser" in its name
    const about = [p.name, p.title, p.series, kind], more = [p.tagline, ...Object.values(p.specs || {})];
    const meets = (texts) => (versions.length ? versions : [[]]).some((v) => { const a = read(texts, own), b = read([v.join(" ")]); return asked.every((w) => has(a, w) || has(b, w)); });
    const place = !meets([...about, ...more]) ? -1 : first.line.some((_, i) => at(first.line, i, asked.flatMap(runs))) ? 0 : asked.every((w) => has(named, w)) ? 1 : meets(about) ? 2 : 3;
    if (place >= 0) found.push([place, p.kind === "machine" ? 0 : 1, n, p]);
  });
  return found.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, most).map((x) => x[3]);
}
/** The words a product is also found by: the collections it is in ("Laser Machines", "Rotary Attachments"), in English and in the visitor's language (t). */
export const kindWords = (collections, t) => (p) => Object.entries(collections).filter(([h, c]) => h !== "deals" && c.filter(p)).map(([, c]) => `${c.title} | ${t(c.title)}`).join(" | ");
