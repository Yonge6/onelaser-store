/* A picture on its way shows as a moving block of colour, and never stays one (src/shopify/waiting.js and waiting.css; the user, 12-23).
   Run by npm run theme. */
import { readFileSync, readdirSync } from "node:fs";

const bad = []; const need = (ok, say) => { if (!ok) bad.push(say); };
const code = readFileSync("src/shopify/waiting.js", "utf8"), css = readFileSync("src/shopify/waiting.css", "utf8"), read = (f) => readFileSync(f, "utf8");
const K = "data-os26-wait";
let clock = 1000;
const page = () => {
  const on = {}, io = {}, mo = {}, seen = new Set();
  const win = {
    MutationObserver: class { constructor(f) { mo.f = f; } observe() {} },
    IntersectionObserver: class { constructor(f) { io.f = f; } observe(e) { seen.add(e); } unobserve(e) { seen.delete(e); } },
    getComputedStyle: (e) => ({ color: e.words || "rgb(20, 20, 20)", position: e.pos || "static", opacity: e.op || "1", animationName: e.own || "none" }), matchMedia: () => ({ matches: false }), Image: class { constructor() { win.posters.push(this); } }, posters: [],
  };
  const doc = { documentElement: { nodeType: 1, tagName: "HTML", firstElementChild: null }, addEventListener: (t, f) => { on[t] = f; } };
  new Function("window", "document", "Date", code)(win, doc, { now: () => clock });
  const pic = (o = {}) => { const a = {}; const e = { nodeType: 1, tagName: "IMG", complete: false, src: "x.webp", isConnected: true, offsetWidth: 300, nextElementSibling: null, parentElement: { words: o.words, nextElementSibling: null }, faded: 0, hasAttribute: (k) => k in a, getAttribute: (k) => a[k] ?? null, setAttribute: (k, v) => { a[k] = v; }, removeAttribute: (k) => { delete a[k]; }, closest: (q) => (q.includes("os26-spin") ? !!o.spin : !o.foreign), animate: () => { e.faded += 1; }, ...o }; return e; };
  const add = (e) => { mo.f([{ type: "childList", addedNodes: [e] }]); return e; };
  const show = (e, is = true) => { if (seen.has(e)) io.f([{ target: e, isIntersecting: is }]); };
  return { on, win, mo, pic, add, show, seen };
};
{
  const p = page(), e = p.add(p.pic()); need(e.getAttribute(K) === "", "waiting.js: a picture on its way must be marked as soon as it is in the page.");
  p.show(e); need(e.getAttribute(K) === "on", "waiting.js: near the screen it must show as a moving block.");
  p.show(e, false); need(e.getAttribute(K) === "", "waiting.js: far from the screen nothing may move: a long page would keep a phone busy.");
  p.show(e); clock += 500; p.on.load({ target: e }); need(e.getAttribute(K) === null && e.faded === 1 && !p.seen.has(e), "waiting.js: once there, the block must go and the picture fade in.");
  const quick = p.add(p.pic()); p.show(quick); clock += 50; p.on.load({ target: quick }); need(quick.getAttribute(K) === null && !quick.faded, "waiting.js: a picture that comes at once needs no fade.");
  const hidden = p.add(p.pic({ op: "0" })); p.show(hidden); clock += 500; p.on.load({ target: hidden }); need(!hidden.faded, "waiting.js: a hidden picture must not flash up.");
}
{
  const p = page(), e = p.add(p.pic({ words: "rgb(255, 255, 255)" })); p.show(e); need(e.getAttribute(K) === "on dark", "waiting.js: under light words the block must be dark, or they cannot be read.");
  p.on.error({ target: e }); need(e.getAttribute(K) === "no dark", "waiting.js: a picture that could not be had must become a still block.");
  e.complete = false; p.mo.f([{ type: "attributes", target: e }]); p.show(e); need(e.getAttribute(K) === "on dark", "waiting.js: another address on the same picture starts anew.");
  e.complete = true; e.naturalWidth = 9; p.mo.f([{ type: "attributes", target: e }]); need(e.getAttribute(K) === null, "waiting.js: a picture that is there already must not keep its block.");
}
{
  const p = page(); for (const [o, say] of [[{ complete: true, naturalWidth: 5 }, "a picture that is there"], [{ src: "a.svg?v=1" }, "a small drawing"], [{ foreign: true }, "a picture of another app"], [{ spin: true }, "the turning machine"]]) { const e = p.add(p.pic(o)); need(e.getAttribute(K) === null, `waiting.js: ${say} must be left alone.`); }
  const own = p.add(p.pic({ own: "fx-engrave" })); p.show(own); need(own.getAttribute(K) === null, "waiting.js: a picture with a movement of its own must keep it.");
  const film = p.add(p.pic({ tagName: "VIDEO", poster: "p.jpg", readyState: 0 })); p.show(film); need(film.getAttribute(K) === "on", "waiting.js: a video's first picture waits as a block too.");
  p.win.posters[0].onload({ type: "load" }); need(film.getAttribute(K) === null, "waiting.js: and the block goes when that picture is there.");
}
{
  const p = page(), first = p.add(p.pic()), copy = p.pic(); copy.setAttribute(K, first.getAttribute(K)); p.add(copy); p.show(copy); need(copy.getAttribute(K) === "on", "waiting.js: a copy of a waiting picture (the popups of pdp.js) must move too, though it brings the mark along.");
  const words = { tagName: "SPAN", textContent: "Tumblers", offsetWidth: 300, pos: "absolute", words: "rgb(255, 255, 255)", nextElementSibling: null }, under = p.add(p.pic({ nextElementSibling: words })); p.show(under); need(under.getAttribute(K) === "on dark", "waiting.js: light words laid over a picture need a dark block.");
  const film = p.add(p.pic({ tagName: "VIDEO", poster: "p.jpg", readyState: 0 })); p.show(film); p.win.posters.at(-1).onerror({ type: "error" }); need(film.getAttribute(K) === "no", "waiting.js: a video whose first picture failed becomes a still block.");
  const gone = p.add(p.pic({ tagName: "VIDEO", poster: "p.jpg", readyState: 0 })); p.show(gone); gone.poster = ""; p.mo.f([{ type: "attributes", target: gone }]); p.win.posters.at(-1).onerror({ type: "error" }); need(gone.getAttribute(K) === null, "waiting.js: without its first picture a video waits for nothing.");
  const spin = p.pic({ spin: true }), svg = p.pic({ src: "a.svg" }); p.on.error({ target: spin }); p.on.error({ target: svg }); need(spin.getAttribute(K) === null && svg.getAttribute(K) === null, "waiting.js: what is left alone while it comes is left alone when it fails.");
  const lost = p.add(p.pic({ isConnected: false })); p.show(lost); need(!p.seen.has(lost), "waiting.js: a picture taken off the page must not be watched on.");
}
need(/^:is\(img, video\):is\(\[data-os26-wait~="on"\], \[data-os26-wait~="no"\]\) \{/m.test(css), "waiting.css: pictures and videos, on their way or failed, all need the block's colour.");
need(/\[data-os26-wait~="on"\] \{ animation: os26-wait-light/.test(css) && /prefers-reduced-motion: reduce/.test(css), "waiting.css: the block needs its moving light, and stillness for who asked for it.");
{ // a name used twice: the later stylesheet's movement wins and the light stands still
  const all = ["src/styles.css", ...readdirSync("src/shopify").filter((f) => f.endsWith(".css")).map((f) => `src/shopify/${f}`)].flatMap((f) => [...read(f).matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]));
  need(all.filter((n) => n === "os26-wait-light").length === 1, "waiting.css: the name of its movement (os26-wait-light) is used elsewhere too; the other one would win.");
}
need(!/background-position:[^;]*!important/.test(css), "waiting.css: background-position must not be !important: that stops the moving light.");
for (const f of ["shopify-theme/snippets/os26-early.liquid", "shopify-theme/layout/os26.liquid"]) { const s = read(f), at = s.indexOf("{% render 'os26-waiting' %}"); need(at > 0 && (!f.includes("layout") || at < s.indexOf("</head>")), `${f}: {% render 'os26-waiting' %} must stand in <head>, ahead of the pictures.`); }
need(/\.su-strip \{[^}]*width: 100%/.test(read("src/styles.css")), "src/styles.css: .su-strip needs width: 100%: without its picture the frame shrank to 32 px and jumped when it came.");
if (bad.length) { console.error(`pictures on their way: ${bad.length} problem(s)\n- ${bad.join("\n- ")}`); process.exit(1); }
console.log("pictures on their way: a moving block first, then the picture, never a block for good");
