import { getLang, onLang } from "../i18n.js";

/* Chinese headings keep their words whole at the end of a line. A browser may break Chinese between any two characters, so large
   headings read "为什|么", "激光|机" on a phone (12-22). The words are found by the browser itself (Intl.Segmenter) plus the few names of
   ours it cuts in two; inside a word goes a mark that takes no room and forbids a break (U+2060). Japanese needs none of it:
   word-break: auto-phrase in styles.css. English pages are never touched. */
const MARK = "\u2060", HAN = /\p{Script=Han}/u, MARKS = /\u2060/g;
const NAMES = /激光机|雕刻机|切割机|冷水机|翻新机|玻璃管|金属管|饮具|好用|立减|分期|哪台|哪款|每款|每台|这台|一屏|不确定|该不该|领跑|往后|首款|首台/g;
const LEANS = /[的了吗呢吧啊着过们]/; // never opens a line: it belongs to the word before it
const LONGEST = 7; // characters held together at most, so a narrow column can still break
let words = null;

export function joinWords(text) {
  const plain = text.replace(MARKS, "");
  if (!HAN.test(plain) || typeof Intl === "undefined" || !Intl.Segmenter) return plain;
  words ||= new Intl.Segmenter("zh", { granularity: "word" });
  const held = new Set(), charAt = (i) => String.fromCodePoint(plain.codePointAt(i)); // held: places where no break may fall; a rare character ("𠮷") takes two places and is never cut
  const hold = (from, to) => { let before = ""; for (let i = from; i < to; i += before.length) { const c = charAt(i); if (HAN.test(before) && HAN.test(c)) held.add(i); before = c; } };
  for (const { segment, index } of words.segment(plain)) {
    hold(index, index + segment.length);
    if (index && LEANS.test(segment) && segment.length === 1 && /\p{Script=Han}$/u.test(plain.slice(0, index))) held.add(index);
  }
  for (const m of plain.matchAll(NAMES)) hold(m.index, m.index + m[0].length);
  const end = /\p{Script=Han}{2}[^\p{L}\p{N}]*$/u.exec(plain); // no single character alone on the last line ("都能|做")
  if (end) held.add(end.index + charAt(end.index).length);
  let out = "", run = 0;
  for (let i = 0, c; i < plain.length; i += c.length) {
    c = charAt(i);
    const keep = held.has(i) && run < LONGEST;
    run = keep ? run + 1 : 1;
    out += (keep ? MARK : "") + c;
  }
  return out;
}

export const HEADINGS = "h1, h2, h3, h4";
/** Our own headings on the page, now and as they appear. theirs(node): a text the old pages' translation looks after (pagetext.js
    joins its words itself, so it still knows its own text when the language changes). */
export function keepHeadWords(theirs = () => false) {
  const join = (n) => {
    if (theirs(n) || n.parentElement?.closest("[data-os26-typed]")) return;
    const next = joinWords(n.nodeValue);
    if (next !== n.nodeValue) n.nodeValue = next;
  };
  const sweep = (n) => {
    if (n.nodeType === 3) { if (n.parentElement?.closest(HEADINGS)) join(n); return; }
    if (n.nodeType !== 1) return;
    for (const h of n.closest(HEADINGS) ? [n] : n.querySelectorAll(HEADINGS)) {
      const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      for (let x = walk.nextNode(); x; x = walk.nextNode()) join(x);
    }
  };
  new MutationObserver((records) => {
    if (getLang() !== "zh") return;
    for (const r of records) r.type === "characterData" ? sweep(r.target) : r.addedNodes.forEach(sweep);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  const all = () => { if (getLang() === "zh") sweep(document.body); };
  onLang(() => setTimeout(all)); // after the page has written the new language
  all();
}
