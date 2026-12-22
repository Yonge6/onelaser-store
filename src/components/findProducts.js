/* What people type → products: the header's quick search and the preview site's result page. A plain "contains" found
   nothing for "hydra 9", because the name is "Hydra™ 9 Gen2" (12-22).
   - Every word typed must begin a word of the product, in any order; signs like ™ and - and accents do not count.
   - A model or a figure is one thing: "hydra9" is "Hydra 9", "gen 2" is "Gen2", "x 3" is "X-3" and not the "3X" of an "X
     Series" part. "2G" is not "CO2 Glass", "1/4" is not "1/8 … Pack of 4", "12 x 12" is not "12 × 20".
   - A number is the whole number, with or without its unit: "70", "70w" and "70 W" find 70W, "9" does not find 90W; "1" is
     "1.0". A size or range gives its unit to both ends: "600 mm" and "1000 mm" are both in "1,000 × 600 mm".
   - A machine sold in versions is looked at one version at a time. A word only some versions have (Hybrid, Pro, 70W, glass)
     counts for those versions alone, wherever else the title or the specs say it: "hydra 9 hybrid 70w" finds nothing, and the
     "pro" of "hydra 16 pro 150w" is not the start of "production".
   Order: the words side by side in the name (a machine's kind too), all in the name or kind, in the title or version, only in
   the tagline or specs; machines before the rest. words(p): more words for a product (kindWords).
   Checked by scripts/check-search.mjs. */
const plain = (s) => String(s || "").replace(/[™®©]/g, "").replace(/(\d)\s*([½¼¾⅛⅜⅝⅞])/g, "$1-$2")
  .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").normalize("NFKC").replace(/\u2044/g, "/").toLowerCase()
  .replace(/co2/g, "cotwo") // its 2 is no figure
  .replace(/(\d),(?=\d{3}(?!\d))/g, "$1") // 2,000
  .replace(/(?<![\p{L}\p{N}.])\.(?=\d)/gu, "0.") // .07
  .replace(/(\d+)\/(\d+)/g, "$1over$2") // 1/8
  .replace(/(\d)["'“”‘’\u2032\u2033]*\s*[x×]\s*(?=\d)/g, "$1by") // 12" × 20"; by now a ″ is two ′
  .replace(/(\d)\s*[–—]\s*(?=\d)/g, "$1to") // 16–230 mm
  .replace(/(\d)[\s-]+watts?(?![\p{L}\p{N}])/gu, "$1w")
  .replace(/(\d)[\s-]+(w|mm|cm|dpi|mp)(?![\p{L}\p{N}])/gu, "$1$2") // 70 W; not "g": "hydra 9 g" is on its way to "gen2"
  .replace(/(?<![\p{L}\p{N}])(gen|x)[\s-]+(\d)(?![\p{L}\p{N}])/gu, "$1$2"); // Gen 2, X-3
const split = (s) => plain(s).split(/[^\p{L}\p{N}.]+/u).map((w) => w.replace(/^\.+|\.+$/g, "")).filter(Boolean);
const runs = (w) => (w.match(/\d+(?:\.\d+)?|[^\d.]+/g) || []).map((x) => (/^\d+\./.test(x) ? x.replace(/\.?0+$/, "") : x)); // "70w" → 70, w; 31.50 → 31.5
const NO_SPACES = /[\u3040-\u30ff\u3400-\u9fff]/; // written without spaces: a part of the text is enough
const isNumber = (x) => /^\d/.test(x);
const GAP = []; // between two texts, and where a version's word was taken out: no model reaches across it

/** A text ready to be searched: its words, each as runs of letters and figures, without the words in "out". */
const read = (texts, out) => ({
  line: texts.flatMap((s) => [...split(s).map((w) => (out?.has(w) ? GAP : runs(w))), GAP]),
  whole: texts.map((s) => plain(s).replace(/\s+/g, "")).join("|"),
});
const begins = (word, asked) => {
  if (isNumber(asked[0]) && asked.length < 3) {
    if (word[1] === "over") return false;
    // both ends of "1000 by 600 mm" and "16 to 230 mm" are figures of their own, in the unit at its end
    if (word[1] === "by" || word[1] === "to") return word.includes(asked[0]) && (!asked[1] || (!isNumber(word.at(-1)) && word.at(-1).startsWith(asked[1])));
    if (asked.length === 1) return word[0] === asked[0];
  }
  return asked.every((x, n) => {
    const y = word[n];
    if (y === undefined) return false;
    if (isNumber(x) || n < asked.length - 1) return y === x;
    return y.startsWith(x) || (x.length > 3 && (x === `${y}s` || x === y.replace(/y$/, "ies"))); // lasers, rotaries
  });
};
/** How many words of the line, from i on, the typed word covers: 1, 2 ("hydra9" over "Hydra 9"), or 0. */
const covers = (line, i, asked) => {
  if (!line[i]) return 0;
  if (begins(line[i], asked)) return 1;
  return asked.length > 1 && !isNumber(asked[0]) && line[i].length === 1 && line[i][0] === asked[0] && line[i + 1] && begins(line[i + 1], asked.slice(1)) ? 2 : 0;
};
/** Is the typed word a version's own? A whole word or a figure is; the start of one ("g" of "glass", of "Gen2") may still be another. */
const isOwn = (own, w) => [...own].some((o) => { const a = runs(w); return isNumber(a[0] || "") ? begins(runs(o), a) : o === w || `${o}s` === w; });
const has = ({ line, whole }, w) => (NO_SPACES.test(w) ? whole.includes(w) : line.some((_, i) => covers(line, i, runs(w)) > 0));
const sideBySide = ({ line }, asked) => line.some((_, i) => { let at = i; return asked.every((w) => { const n = covers(line, at, runs(w)); at += n; return n > 0; }); });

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
    const only = asked.map((w) => isOwn(own, w));
    const meets = (texts) => {
      const a = read(texts, own);
      return (versions.length ? versions : [[]]).some((v) => { const b = { line: v.map(runs), whole: v.join("") }; return asked.every((w, i) => (!only[i] && has(a, w)) || has(b, w)); });
    };
    const place = !meets([...about, ...more]) ? -1 : sideBySide(first, asked) ? 0 : asked.every((w) => has(named, w)) ? 1 : meets(about) ? 2 : 3;
    if (place >= 0) found.push([place, p.kind === "machine" ? 0 : 1, n, p]);
  });
  return found.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, most).map((x) => x[3]);
}
/** The words a product is also found by: the collections it is in ("Laser Machines", "Rotary Attachments"), in English and in the visitor's language (t). */
export const kindWords = (collections, t) => (p) => Object.entries(collections).filter(([h, c]) => h !== "deals" && c.filter(p)).map(([, c]) => `${c.title} | ${t(c.title)}`).join(" | ");
