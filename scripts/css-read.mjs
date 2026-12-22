/* Reads a stylesheet the way the checks need it: what a selector ends up with, not how it was typed (gpt-review 12-21: a
   size and a weight in two rules, "h2.title" and "display : none" each slipped past a regular expression). */
import postcss from "postcss";

/** the element a selector is about: its last part, "h2.title" in ".a > h2.title" */
export const target = (sel) => {
  let depth = 0, from = 0;
  const s = sel.trim();
  for (let i = 0; i < s.length; i++) {
    if ("([".includes(s[i])) depth++;
    else if (")]".includes(s[i])) depth--;
    else if (!depth && /[\s>+~]/.test(s[i])) from = i + 1;
  }
  return s.slice(from);
};
/** without what stands in brackets: ":not(.x)" and ":has(.x)" name other elements */
export const own = (part) => { let out = part, was; do { was = out; out = out.replace(/\([^()]*\)|\[[^\]]*\]/g, ""); } while (out !== was); return out; };

/** every selector with its declarations, all its rules together: [{ sel, media, get(prop) }], once per @media it appears in
    (there on top of what it has everywhere). "font: 700 32px/40px" counts as font-size and font-weight. */
export function rules(text, file) {
  const all = new Map(), at = (sel, media) => { const k = `${sel}\n${media}`; if (!all.has(k)) all.set(k, { sel, media, d: new Map() }); return all.get(k).d; };
  const put = (d, prop, value, strong) => { if (strong || !d.get(prop)?.strong) d.set(prop, { value, strong }); };
  postcss.parse(text, { from: file }).walkRules((r) => {
    const media = [];
    for (let p = r.parent; p && p.type !== "root"; p = p.parent) { if (p.type === "atrule") { if (/keyframes$/.test(p.name)) return; media.unshift(`@${p.name} ${p.params}`); } }
    for (const sel of r.selectors) {
      const d = at(sel.trim().replace(/\s+/g, " "), media.join(" "));
      r.each((x) => {
        if (x.type !== "decl") return;
        const prop = x.prop.toLowerCase(), value = x.value.trim().toLowerCase();
        const f = prop === "font" && value.match(/^(.*?)(\d+(?:\.\d+)?px)/);
        if (f) { put(d, "font-size", f[2], x.important); put(d, "font-weight", f[1].match(/\b(\d{3}|bold)\b/)?.[1] || "400", x.important); }
        put(d, prop, value, x.important);
      });
    }
  });
  return [...all.values()].map(({ sel, media, d }) => {
    const base = media ? all.get(`${sel}\n`)?.d : null;
    return { sel, media, get: (prop) => { const a = d.get(prop), b = base?.get(prop); return (b?.strong && !a?.strong ? b : a || b)?.value; } };
  });
}
