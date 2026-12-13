/* Every popup fits the browser window: its box gets a maximum height (or a height) in dvh, the height of the part of the
   window that is really visible (on phones "vh" includes the hidden address bar, so a vh box runs past the bottom), and
   scrolls inside. Finds every role="dialog" in src/ and fails for one whose box is not listed below or has no such
   height; also fails for a max-height in plain vh or % on a popup box. Run by npm run build. */
import { readFileSync, readdirSync, statSync } from "node:fs";

/* dialog element class → the selector of the box that must fit (the element itself, or the box inside its backdrop) */
const BOX = {
  tdlg: ".tdlg",
  "tp-dialog": ".tp-dialog",
  lead: ".lead-box",
  "is-modal": ".is-modal > div",
  "ic-ask": ".ic-ask",
  "ic-offer": ".ic-offer",
  qx: ".qx",
  "ai-panel": ".ai-panel",
  "addbtn-sheet": ".addbtn-sheet .addbtn-menu",
  "cm-sheet": ".cm-sheet",
  cd: ".cd",
};
const fails = [];
const walk = (d) => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : /\.jsx$/.test(f) ? [p] : []; });
const found = new Set();
for (const f of walk("src")) readFileSync(f, "utf8").split("\n").forEach((l, i) => {
  for (const m of l.matchAll(/<\w+[^>]*?className=(?:"([\w-]+)|\{`([\w-]+))[^>]*?role="dialog"|<\w+[^>]*?role="dialog"[^>]*?className=(?:"([\w-]+)|\{`([\w-]+))/g)) {
    const cls = m[1] || m[2] || m[3] || m[4];
    found.add(cls);
    if (!BOX[cls]) fails.push(`${f}:${i + 1} popup "${cls}" is not in scripts/check-dialog-height.mjs: add it with the selector of its box, and give that box max-height: calc(100dvh - 48px) (phone sheets: 92dvh) and overflow-y: auto`);
  }
});
const css = ["src/styles.css", "src/shopify/shop.css"].map((f) => readFileSync(f, "utf8")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sels: sel.split(",").map((s) => s.trim()), body }));
for (const [cls, box] of Object.entries(BOX)) {
  if (!found.has(cls)) continue;
  const own = rules.filter((r) => r.sels.includes(box));
  const heights = own.flatMap((r) => [...r.body.matchAll(/(?:^|;)\s*(max-height|height)\s*:\s*([^;]+)/g)].map((m) => [m[1], m[2].trim()]));
  if (!heights.some(([, v]) => /dvh/.test(v))) fails.push(`${box}: no max-height (or height) in dvh, so the popup can run past the bottom of the window`);
  for (const [k, v] of heights) if (/\d(vh|%)/.test(v.replace(/dvh/g, ""))) fails.push(`${box}: ${k}: ${v} — use dvh (vh counts the hidden address bar on phones; % has nothing to measure against here)`);
}
if (fails.length) { console.error(`Popups must fit the browser window:\n  ${fails.join("\n  ")}`); process.exit(1); }
console.log(`dialog height: ${found.size} popups fit the window`);
